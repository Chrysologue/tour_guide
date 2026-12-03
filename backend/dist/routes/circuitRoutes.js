"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const circuitController_js_1 = require("../controllers/circuitController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Public routes (Visitors)
router.get('/', circuitController_js_1.getPublicCircuits);
router.get('/:slug', circuitController_js_1.getPublicCircuitBySlug);
// Admin routes (Protected by verifyAdmin middleware)
router.get('/admin/all', authMiddleware_js_1.verifyAdmin, circuitController_js_1.adminGetAllCircuits);
router.post('/', authMiddleware_js_1.verifyAdmin, circuitController_js_1.createCircuit);
router.put('/:id', authMiddleware_js_1.verifyAdmin, circuitController_js_1.updateCircuit);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, circuitController_js_1.deleteCircuit);
exports.default = router;
//# sourceMappingURL=circuitRoutes.js.map