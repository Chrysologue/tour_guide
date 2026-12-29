import { Request, Response } from 'express';
export declare const adminLogin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const changePassword: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getMe: (req: Request, res: Response) => Response<any, Record<string, any>>;
export declare const listAdmins: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createAdmin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteAdmin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=authController.d.ts.map