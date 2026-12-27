import { Router } from 'express';
import {
  createInquiry,
  adminGetUnreadCount,
  adminGetAllInquiries,
  adminGetInquiry,
  replyToInquiry,
  updateInquiryStatus,
  deleteInquiry
} from '../controllers/inquiryController.js';
import { verifyAdmin } from '../middleware/authMiddleware.js';
import { inquiryLimiter } from '../middleware/rateLimiters.js';

const router = Router();

// Public route (limited to a few submissions per IP address)
router.post('/', inquiryLimiter, createInquiry);

// Admin routes
router.get('/unread-count', verifyAdmin, adminGetUnreadCount);
router.get('/admin/all', verifyAdmin, adminGetAllInquiries);
router.get('/admin/:id', verifyAdmin, adminGetInquiry);
router.post('/:id/reply', verifyAdmin, replyToInquiry);
router.put('/:id', verifyAdmin, updateInquiryStatus);
router.delete('/:id', verifyAdmin, deleteInquiry);

export default router;