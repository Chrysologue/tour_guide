"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.changePassword = exports.adminLogin = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const Admin_js_1 = require("../models/Admin.js");
// Admin Login
const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        const admin = await Admin_js_1.Admin.findOne({ email: email.toLowerCase() });
        if (!admin) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        const isPasswordValid = await bcryptjs_1.default.compare(password, admin.passwordHash);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('JWT_SECRET is not defined');
        }
        const token = jsonwebtoken_1.default.sign({ id: admin._id.toString(), email: admin.email }, secret, { expiresIn: '1d' });
        const isProduction = process.env.NODE_ENV === 'production';
        res.cookie('admin_token', token, {
            httpOnly: true, // Prevents JavaScript access on the frontend (XSS protection)
            sameSite: isProduction ? 'none' : 'lax', // 'none' needed if frontend & backend are on different domains in prod
            secure: isProduction, // Required when sameSite is 'none' or over HTTPS
            maxAge: 24 * 60 * 60 * 1000, // 1 day in milliseconds
            path: '/',
        });
        return res.status(200).json({
            message: 'Login successful',
            token,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.adminLogin = adminLogin;
// Change Admin Password
const changePassword = async (req, res) => {
    try {
        // req.admin is attached by the verifyAdmin middleware
        const adminId = req.admin?.id;
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current password and new password are required' });
        }
        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'New password must be at least 6 characters long' });
        }
        const admin = await Admin_js_1.Admin.findById(adminId);
        if (!admin) {
            return res.status(404).json({ error: 'Admin not found' });
        }
        // Verify current password is correct
        const isPasswordValid = await bcryptjs_1.default.compare(currentPassword, admin.passwordHash);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }
        // Hash the new password
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(newPassword, salt);
        admin.passwordHash = hashedPassword;
        await admin.save();
        return res.status(200).json({ message: 'Password updated successfully' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
};
exports.changePassword = changePassword;
const getMe = (req, res) => {
    return res.status(200).json({ admin: req.admin });
};
exports.getMe = getMe;
//# sourceMappingURL=authController.js.map