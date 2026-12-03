"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SiteSetting = void 0;
const mongoose_1 = require("mongoose");
const SiteSettingSchema = new mongoose_1.Schema({
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose_1.Schema.Types.Mixed, required: true }
}, { timestamps: true });
exports.SiteSetting = (0, mongoose_1.model)('SiteSetting', SiteSettingSchema);
//# sourceMappingURL=SiteSetting.js.map