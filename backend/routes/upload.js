import express from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticate);

// Configure Cloudinary (optional - graceful fallback if not configured)
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } }); // 5MB

// Upload file (patient documents, lab reports, etc.)
router.post('/', authorize('admin', 'doctor', 'receptionist', 'patient'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return res.status(503).json({ message: 'File upload not configured. Add Cloudinary credentials to .env' });
    }
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'ai-clinic', resource_type: 'auto' },
        (err, result) => (err ? reject(err) : resolve(result))
      ).end(req.file.buffer);
    });
    res.json({ url: result.secure_url, publicId: result.public_id });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Upload failed' });
  }
});

export default router;
