const FileMetadata = require('../models/FileMetadata');
const { generateShareToken } = require('../utils/fileUtils');
const { generatePresignedUrl } = require('../services/s3Service');

// Generate share link for file
const shareFile = async (req, res) => {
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
    
    // Generate share token and expiry (7 days from now)
    const shareToken = generateShareToken();
    const shareExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    
    // Update file metadata
    fileMetadata.shared = true;
    fileMetadata.shareToken = shareToken;
    fileMetadata.shareExpiry = shareExpiry;
    await fileMetadata.save();
    
    // Generate share link
    const shareLink = `${req.protocol}://${req.get('host')}/api/files/shared/${shareToken}`;
    
    res.json({ 
      message: 'File sharing enabled', 
      shareLink,
      expires: shareExpiry 
    });
  } catch (error) {
    console.error('Share error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Disable sharing for file
const unshareFile = async (req, res) => {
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
    
    // Update file metadata
    fileMetadata.shared = false;
    fileMetadata.shareToken = null;
    fileMetadata.shareExpiry = null;
    await fileMetadata.save();
    
    res.json({ message: 'File sharing disabled' });
  } catch (error) {
    console.error('Unshare error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Access shared file
const accessSharedFile = async (req, res) => {
  try {
    const { token } = req.params;
    
    // Find file by share token
    const fileMetadata = await FileMetadata.findOne({ 
      shareToken: token, 
      shared: true,
      shareExpiry: { $gt: new Date() }
    }).populate('userId', 'username name');
    
    if (!fileMetadata) {
      return res.status(404).json({ error: 'Shared file not found or link has expired' });
    }
    
    // Generate presigned URL for S3 object
    const presignedUrl = await generatePresignedUrl(fileMetadata.originalKey, 3600);
    
    res.json({ 
      file: {
        id: fileMetadata._id.toString(),
        name: fileMetadata.name,
        type: fileMetadata.type,
        size: fileMetadata.size,
        owner: fileMetadata.userId.name,
        sharedBy: fileMetadata.userId.username
      },
      downloadUrl: presignedUrl
    });
  } catch (error) {
    console.error('Shared file access error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  shareFile,
  unshareFile,
  accessSharedFile
};
