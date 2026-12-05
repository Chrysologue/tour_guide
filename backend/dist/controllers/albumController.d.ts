import { Request, Response } from 'express';
export declare const getAlbums: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getPublicAlbums: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getAlbumBySlug: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createAlbum: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateAlbum: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteAlbum: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=albumController.d.ts.map