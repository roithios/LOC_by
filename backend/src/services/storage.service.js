const fs = require('fs');
const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const { AppError } = require('../middleware/errors');

const uploadsDir = path.join(env.storageRoot, 'uploads');
const receiptsDir = path.join(env.storageRoot, 'receipts');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(receiptsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase() || '.jpg';
    callback(null, `releve-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  },
});

const uploadReadingPhoto = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) return callback(new AppError(400, 'La photo doit être une image.'));
    callback(null, true);
  },
}).single('photo');

function photoPublicUrl(file) {
  return file ? `/uploads/${file.filename}` : null;
}

function deleteUploadedFile(file) {
  if (file?.path) fs.unlink(file.path, () => {});
}

module.exports = { uploadReadingPhoto, photoPublicUrl, deleteUploadedFile, receiptsDir };
