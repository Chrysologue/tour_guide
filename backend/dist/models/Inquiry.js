"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Inquiry = exports.INQUIRY_TYPES = exports.INQUIRY_STATUSES = void 0;
const mongoose_1 = require("mongoose");
exports.INQUIRY_STATUSES = ['new', 'read', 'replied', 'archived'];
exports.INQUIRY_TYPES = ['quote', 'contact']; // quote = "Demander un devis" on a circuit
const ReplySchema = new mongoose_1.Schema({
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, maxlength: 5000 },
    sentBy: { type: String, default: '' },
    sentAt: { type: Date, default: Date.now }
}, { _id: false });
const InquirySchema = new mongoose_1.Schema({
    type: { type: String, enum: [...exports.INQUIRY_TYPES], default: 'contact' },
    circuitId: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Circuit', default: null },
    circuitTitle: { type: String, default: '', trim: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 30 },
    travelers: { type: Number, default: null, min: 1, max: 50 },
    period: { type: String, trim: true, maxlength: 100 },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, maxlength: 3000 },
    consent: { type: Boolean, default: false },
    status: { type: String, enum: [...exports.INQUIRY_STATUSES], default: 'new' },
    replies: { type: [ReplySchema], default: [] }
}, { timestamps: true });
// Speeds up the dashboard list (filter by status, newest first) and the unread count
InquirySchema.index({ status: 1, createdAt: -1 });
exports.Inquiry = (0, mongoose_1.model)('Inquiry', InquirySchema);
//# sourceMappingURL=Inquiry.js.map