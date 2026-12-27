import { Router } from 'express';
import {
  getPublishedCircuits,
  getCircuitBySlug,
  adminGetAllCircuits,
  adminGetCircuit,
  createCircuit,
  updateCircuit,
  deleteCircuit,
} from '../controllers/circuitController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Public routes
router.get('/', getPublishedCircuits);

// Admin routes. They have two path segments ("/admin/..."), so they never clash with "/:slug".
router.get('/admin/all', verifyAdmin, adminGetAllCircuits);
router.get('/admin/:id', verifyAdmin, adminGetCircuit);

// Public: one circuit by its slug
router.get('/:slug', getCircuitBySlug);

// Admin routes
router.post('/', verifyAdmin, createCircuit);
router.put('/:id', verifyAdmin, updateCircuit);
router.delete('/:id', verifyAdmin, deleteCircuit);

export default router;