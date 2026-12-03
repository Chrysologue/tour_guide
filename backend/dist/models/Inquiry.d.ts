import { Document, Types } from 'mongoose';
export interface IInquiry extends Document {
    circuitId?: Types.ObjectId | null;
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    status: 'new' | 'read' | 'replied' | 'archived';
    createdAt: Date;
    updatedAt: Date;
}
export declare const Inquiry: import("mongoose").Model<IInquiry, {}, {}, {}, Document<unknown, {}, IInquiry, {}, import("mongoose").DefaultSchemaOptions> & IInquiry & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IInquiry & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Inquiry.d.ts.map