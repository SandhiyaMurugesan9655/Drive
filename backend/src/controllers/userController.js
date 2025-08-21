const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { uploadToS3, generatePresignedUrl } = require('../services/s3Service');
const upload = require('../config/multer');

// Get user profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, email },
      { new: true }
    ).select('-password');
    
    res.json(user);
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Upload profile image
const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Get user
    const user = await User.findById(req.user.id);
    
    // Generate S3 key for profile image
    const timestamp = Date.now();
    const fileExtension = req.file.originalname.split('.').pop();
    const s3Key = `avatars/${user.username}/${timestamp}.${fileExtension}`;
    
    // Upload to S3
    await uploadToS3(s3Key, req.file.buffer, req.file.mimetype);
    
    // Generate presigned URL for the avatar
    const avatarUrl = await generatePresignedUrl(s3Key, 604800); // 7 days
    
    // Update user with avatar URL
    user.avatar = avatarUrl;
    await user.save();
    
    res.json({ avatar: avatarUrl });
  } catch (error) {
    console.error('Avatar upload error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Change password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.user.id);
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    
    if (!isValidPassword) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar: [upload.single('avatar'), uploadAvatar],
  changePassword
};
