"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const albumController_js_1 = require("../controllers/albumController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Public routes
router.get('/', albumController_js_1.getAlbums); // all albums (used by the dashboard)
router.get('/public/list', albumController_js_1.getPublicAlbums); // paginated, non-empty albums (public gallery)
router.get('/:slug', albumController_js_1.getAlbumBySlug);
// Admin routes
router.post('/', authMiddleware_js_1.verifyAdmin, albumController_js_1.createAlbum);
router.put('/:id', authMiddleware_js_1.verifyAdmin, albumController_js_1.updateAlbum);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, albumController_js_1.deleteAlbum);
exports.default = router;
//# sourceMappingURL=albumRoutes.js.map