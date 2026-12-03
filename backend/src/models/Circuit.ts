import { Schema, model, Document, Types } from 'mongoose';

export interface ICircuit extends Document {
  title: string;
  slug: string;
  description: string;
  location: string;
  duration: string;
  coverImage?: Types.ObjectId | null;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CircuitSchema = new Schema<ICircuit>({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true },
  location: { type: String, required: true, trim: true },
  duration: { type: String, required: true },
  coverImage: { type: Schema.Types.ObjectId, ref: 'Media', default: null },
  isPublished: { type: Boolean, default: false }
}, { timestamps: true });

export const Circuit = model<ICircuit>('Circuit', CircuitSchema);
