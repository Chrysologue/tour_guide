import rateLimit from 'express-rate-limit';

// Public form (contact / quote request): at most 5 submissions per IP address every 15 minutes.
// This slows down spam without bothering real visitors.
export const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de demandes envoyées. Veuillez réessayer dans quelques minutes.' },
});
