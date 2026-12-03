import { Request, Response } from 'express';
export declare const getPublicCircuits: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const getPublicCircuitBySlug: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const adminGetAllCircuits: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const createCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const updateCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
export declare const deleteCircuit: (req: Request, res: Response) => Promise<Response<any, Record<string, any>>>;
//# sourceMappingURL=circuitController.d.ts.map