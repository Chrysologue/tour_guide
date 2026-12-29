"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyAdmin = void 0;
const mongoose_1 = require("mongoose");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const Admin_js_1 = require("../models/Admin.js");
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
const verifyAdmin = async (req, res, next) => {
    const token = getToken(req);
    if (!token) {
        return res.status(401).json({
            error: 'Access denied. No token provided.'
        });
    }
    let decoded;
    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('JWT_SECRET is not defined');
        }
        decoded = jsonwebtoken_1.default.verify(token, secret);
    }
    catch (err) {
        return res.status(403).json({
            error: 'Invalid or expired token.'
        });
    }
    if (typeof decoded === 'string' ||
        typeof decoded.id !== 'string' ||
        typeof decoded.email !== 'string' ||
        !(0, mongoose_1.isValidObjectId)(decoded.id)) {
        return res.status(403).json({
            error: 'Invalid token payload'
        });
    }
    try {
        // The account must still exist: a deleted admin loses access right away,
        // even if the token has not expired yet.
        const admin = await Admin_js_1.Admin.findById(decoded.id).select('email passwordChangedAt').lean();
        if (!admin) {
            return res.status(403).json({
                error: 'Invalid or expired token.'
            });
        }
        // A password change ends every session started before it.
        if (admin.passwordChangedAt &&
            typeof decoded.iat === 'number' &&
            decoded.iat < Math.floor(new Date(admin.passwordChangedAt).getTime() / 1000)) {
            return res.status(403).json({
                error: 'Invalid or expired token.'
            });
        }
        req.admin = {
            id: decoded.id,
            email: admin.email
        };
        next();
    }
    catch (err) {
        console.error('verifyAdmin error:', err);
        return res.status(500).json({
            error: 'Erreur serveur.'
        });
    }
};
exports.verifyAdmin = verifyAdmin;
//# sourceMappingURL=authMiddleware.js.map