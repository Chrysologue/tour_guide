"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const Admin_js_1 = require("../models/Admin.js");
const db_js_1 = require("../config/db.js");
async function seedAdmin() {
    try {
        await (0, db_js_1.connectToDatabase)();
        // Pull initial admin credentials from environment variables
        const email = process.env.INITIAL_ADMIN_EMAIL;
        const plainPassword = process.env.INITIAL_ADMIN_PASSWORD;
        if (!email || !plainPassword) {
            console.error('Error: INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be defined in your .env file');
            process.exit(1);
        }
        const existingAdmin = await Admin_js_1.Admin.findOne({ email });
        if (existingAdmin) {
            console.log('Admin user already exists!');
            process.exit(0);
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const passwordHash = await bcryptjs_1.default.hash(plainPassword, salt);
        await Admin_js_1.Admin.create({
            username: 'SuperAdmin',
            email,
            passwordHash
        });
        console.log(`Admin created successfully! Email: ${email}`);
        process.exit(0);
    }
    catch (err) {
        console.error('Error seeding admin:', err);
        process.exit(1);
    }
}
seedAdmin();
//# sourceMappingURL=seedAdmin.js.map