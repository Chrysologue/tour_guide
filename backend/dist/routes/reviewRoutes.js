"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const reviewController_js_1 = require("../controllers/reviewController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Public routes
router.get('/', reviewController_js_1.getPublicReviews);
router.post('/', reviewController_js_1.createReview);
// Admin routes
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, reviewController_js_1.adminGetAllReviews);
router.put('/:id', authMiddleware_js_1.verifyAdmin, reviewController_js_1.updateReviewStatus);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, reviewController_js_1.deleteReview);
exports.default = router;
//# sourceMappingURL=reviewRoutes.js.map