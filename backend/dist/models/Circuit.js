"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Circuit = void 0;
const mongoose_1 = require("mongoose");
const CircuitSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    location: { type: String, required: true, trim: true },
    duration: { type: String, required: true },
    coverImage: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Media', default: null },
    isPublished: { type: Boolean, default: false }
}, { timestamps: true });
exports.Circuit = (0, mongoose_1.model)('Circuit', CircuitSchema);
//# sourceMappingURL=Circuit.js.map