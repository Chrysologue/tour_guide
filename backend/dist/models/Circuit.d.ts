import { Document, Types } from 'mongoose';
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
export declare const Circuit: import("mongoose").Model<ICircuit, {}, {}, {}, Document<unknown, {}, ICircuit, {}, import("mongoose").DefaultSchemaOptions> & ICircuit & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICircuit & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Circuit.d.ts.map