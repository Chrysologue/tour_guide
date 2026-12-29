"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = require("express-rate-limit");
const authController_js_1 = require("../controllers/authController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// Slows down password guessing: 10 failed logins per 15 minutes per IP address.
// Successful logins are not counted.
const loginLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Trop de tentatives de connexion. Veuillez réessayer dans quelques minutes." },
});
// Password change and new administrators: 20 requests per 15 minutes per IP address
const sensitiveLimiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Trop de demandes. Veuillez réessayer dans quelques minutes." },
});
// POST /api/auth/login
router.post("/login", loginLimiter, authController_js_1.adminLogin);
// PUT /api/auth/change-password (Protected)
router.put("/change-password", authMiddleware_js_1.verifyAdmin, sensitiveLimiter, authController_js_1.changePassword);
// Administrators (Protected)
router.get("/admins", authMiddleware_js_1.verifyAdmin, authController_js_1.listAdmins);
router.post("/admins", authMiddleware_js_1.verifyAdmin, sensitiveLimiter, authController_js_1.createAdmin);
router.delete("/admins/:id", authMiddleware_js_1.verifyAdmin, authController_js_1.deleteAdmin);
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
router.get("/me", authMiddleware_js_1.verifyAdmin, authController_js_1.getMe);
exports.default = router;
//# sourceMappingURL=authRoutes.js.map