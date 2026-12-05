import { Router } from 'express';
import {
  getAlbums,
  getPublicAlbums,
  getAlbumBySlug,
  createAlbum,
  updateAlbum,
  deleteAlbum,
} from '../controllers/albumController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public routes
router.get('/', getAlbums); // all albums (used by the dashboard)
router.get('/public/list', getPublicAlbums); // paginated, non-empty albums (public gallery)
router.get('/:slug', getAlbumBySlug);

// Admin routes
router.post('/', verifyAdmin, createAlbum);
router.put('/:id', verifyAdmin, updateAlbum);
router.delete('/:id', verifyAdmin, deleteAlbum);

export default router;
