"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const siteSettingController_js_1 = require("../controllers/siteSettingController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
router.get('/:key', siteSettingController_js_1.getSettingByKey);
router.post('/', authMiddleware_js_1.verifyAdmin, siteSettingController_js_1.upsertSetting);
exports.default = router;
//# sourceMappingURL=siteSettingRoutes.js.map