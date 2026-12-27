"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
let transporter = null;
function getCredentials() {
    const user = process.env.GMAIL_USER?.trim();
    // Google shows app passwords in groups ("abcd efgh ijkl mnop"): spaces are removed
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
    return user && pass ? { user, pass } : null;
}
async function sendEmail({ to, subject, text }) {
    const credentials = getCredentials();
    if (!credentials) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error('Email is not configured (GMAIL_USER / GMAIL_APP_PASSWORD).');
        }
        console.log(['--- EMAIL (test mode, not sent) ---', `To: ${to}`, `Subject: ${subject}`, '', text, '-----------------------------------'].join('\n'));
        return { mode: 'console' };
    }
    if (!transporter) {
        transporter = nodemailer_1.default.createTransport({
            service: 'gmail',
            auth: { user: credentials.user, pass: credentials.pass },
            // Do not leave the dashboard waiting if Gmail does not answer
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 20000,
        });
    }
    const fromName = (process.env.MAIL_FROM_NAME?.trim() || 'Malaso Voyageur').replace(/["\r\n]/g, '');
    await transporter.sendMail({
        from: `"${fromName}" <${credentials.user}>`,
        to,
        subject,
        text,
        replyTo: credentials.user, // if the visitor answers, it goes to the agency mailbox
    });
    return { mode: 'smtp' };
}
//# sourceMappingURL=emailService.js.map