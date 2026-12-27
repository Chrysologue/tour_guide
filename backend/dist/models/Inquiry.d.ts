import { Document, Types } from 'mongoose';
export declare const INQUIRY_STATUSES: readonly ['new', 'read', 'replied', 'archived'];
export declare const INQUIRY_TYPES: readonly ['quote', 'contact'];
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export type InquiryType = (typeof INQUIRY_TYPES)[number];
export interface IReply {
    subject: string;
    message: string;
    sentBy: string;
    sentAt: Date;
}
export interface IInquiry extends Document {
    type: InquiryType;
    circuitId?: Types.ObjectId | null;
    circuitTitle: string;
    name: string;
    email: string;
    phone?: string;
    travelers?: number | null;
    period?: string;
    subject: string;
    message: string;
    consent: boolean;
    status: InquiryStatus;
    replies: IReply[];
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