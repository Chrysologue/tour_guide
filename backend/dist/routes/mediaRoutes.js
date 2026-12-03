"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const mediaController_js_1 = require("../controllers/mediaController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const upload_js_1 = require("../middleware/upload.js");
const router = (0, express_1.Router)();
// Public route
router.get('/', mediaController_js_1.getPublicMedia);
router.get('/albums', mediaController_js_1.getAlbums);
// Admin routes
router.post('/', authMiddleware_js_1.verifyAdmin, upload_js_1.upload.single('file'), mediaController_js_1.createMedia);
router.delete('/albums/:name', authMiddleware_js_1.verifyAdmin, mediaController_js_1.deleteAlbum);
router.put('/:id', authMiddleware_js_1.verifyAdmin, mediaController_js_1.updateMedia);
router.delete('/:id', authMiddleware_js_1.verifyAdmin, mediaController_js_1.deleteMedia);
exports.default = router;
//# sourceMappingURL=mediaRoutes.js.map