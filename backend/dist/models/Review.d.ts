import { Document, Types } from 'mongoose';
export interface IReview extends Document {
    circuitId?: Types.ObjectId | null;
    customerName: string;
    email: string;
    rating: number;
    comment: string;
    status: 'pending' | 'approved' | 'rejected';
    isFeatured: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Review: import("mongoose").Model<IReview, {}, {}, {}, Document<unknown, {}, IReview, {}, import("mongoose").DefaultSchemaOptions> & IReview & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IReview & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Review.d.ts.map