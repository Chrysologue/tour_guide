"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Review = void 0;
const mongoose_1 = require("mongoose");
const ReviewSchema = new mongoose_1.Schema({
    circuitId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Circuit', default: null },
    customerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    isFeatured: { type: Boolean, default: false }
}, { timestamps: true });
// Speeds up the public lists (approved reviews, featured ones first when asked, newest first)
ReviewSchema.index({ status: 1, isFeatured: 1, createdAt: -1 });
exports.Review = (0, mongoose_1.model)('Review', ReviewSchema);
//# sourceMappingURL=Review.js.map