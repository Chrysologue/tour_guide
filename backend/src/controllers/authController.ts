import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Admin } from '../models/Admin.js';

const LIMITS = {
  usernameMin: 3,
  usernameMax: 40,
  emailMax: 254,
  passwordMin: 10,
  passwordMaxBytes: 72, // bcrypt ignores everything after 72 bytes
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[\p{L}\p{N} ._-]+$/u;
const BCRYPT_ROUNDS = 12;

// Compared against when the email is unknown, so that the answer takes as long as for a real account
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function isDuplicateKeyError(err: any): boolean {
  return err?.code === 11000;
}

// Returns an error message, or null when the password is acceptable
function checkPassword(password: unknown, forbidden: string[] = []): string | null {
  if (typeof password !== 'string') return 'Le mot de passe est obligatoire.';
  if (password.length < LIMITS.passwordMin) {
    return `Le mot de passe doit contenir au moins ${LIMITS.passwordMin} caractères.`;
  }
  if (Buffer.byteLength(password, 'utf8') > LIMITS.passwordMaxBytes) {
    return 'Le mot de passe est trop long (72 octets au maximum).';
  }
  const lower = password.toLowerCase();
  if (forbidden.some((word) => word && lower === word.toLowerCase())) {
    return 'Le mot de passe ne doit pas être identique à l’email ou au nom d’utilisateur.';
  }
  return null;
}

function signToken(admin: { _id: any; email: string }): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not defined');
  }
  return jwt.sign({ id: admin._id.toString(), email: admin.email }, secret, { expiresIn: '1d' });
}

function setAuthCookie(res: Response, token: string) {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('admin_token', token, {
    httpOnly: true, // Prevents JavaScript access on the frontend (XSS protection)
    sameSite: isProduction ? 'none' : 'lax', // 'none' needed if frontend & backend are on different domains in prod
    secure: isProduction, // Required when sameSite is 'none' or over HTTPS
    maxAge: 24 * 60 * 60 * 1000, // 1 day in milliseconds
    path: '/',
  });
}

// An admin as sent to the dashboard (never the password hash)
function toAdminView(admin: any, currentId: string | undefined) {
  return {
    _id: admin._id,
    username: admin.username,
    email: admin.email,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt ?? null,
    isCurrent: String(admin._id) === currentId,
  };
}

/* ------------------------------------------------------------------ */
/* Login, session, password                                            */
/* ------------------------------------------------------------------ */

// Admin Login
export const adminLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe obligatoires.' });
    }

    const admin = await Admin.findOne({ email: email.trim().toLowerCase() });

    // Always run one bcrypt comparison, so the response time does not reveal which emails exist
    const isPasswordValid = await bcrypt.compare(password, admin ? admin.passwordHash : DUMMY_HASH);
    if (!admin || !isPasswordValid) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signToken(admin);
    setAuthCookie(res, token);

    return res.status(200).json({
      message: 'Login successful',
      token,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Change my own password. The other sessions of this account are ended; this one stays open.
export const changePassword = async (req: Request, res: Response) => {
  try {
    // req.admin is attached by the verifyAdmin middleware
    const adminId = req.admin?.id;
    const { currentPassword, newPassword } = req.body ?? {};

    if (typeof currentPassword !== 'string' || !currentPassword || typeof newPassword !== 'string' || !newPassword) {
      return res.status(400).json({ error: 'Le mot de passe actuel et le nouveau mot de passe sont obligatoires.' });
    }

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ error: 'Administrateur introuvable.' });
    }

    const passwordError = checkPassword(newPassword, [admin.email, admin.username]);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    // 400 (not 401): a wrong current password must not look like an expired session
    const isPasswordValid = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Le mot de passe actuel est incorrect.' });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit être différent de l’actuel.' });
    }

    admin.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    admin.passwordChangedAt = new Date();
    await admin.save();

    // New cookie for this browser, issued after the change, so it stays logged in
    setAuthCookie(res, signToken(admin));

    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (err: any) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// The account that is logged in (the dashboard shows its name in the menu)
export const getMe = async (req: Request, res: Response) => {
  try {
    const admin = await Admin.findById(req.admin?.id).select('username email').lean();
    if (!admin) {
      return res.status(404).json({ error: 'Administrateur introuvable.' });
    }

    return res.status(200).json({
      admin: { id: String(admin._id), email: admin.email, username: admin.username },
    });
  } catch (err: any) {
    console.error('Get me error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

/* ------------------------------------------------------------------ */
/* Managing the administrators                                         */
/* ------------------------------------------------------------------ */

// All administrators (oldest first), with a flag on the one who is asking
export const listAdmins = async (req: Request, res: Response) => {
  try {
    const admins = await Admin.find({})
      .select('username email createdAt lastLoginAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean();

    return res.status(200).json(admins.map((admin) => toAdminView(admin, req.admin?.id)));
  } catch (err: any) {
    console.error('List admins error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Create another administrator
export const createAdmin = async (req: Request, res: Response) => {
  try {
    const input = req.body ?? {};

    const username = typeof input.username === 'string' ? input.username.trim() : '';
    if (
      username.length < LIMITS.usernameMin ||
      username.length > LIMITS.usernameMax ||
      !USERNAME_PATTERN.test(username)
    ) {
      return res.status(400).json({
        error: `Le nom doit contenir entre ${LIMITS.usernameMin} et ${LIMITS.usernameMax} caractères (lettres, chiffres, espaces, points, tirets).`,
      });
    }

    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.emailMax) {
      return res.status(400).json({ error: 'Veuillez indiquer une adresse email valide.' });
    }

    const passwordError = checkPassword(input.password, [email, username]);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    if (await Admin.exists({ email })) {
      return res.status(409).json({ error: 'Un administrateur avec cet email existe déjà.' });
    }
    if (await Admin.exists({ username })) {
      return res.status(409).json({ error: 'Ce nom est déjà utilisé.' });
    }

    const admin = await new Admin({
      username,
      email,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
    }).save();

    return res.status(201).json({
      message: 'Administrator created',
      admin: toAdminView(admin, req.admin?.id),
    });
  } catch (err: any) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ error: 'Cet administrateur existe déjà.' });
    }
    console.error('Create admin error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Delete an administrator. You cannot delete yourself, nor the last one.
export const deleteAdmin = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Identifiant invalide.' });
    }

    if (id === req.admin?.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' });
    }

    const admin = await Admin.findById(id).select('_id');
    if (!admin) {
      return res.status(404).json({ error: 'Administrateur introuvable.' });
    }

    if ((await Admin.countDocuments({})) <= 1) {
      return res.status(400).json({ error: 'Impossible de supprimer le dernier administrateur.' });
    }

    await Admin.findByIdAndDelete(id);
    return res.status(200).json({ message: 'Administrator deleted successfully' });
  } catch (err: any) {
    console.error('Delete admin error:', err);
    return res.status(500).json({ error: 'Erreur serveur.' });
  }
};
