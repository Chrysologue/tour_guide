import { Router } from 'express';
import { getPublicMedia, createMedia, updateMedia, deleteMedia } from '../controllers/mediaController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Public route
router.get('/', getPublicMedia);

// Admin routes
router.post('/', verifyAdmin, upload.single('file'), createMedia);
router.put('/:id', verifyAdmin, updateMedia);
router.delete('/:id', verifyAdmin, deleteMedia);

export default router;