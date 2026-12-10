import multer from 'multer';
import sharp from 'sharp';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 4
  }
});

export const processImage = async (buffer, originalFilename = 'upload.jpg') => {
  try {
    // Process image: strip EXIF, resize to max 1600px, convert to JPEG
    const processed = await sharp(buffer)
      .rotate() // Auto-orient based on EXIF, then strip EXIF
      .resize(1600, 1600, { fit: 'inside' })
      .jpeg({ quality: 82 })
      .toBuffer();

    const { width, height } = await sharp(processed).metadata();
    const filename = (originalFilename || 'upload.jpg').split(/[/\\]/).pop();
    const sha256 = crypto.createHash('sha256').update(processed).digest('hex');

    return {
      buffer: processed,
      filename,
      width,
      height,
      sha256,
      bytes: processed.length
    };
  } catch (err) {
    throw new ApiError(400, 'INVALID_IMAGE', 'Please upload a valid image file (JPEG, PNG, or WebP).');
  }
};

export const saveToGridFS = async (buffer, filename, contentType) => {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');
  const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'uploads' });
  const uploadStream = bucket.openUploadStream(filename, { contentType });

  return new Promise((resolve, reject) => {
    uploadStream.on('finish', () => resolve(uploadStream.id));
    uploadStream.on('error', reject);
    uploadStream.end(buffer);
  });
};

export const getFromGridFS = async (id, res, filename = 'photo.jpg') => {
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');
  const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'uploads' });
  const downloadStream = bucket.openDownloadStream(id);

  res.set({
    'Content-Type': 'image/jpeg',
    'Content-Disposition': `inline; filename="${filename}"`,
    'Cache-Control': 'immutable, max-age=31536000'
  });

  downloadStream.on('error', () => {
    if (!res.headersSent) res.status(404).end();
  });
  downloadStream.pipe(res);
};