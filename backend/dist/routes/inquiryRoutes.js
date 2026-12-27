"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const inquiryController_js_1 = require("../controllers/inquiryController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const rateLimiters_js_1 = require("../middleware/rateLimiters.js");
const router = (0, express_1.Router)();
// Public route (limited to a few submissions per IP address)
router.post('/', rateLimiters_js_1.inquiryLimiter, inquiryController_js_1.createInquiry);
// Admin routes
router.get('/unread-count', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.adminGetUnreadCount);
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.adminGetAllInquiries);
router.get('/admin/:id', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.adminGetInquiry);
router.post('/:id/reply', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.replyToInquiry);
router.put('/:id', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.updateInquiryStatus);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.deleteInquiry);
exports.default = router;
//# sourceMappingURL=inquiryRoutes.js.map