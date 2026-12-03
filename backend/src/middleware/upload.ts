import multer from 'multer';

// Keeps the uploaded file in memory (req.file.buffer) so the controller
// can stream it straight to Cloudinary without writing to disk.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB (raise if you upload large videos)
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  },
});
