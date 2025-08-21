const mongoose = require('mongoose');

const fileMetadataSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalKey: { type: String, required: true },
  trashKey: { type: String },
  name: { type: String, required: true },
  type: { type: String, required: true },
  size: { type: String, required: true },
  starred: { type: Boolean, default: false },
  trashed: { type: Boolean, default: false },
  trashedAt: { type: Date },
  originalPath: { type: String },
  shared: { type: Boolean, default: false },
  shareToken: { type: String },
  shareExpiry: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('FileMetadata', fileMetadataSchema);
