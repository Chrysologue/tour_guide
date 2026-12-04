import { Document } from 'mongoose';
export interface IAlbum extends Document {
    name: string;
    slug: string;
    description: string;
    sortOrder: number;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Album: import("mongoose").Model<IAlbum, {}, {}, {}, Document<unknown, {}, IAlbum, {}, import("mongoose").DefaultSchemaOptions> & IAlbum & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IAlbum & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Album.d.ts.map