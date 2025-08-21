const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { 
  getFiles, 
  uploadFile, 
  moveToTrash, 
  restoreFromTrash, 
  deleteFile, 
  toggleStar, 
  downloadFile 
} = require('../controllers/fileController');

// File routes
router.get('/', authenticateToken, getFiles);
router.post('/upload', authenticateToken, uploadFile);
router.post('/:id/trash', authenticateToken, moveToTrash);
router.post('/:id/restore', authenticateToken, restoreFromTrash);
router.delete('/:id', authenticateToken, deleteFile);
router.patch('/:id/star', authenticateToken, toggleStar);
router.get('/:id/download', authenticateToken, downloadFile);

module.exports = router;
