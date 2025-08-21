const FileMetadata = require('../models/FileMetadata');
const User = require('../models/User');
const { 
  uploadToS3, 
  generatePresignedUrl, 
  copyObjectInS3, 
  deleteObjectFromS3, 
  checkObjectExists 
} = require('../services/s3Service');
const { 
  getFileType, 
  formatFileSize, 
  formatDate, 
  getTrashKey, 
  getOriginalKeyFromTrash 
} = require('../utils/fileUtils');
const upload = require('../config/multer');

// Get files based on view type
const getFiles = async (req, res) => {
  try {
    const { view } = req.query;
    
    // Get user's file metadata
    let query = { userId: req.user.id };
    
    switch (view) {
      case 'starred':
        query.starred = true;
        query.trashed = false;
        break;
      case 'trash':
        query.trashed = true;
        break;
      case 'recent':
        query.trashed = false;
        break;
      case 'shared':
        query.shared = true;
        query.trashed = false;
        break;
      default:
        query.trashed = false;
        break;
    }
    
    const files = await FileMetadata.find(query).sort({ updatedAt: -1 });
    
    // Format files for frontend
    const formattedFiles = files.map(file => ({
      id: file._id.toString(),
      name: file.name,
      type: file.type,
      size: file.size,
      modified: formatDate(file.updatedAt),
      path: file.trashed ? file.trashKey : file.originalKey,
      starred: file.starred,
      trashed: file.trashed,
      shared: file.shared,
      shareToken: file.shareToken,
      shareExpiry: file.shareExpiry
    }));
    
    res.json(formattedFiles);
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Upload file to S3
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Get user
    const user = await User.findById(req.user.id);
    const userPrefix = `${user.username}/`;
    
    // Use original filename without timestamp prefix
    const originalFileName = req.file.originalname;
    let s3Key = `${userPrefix}${originalFileName}`;
    
    // Check if file already exists and add counter if needed
    let counter = 1;
    while (true) {
      try {
        // Check if file exists
        const exists = await checkObjectExists(s3Key);
        if (exists) {
          // File exists - create a new name
          const extension = originalFileName.split('.').pop();
          const baseName = originalFileName.slice(0, -(extension.length + 1));
          s3Key = `${userPrefix}${baseName} (${counter}).${extension}`;
          counter++;
        } else {
          // File doesn't exist, break the loop
          break;
        }
      } catch (error) {
        throw error;
      }
    }
    
    // Upload to S3
    await uploadToS3(s3Key, req.file.buffer, req.file.mimetype);
    
    // Create file metadata
    const fileMetadata = new FileMetadata({
      userId: req.user.id,
      originalKey: s3Key,
      name: originalFileName,
      type: getFileType(originalFileName),
      size: formatFileSize(req.file.size),
      originalPath: s3Key
    });
    
    await fileMetadata.save();
    
    const fileInfo = {
      id: fileMetadata._id.toString(),
      name: fileMetadata.name,
      type: fileMetadata.type,
      size: fileMetadata.size,
      modified: formatDate(new Date()),
      path: fileMetadata.originalKey,
      starred: fileMetadata.starred,
      trashed: fileMetadata.trashed,
      shared: fileMetadata.shared
    };
    
    res.json(fileInfo);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Move file to trash
const moveToTrash = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if ID is valid
    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'Invalid file ID' });
    }
    
    // Get file metadata
    const fileMetadata = await FileMetadata.findOne({ _id: id, userId: req.user.id });
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Get user
    const user = await User.findById(req.user.id);
    
    // Generate trash key - create in the same user prefix
    const trashKey = getTrashKey(fileMetadata.originalKey, user.username);
    
    // Copy file to trash location
    await copyObjectInS3(fileMetadata.originalKey, trashKey);
    
    // Delete original file
    await deleteObjectFromS3(fileMetadata.originalKey);
    
    // Update file metadata
    fileMetadata.trashed = true;
    fileMetadata.trashedAt = new Date();
    fileMetadata.trashKey = trashKey;
    await fileMetadata.save();
    
    res.json({ message: 'File moved to trash successfully' });
  } catch (error) {
    console.error('Move to trash error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Restore file from trash
const restoreFromTrash = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if ID is valid
    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'Invalid file ID' });
    }
    
    // Get file metadata
    const fileMetadata = await FileMetadata.findOne({ _id: id, userId: req.user.id, trashed: true });
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found in trash' });
    }
    
    // Get user
    const user = await User.findById(req.user.id);
    
    // Copy file back to original location
    await copyObjectInS3(fileMetadata.trashKey, fileMetadata.originalKey);
    
    // Delete trash file
    await deleteObjectFromS3(fileMetadata.trashKey);
    
    // Update file metadata
    fileMetadata.trashed = false;
    fileMetadata.trashedAt = null;
    fileMetadata.trashKey = null;
    await fileMetadata.save();
    
    res.json({ message: 'File restored successfully' });
  } catch (error) {
    console.error('Restore from trash error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete file permanently
const deleteFile = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if ID is valid
    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'Invalid file ID' });
    }
    
    // Get file metadata
    const fileMetadata = await FileMetadata.findOne({ _id: id, userId: req.user.id });
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Delete file from S3
    if (fileMetadata.trashed) {
      // Delete from trash
      await deleteObjectFromS3(fileMetadata.trashKey);
    } else {
      // Delete original file
      await deleteObjectFromS3(fileMetadata.originalKey);
    }
    
    // Delete file metadata
    await FileMetadata.findByIdAndDelete(id);
    
    res.json({ message: 'File deleted permanently' });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Toggle star
const toggleStar = async (req, res) => {
  try {
    const { id } = req.params;
    const { starred } = req.body;
    
    // Check if ID is valid
    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'Invalid file ID' });
    }
    
    // Update file metadata
    const fileMetadata = await FileMetadata.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { starred },
      { new: true }
    );
    
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.json({ message: 'File starred status updated', starred: fileMetadata.starred });
  } catch (error) {
    console.error('Star error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Generate presigned URL for file download
const downloadFile = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if ID is valid
    if (!id || id === 'undefined') {
      return res.status(400).json({ error: 'Invalid file ID' });
    }
    
    // Get file metadata
    const fileMetadata = await FileMetadata.findOne({ _id: id, userId: req.user.id });
    if (!fileMetadata) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Determine which key to use (original or trash)
    const key = fileMetadata.trashed ? fileMetadata.trashKey : fileMetadata.originalKey;
    
    // Generate presigned URL for S3 object
    const presignedUrl = await generatePresignedUrl(key, 3600);
    
    res.json({ url: presignedUrl, filename: fileMetadata.name });
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getFiles,
  uploadFile: [upload.single('file'), uploadFile],
  moveToTrash,
  restoreFromTrash,
  deleteFile,
  toggleStar,
  downloadFile
};
