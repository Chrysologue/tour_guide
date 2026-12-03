"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_js_1 = require("../controllers/authController.js");
const authMiddleware_js_1 = require("../middleware/authMiddleware.js");
const router = (0, express_1.Router)();
// POST /api/auth/login
router.post("/login", authController_js_1.adminLogin);
// PUT /api/auth/change-password (Protected)
router.put("/change-password", authMiddleware_js_1.verifyAdmin, authController_js_1.changePassword);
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