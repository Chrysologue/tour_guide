"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = require("express-rate-limit");
const reviewController_js_1 = require("../controllers/reviewController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Stops one person from flooding the moderation list: 5 reviews per 15 minutes per IP address.
// Visitors who go over the limit see this message in the "Laisser un avis" form.
const createReviewLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop d’avis envoyés. Veuillez réessayer dans quelques minutes.' }
});
// Public routes
router.get('/', reviewController_js_1.getPublicReviews);
router.post('/', createReviewLimiter, reviewController_js_1.createReview);
// Admin routes
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, reviewController_js_1.adminGetAllReviews);
router.get('/admin/pending-count', authMiddleware_js_1.verifyAdmin, reviewController_js_1.adminGetPendingReviewCount);
router.put('/:id', authMiddleware_js_1.verifyAdmin, reviewController_js_1.updateReviewStatus);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, reviewController_js_1.deleteReview);
exports.default = router;
//# sourceMappingURL=reviewRoutes.js.map