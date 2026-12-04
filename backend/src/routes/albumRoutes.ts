import { Router } from 'express';
import {
  getAlbums,
  getAlbumBySlug,
  createAlbum,
  updateAlbum,
  deleteAlbum,
} from '../controllers/albumController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public routes
router.get('/', getAlbums);
router.get('/:slug', getAlbumBySlug);

// Admin routes
router.post('/', verifyAdmin, createAlbum);
router.put('/:id', verifyAdmin, updateAlbum);
router.delete('/:id', verifyAdmin, deleteAlbum);

export default router;
