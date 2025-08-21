function getFileType(fileName) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg': case 'jpeg': case 'png': case 'gif': case 'svg': case 'webp':
      return 'image';
    case 'mp4': case 'avi': case 'mov': case 'wmv': case 'flv':
      return 'video';
    case 'xls': case 'xlsx': case 'csv':
      return 'spreadsheet';
    case 'ppt': case 'pptx':
      return 'presentation';
    case 'doc': case 'docx': case 'txt': case 'pdf':
      return 'document';
    case 'zip': case 'rar': case '7z':
      return 'archive';
    default:
      return 'document';
  }
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString();
  }
}

function getTrashKey(originalKey, username) {
  const fileName = originalKey.replace(`${username}/`, '');
  const timestamp = Date.now();
  return `${username}/trash/${timestamp}_${fileName}`;
}

function getOriginalKeyFromTrash(trashKey, username) {
  const parts = trashKey.split('/');
  const fileNameWithTimestamp = parts[parts.length - 1];
  const fileName = fileNameWithTimestamp.substring(fileNameWithTimestamp.indexOf('_') + 1);
  return `${username}/${fileName}`;
}

function generateShareToken() {
  return require('crypto').randomBytes(20).toString('hex');
}

module.exports = {
  getFileType,
  formatFileSize,
  formatDate,
  getTrashKey,
  getOriginalKeyFromTrash,
  generateShareToken
};
