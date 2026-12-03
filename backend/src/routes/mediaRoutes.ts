import { Router } from 'express';
import { getPublicMedia, getAlbums, createMedia, updateMedia, deleteMedia, deleteAlbum } from '../controllers/mediaController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = Router();

// Public route
router.get('/', getPublicMedia);
router.get('/albums', getAlbums);

// Admin routes
router.post('/', verifyAdmin, upload.single('file'), createMedia);
router.delete('/albums/:name', verifyAdmin, deleteAlbum);
router.put('/:id', verifyAdmin, updateMedia);
router.delete('/:id', verifyAdmin, deleteMedia);

export default router;