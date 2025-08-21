const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const authenticateToken = require('../middleware/auth');
const User = require('../models/User');
const { 
  getProfile, 
  updateProfile, 
  uploadAvatar, 
  changePassword
} = require('../controllers/userController');

// Public registration route (for first user/admin creation)
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, name } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if this is the first user (make them admin)
    const userCount = await User.countDocuments();
    const isAdmin = userCount === 0;

    // Create user
    const user = new User({
      username,
      email,
      password: hashedPassword,
      name,
      isAdmin
    });

    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        name: user.name,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Admin-only registration route (for creating users after initial setup)
router.post('/admin-register', authenticateToken, async (req, res) => {
  try {
    const { username, email, password, name, isAdmin } = req.body;
    
    // Check if the requesting user is an admin
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: 'Only administrators can create new users' });
    }

    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      username,
      email,
      password: hashedPassword,
      name,
      isAdmin: isAdmin || false
    });

    await user.save();

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        name: user.name,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Admin registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User profile routes
router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);
router.post('/upload-avatar', authenticateToken, uploadAvatar);
router.put('/change-password', authenticateToken, changePassword);

module.exports = router;
