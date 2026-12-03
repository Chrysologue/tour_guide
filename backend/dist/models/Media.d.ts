import { Document, Types } from 'mongoose';
export interface IMedia extends Document {
    circuitId?: Types.ObjectId | null;
    type: 'image' | 'video';
    category: 'hero' | 'gallery' | 'circuit';
    album: string;
    url: string;
    publicId: string;
    altText: string;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Media: import("mongoose").Model<IMedia, {}, {}, {}, Document<unknown, {}, IMedia, {}, import("mongoose").DefaultSchemaOptions> & IMedia & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IMedia & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Media.d.ts.map