import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  adminLogin,
  changePassword,
  getMe,
  listAdmins,
  createAdmin,
  deleteAdmin,
} from "../controllers/authController.js";
import { verifyAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// Slows down password guessing: 10 failed logins per 15 minutes per IP address.
// Successful logins are not counted.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de tentatives de connexion. Veuillez réessayer dans quelques minutes." },
});

// Password change and new administrators: 20 requests per 15 minutes per IP address
const sensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Trop de demandes. Veuillez réessayer dans quelques minutes." },
});

// POST /api/auth/login
router.post("/login", loginLimiter, adminLogin);

// PUT /api/auth/change-password (Protected)
router.put("/change-password", verifyAdmin, sensitiveLimiter, changePassword);

// Administrators (Protected)
router.get("/admins", verifyAdmin, listAdmins);
router.post("/admins", verifyAdmin, sensitiveLimiter, createAdmin);
router.delete("/admins/:id", verifyAdmin, deleteAdmin);

router.post("/logout", (req, res) => {
  const isProduction = process.env.NODE_ENV === "production";
  res.clearCookie("admin_token", {
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
    secure: isProduction,
    path: "/",
  });

  return res.status(200).json({
    message: "Logged out successfully",
  });
});
router.get("/me", verifyAdmin, getMe);

export default router;
