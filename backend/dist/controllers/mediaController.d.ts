import { Request, Response } from 'express';
export declare const getPublicMedia: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getAlbums: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createMedia: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateMedia: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteMedia: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteAlbum: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=mediaController.d.ts.map