import { Schema, model, Document, Types } from 'mongoose';

export const INQUIRY_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export const INQUIRY_TYPES = ['quote', 'contact'] as const; // quote = "Demander un devis" on a circuit

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export type InquiryType = (typeof INQUIRY_TYPES)[number];

// An answer sent to the visitor from the dashboard (also sent to them by email)
export interface IReply {
  subject: string;
  message: string;
  sentBy: string; // email of the admin who replied
  sentAt: Date;
}

export interface IInquiry extends Document {
  type: InquiryType;
  circuitId?: Types.ObjectId | null;
  circuitTitle: string; // copy of the circuit title, so the inquiry stays readable if the circuit is renamed or deleted
  name: string;
  email: string;
  phone?: string;
  travelers?: number | null; // quote requests only
  period?: string; // preferred travel period, quote requests only
  subject: string;
  message: string;
  consent: boolean; // the visitor agreed that their data is used to answer the request
  status: InquiryStatus;
  replies: IReply[];
  createdAt: Date;
  updatedAt: Date;
}

const ReplySchema = new Schema<IReply>({
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, maxlength: 5000 },
  sentBy: { type: String, default: '' },
  sentAt: { type: Date, default: Date.now }
}, { _id: false });

const InquirySchema = new Schema<IInquiry>({
  type: { type: String, enum: [...INQUIRY_TYPES], default: 'contact' },
  circuitId: { type: Schema.Types.ObjectId, ref: 'Circuit', default: null },
  circuitTitle: { type: String, default: '', trim: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 30 },
  travelers: { type: Number, default: null, min: 1, max: 50 },
  period: { type: String, trim: true, maxlength: 100 },
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, maxlength: 3000 },
  consent: { type: Boolean, default: false },
  status: { type: String, enum: [...INQUIRY_STATUSES], default: 'new' },
  replies: { type: [ReplySchema], default: [] }
}, { timestamps: true });

// Speeds up the dashboard list (filter by status, newest first) and the unread count
InquirySchema.index({ status: 1, createdAt: -1 });

export const Inquiry = model<IInquiry>('Inquiry', InquirySchema);