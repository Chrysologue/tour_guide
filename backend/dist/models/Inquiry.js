"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Inquiry = void 0;
const mongoose_1 = require("mongoose");
const InquirySchema = new mongoose_1.Schema({
    circuitId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Circuit', default: null },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new' }
}, { timestamps: true });
exports.Inquiry = (0, mongoose_1.model)('Inquiry', InquirySchema);
//# sourceMappingURL=Inquiry.js.map