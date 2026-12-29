import { Request, Response, NextFunction } from 'express';
import { isValidObjectId } from 'mongoose';
import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.js';

// Reads the JWT from the "admin_token" cookie set at login.
// Falls back to an "Authorization: Bearer <token>" header (useful for tools like Postman).
function getToken(req: Request): string | null {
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

export const verifyAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'Access denied. No token provided.'
    });
  }

  let decoded: string | jwt.JwtPayload;

  try {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error('JWT_SECRET is not defined');
    }

    decoded = jwt.verify(token, secret);
  } catch (err) {
    return res.status(403).json({
      error: 'Invalid or expired token.'
    });
  }

  if (
    typeof decoded === 'string' ||
    typeof decoded.id !== 'string' ||
    typeof decoded.email !== 'string' ||
    !isValidObjectId(decoded.id)
  ) {
    return res.status(403).json({
      error: 'Invalid token payload'
    });
  }

  try {
    // The account must still exist: a deleted admin loses access right away,
    // even if the token has not expired yet.
    const admin = await Admin.findById(decoded.id).select('email passwordChangedAt').lean();

    if (!admin) {
      return res.status(403).json({
        error: 'Invalid or expired token.'
      });
    }

    // A password change ends every session started before it.
    if (
      admin.passwordChangedAt &&
      typeof decoded.iat === 'number' &&
      decoded.iat < Math.floor(new Date(admin.passwordChangedAt).getTime() / 1000)
    ) {
      return res.status(403).json({
        error: 'Invalid or expired token.'
      });
    }

    req.admin = {
      id: decoded.id,
      email: admin.email
    };

    next();
  } catch (err) {
    console.error('verifyAdmin error:', err);
    return res.status(500).json({
      error: 'Erreur serveur.'
    });
  }
};
