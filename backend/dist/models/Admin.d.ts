import { Document } from 'mongoose';
export interface IAdmin extends Document {
    username: string;
    email: string;
    passwordHash: string;
    lastLoginAt?: Date | null;
    passwordChangedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare const Admin: import("mongoose").Model<IAdmin, {}, {}, {}, Document<unknown, {}, IAdmin, {}, import("mongoose").DefaultSchemaOptions> & IAdmin & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IAdmin & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
//# sourceMappingURL=Admin.d.ts.map