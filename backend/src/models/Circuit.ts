import { Schema, model, Document, Types } from 'mongoose';

// Themes shown as filter chips and badges on the public site.
// To add a theme, add it here AND in the frontend list of themes.
export const CIRCUIT_TAGS = ['nature-faune', 'randonnee', 'plages-iles', 'culture'] as const;
export type CircuitTag = (typeof CIRCUIT_TAGS)[number];

// One step of the day-by-day program. A step can cover several days ("Jours 5-6").
export interface IItineraryDay {
  dayStart: number;
  dayEnd?: number | null;
  title: string;
  description: string;
}

export interface ICircuit extends Document {
  title: string;
  slug: string;
  summary: string; // short tagline, shown on cards and in the page header
  description: string; // the introduction text (paragraphs separated by blank lines)
  location: string; // region, e.g. "Nord de Madagascar"
  durationDays: number; // 0 while the circuit is still a draft
  stops: string[]; // route, e.g. ["Antananarivo", "Diego-Suarez", "Nosy Be"]
  highlights: string[]; // "Les points forts du voyage"
  itinerary: IItineraryDay[];
  included: string[];
  notIncluded: string[];
  tags: CircuitTag[];
  coverImage?: Types.ObjectId | null; // a Media of category "circuit"
  gallery: Types.ObjectId[]; // more Media of category "circuit", in display order
  sortOrder: number;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ItineraryDaySchema = new Schema<IItineraryDay>({
  dayStart: { type: Number, required: true, min: 1 },
  dayEnd: { type: Number, default: null, min: 1 },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', trim: true, maxlength: 1500 }
}, { _id: false });

// Only the title and slug are required, so an incomplete circuit can be saved as a draft.
// The extra requirements for publishing are checked by the controller.
const CircuitSchema = new Schema<ICircuit>({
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
  tags: [{ type: String, enum: [...CIRCUIT_TAGS] }],
  coverImage: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  gallery: [{ type: Schema.Types.ObjectId, ref: 'Media' }],
  sortOrder: { type: Number, default: 0 },
  isFeatured: { type: Boolean, default: false },
  isPublished: { type: Boolean, default: false }
}, { timestamps: true });

// Speeds up the public list (published circuits, in display order)
CircuitSchema.index({ isPublished: 1, sortOrder: 1, createdAt: -1 });

export const Circuit = model<ICircuit>('Circuit', CircuitSchema);