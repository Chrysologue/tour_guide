"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const circuitController_js_1 = require("../controllers/circuitController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Public routes
router.get('/', circuitController_js_1.getPublishedCircuits);
// Admin routes. They have two path segments ("/admin/..."), so they never clash with "/:slug".
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, circuitController_js_1.adminGetAllCircuits);
router.get('/admin/:id', authMiddleware_js_1.verifyAdmin, circuitController_js_1.adminGetCircuit);
// Public: one circuit by its slug
router.get('/:slug', circuitController_js_1.getCircuitBySlug);
// Admin routes
router.post('/', authMiddleware_js_1.verifyAdmin, circuitController_js_1.createCircuit);
router.put('/:id', authMiddleware_js_1.verifyAdmin, circuitController_js_1.updateCircuit);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, circuitController_js_1.deleteCircuit);
exports.default = router;
//# sourceMappingURL=circuitRoutes.js.map