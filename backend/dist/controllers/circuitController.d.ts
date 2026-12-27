import { Request, Response } from 'express';
export declare const getPublishedCircuits: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getCircuitBySlug: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetAllCircuits: (_req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=circuitController.d.ts.map