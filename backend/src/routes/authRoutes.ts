import { Router } from "express";
import {
  adminLogin,
  changePassword,
  getMe,
} from "../controllers/authController.js";
import { verifyAdmin } from "../middleware/authMiddleware.js";

const router = Router();

// POST /api/auth/login
router.post("/login", adminLogin);

// PUT /api/auth/change-password (Protected)
router.put("/change-password", verifyAdmin, changePassword);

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
