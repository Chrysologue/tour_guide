"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.inquiryLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
// Public form (contact / quote request): at most 5 submissions per IP address every 15 minutes.
// This slows down spam without bothering real visitors.
exports.inquiryLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de demandes envoyées. Veuillez réessayer dans quelques minutes.' },
});
//# sourceMappingURL=rateLimiters.js.map