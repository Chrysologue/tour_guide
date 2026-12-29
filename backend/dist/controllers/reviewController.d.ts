import { Request, Response } from 'express';
export declare const getPublicReviews: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createReview: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetAllReviews: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetPendingReviewCount: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateReviewStatus: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteReview: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=reviewController.d.ts.map