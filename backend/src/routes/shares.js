const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { 
  shareFile, 
  unshareFile, 
  accessSharedFile 
} = require('../controllers/shareController');

// Share routes
router.post('/:id/share', authenticateToken, shareFile);
router.post('/:id/unshare', authenticateToken, unshareFile);
router.get('/shared/:token', accessSharedFile);

module.exports = router;
