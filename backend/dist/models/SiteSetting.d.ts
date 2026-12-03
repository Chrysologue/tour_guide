import { Document } from 'mongoose';
export interface ISiteSetting extends Document {
    key: string;
    value: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
}
export declare const SiteSetting: import("mongoose").Model<ISiteSetting, {}, {}, {}, Document<unknown, {}, ISiteSetting, {}, import("mongoose").DefaultSchemaOptions> & ISiteSetting & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ISiteSetting & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=SiteSetting.d.ts.map