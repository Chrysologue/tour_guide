"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Media = void 0;
const mongoose_1 = require("mongoose");
const MediaSchema = new mongoose_1.Schema({
    circuitId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Circuit', default: null },
    // Only gallery photos belong to an album
    albumId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Album', default: null, index: true },
    type: { type: String, enum: ['image', 'video'], required: true },
    category: { type: String, enum: ['hero', 'gallery', 'circuit'], required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    altText: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 }
}, { timestamps: true });
exports.Media = (0, mongoose_1.model)('Media', MediaSchema);
//# sourceMappingURL=Media.js.map