import { Document, Types } from 'mongoose';
export declare const CIRCUIT_TAGS: readonly ['nature-faune', 'randonnee', 'plages-iles', 'culture'];
export type CircuitTag = (typeof CIRCUIT_TAGS)[number];
export interface IItineraryDay {
    dayStart: number;
    dayEnd?: number | null;
    title: string;
    description: string;
}
export interface ICircuit extends Document {
    title: string;
    slug: string;
    summary: string;
    description: string;
    location: string;
    durationDays: number;
    stops: string[];
    highlights: string[];
    itinerary: IItineraryDay[];
    included: string[];
    notIncluded: string[];
    tags: CircuitTag[];
    coverImage?: Types.ObjectId | null;
    gallery: Types.ObjectId[];
    sortOrder: number;
    isFeatured: boolean;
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