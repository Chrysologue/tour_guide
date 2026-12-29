import { Schema, model, Document } from 'mongoose';

export interface IAdmin extends Document {
  username: string;
  email: string;
  passwordHash: string;
  lastLoginAt?: Date | null; // set at every successful login
  passwordChangedAt?: Date | null; // sessions started before this moment are no longer accepted
  createdAt: Date;
  updatedAt: Date;
}

const AdminSchema = new Schema<IAdmin>({
  username: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  lastLoginAt: { type: Date, default: null },
  passwordChangedAt: { type: Date, default: null },
}, { timestamps: true });

export const Admin = model<IAdmin>('Admin', AdminSchema);
