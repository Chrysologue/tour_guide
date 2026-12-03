"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyAdmin = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// Reads the JWT from the "admin_token" cookie set at login.
// Falls back to an "Authorization: Bearer <token>" header (useful for tools like Postman).
function getToken(req) {
    const cookieToken = req.cookies?.admin_token;
    if (typeof cookieToken === 'string' && cookieToken) {
        return cookieToken;
    }
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.split(' ')[1] || null;
    }
    return null;
}
const verifyAdmin = (req, res, next) => {
    const token = getToken(req);
    if (!token) {
        return res.status(401).json({
            error: 'Access denied. No token provided.'
        });
    }
    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('JWT_SECRET is not defined');
        }
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        if (typeof decoded === 'string' ||
            typeof decoded.id !== 'string' ||
            typeof decoded.email !== 'string') {
            return res.status(403).json({
                error: 'Invalid token payload'
            });
        }
        req.admin = {
            id: decoded.id,
            email: decoded.email
        };
        next();
    }
    catch (err) {
        return res.status(403).json({
            error: 'Invalid or expired token.'
        });
    }
};
exports.verifyAdmin = verifyAdmin;
//# sourceMappingURL=authMiddleware.js.map