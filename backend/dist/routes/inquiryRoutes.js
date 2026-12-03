"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const inquiryController_js_1 = require("../controllers/inquiryController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Public route
router.post('/', inquiryController_js_1.createInquiry);
// Admin routes
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.adminGetAllInquiries);
router.put('/:id', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.updateInquiryStatus);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, inquiryController_js_1.deleteInquiry);
exports.default = router;
//# sourceMappingURL=inquiryRoutes.js.map