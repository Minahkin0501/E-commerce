import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { HttpError } from '../middleware/error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadDir = path.resolve(__dirname, '../../uploads');

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// Vercel limits a request body to ~4.5 MB, so keep each file under that.
const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Storage mode:
 *  - Cloudinary when CLOUDINARY_URL (or CLOUDINARY_CLOUD_NAME + API key + secret) is set. Needed on Vercel,
 *    because its file system is read-only and temporary.
 *  - Local disk (server/uploads) otherwise, which is fine for development.
 */
const useCloudinary = () => Boolean(process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME);

let cloudinaryConfigured = false;
function configureCloudinary() {
  if (cloudinaryConfigured) return;
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  } else {
    cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
  }
  cloudinaryConfigured = true;
}

const fileFilter = (req, file, cb) =>
  ALLOWED[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Only JPG, PNG or WEBP images are allowed.'));

const limits = { fileSize: MAX_BYTES, files: 6 };

const memoryUpload = multer({ storage: multer.memoryStorage(), limits, fileFilter });

const diskUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (err) {
        cb(err);
      }
    },
    // never trust the original file name: generate our own
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED[file.mimetype]),
  }),
  limits,
  fileFilter,
});

/** Picks the right multer instance per request. Use as: upload.array('images', 6) */
export const upload = {
  array: (field, max) => (req, res, next) =>
    (useCloudinary() ? memoryUpload : diskUpload).array(field, max)(req, res, (err) => {
      if (err?.code === 'LIMIT_FILE_SIZE') return next(new HttpError(400, 'Each image must be 4 MB or smaller.'));
      next(err);
    }),
};

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: 'minahkins-closet',
          resource_type: 'image',
          transformation: [{ width: 2000, crop: 'limit', quality: 'auto:best', fetch_format: 'auto' }],
        },
        (err, result) => (err ? reject(err) : resolve(result.secure_url))
      )
      .end(buffer);
  });
}

// POST /api/admin/upload  (field name: "images")
export async function uploadImages(req, res) {
  const files = req.files || [];
  if (useCloudinary()) {
    configureCloudinary();
    const urls = await Promise.all(files.map((f) => uploadToCloudinary(f.buffer)));
    return res.status(201).json({ urls });
  }
  res.status(201).json({ urls: files.map((f) => `/uploads/${f.filename}`) });
}
