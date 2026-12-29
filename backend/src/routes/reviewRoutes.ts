import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  getPublicReviews,
  createReview,
  adminGetAllReviews,
  adminGetPendingReviewCount,
  updateReviewStatus,
  deleteReview
} from '../controllers/reviewController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';

const router = Router();

// Stops one person from flooding the moderation list: 5 reviews per 15 minutes per IP address.
// Visitors who go over the limit see this message in the "Laisser un avis" form.
const createReviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop d’avis envoyés. Veuillez réessayer dans quelques minutes.' }
});

// Public routes
router.get('/', getPublicReviews);
router.post('/', createReviewLimiter, createReview);

// Admin routes
router.get('/admin/all', verifyAdmin, adminGetAllReviews);
router.get('/admin/pending-count', verifyAdmin, adminGetPendingReviewCount);
router.put('/:id', verifyAdmin, updateReviewStatus);
router.delete('/:id', verifyAdmin, deleteReview);

export default router;