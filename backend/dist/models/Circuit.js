"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Circuit = exports.CIRCUIT_TAGS = void 0;
const mongoose_1 = require("mongoose");
// Themes shown as filter chips and badges on the public site.
// To add a theme, add it here AND in the frontend list of themes.
exports.CIRCUIT_TAGS = ['nature-faune', 'randonnee', 'plages-iles', 'culture'];
const ItineraryDaySchema = new mongoose_1.Schema({
    dayStart: { type: Number, required: true, min: 1 },
    dayEnd: { type: Number, default: null, min: 1 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', trim: true, maxlength: 1500 }
}, { _id: false });
// Only the title and slug are required, so an incomplete circuit can be saved as a draft.
// The extra requirements for publishing are checked by the controller.
const CircuitSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, default: '', trim: true, maxlength: 300 },
    description: { type: String, default: '', trim: true, maxlength: 8000 },
    location: { type: String, default: '', trim: true, maxlength: 80 },
    durationDays: { type: Number, default: 0, min: 0 },
    stops: [{ type: String, trim: true, maxlength: 80 }],
    highlights: [{ type: String, trim: true, maxlength: 200 }],
    itinerary: { type: [ItineraryDaySchema], default: [] },
    included: [{ type: String, trim: true, maxlength: 200 }],
    notIncluded: [{ type: String, trim: true, maxlength: 200 }],
    tags: [{ type: String, enum: [...exports.CIRCUIT_TAGS] }],
    coverImage: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Media', default: null },
    gallery: [{ type: mongoose_1.Schema.Types.ObjectId, ref: 'Media' }],
    sortOrder: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: false }
}, { timestamps: true });
// Speeds up the public list (published circuits, in display order)
CircuitSchema.index({ isPublished: 1, sortOrder: 1, createdAt: -1 });
exports.Circuit = (0, mongoose_1.model)('Circuit', CircuitSchema);
//# sourceMappingURL=Circuit.js.map