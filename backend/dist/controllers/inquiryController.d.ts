import { Request, Response } from 'express';
export declare const createInquiry: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetUnreadCount: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetAllInquiries: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetInquiry: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateInquiryStatus: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const replyToInquiry: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteInquiry: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=inquiryController.d.ts.map