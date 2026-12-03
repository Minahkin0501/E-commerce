import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

// Generous on purpose: a whole class may share one school network address.
export const apiLimiter = make(15 * 60 * 1000, 1000, 'Too many requests. Please slow down and try again in a few minutes.');

// Placing, paying and cancelling orders
export const orderLimiter = make(60 * 60 * 1000, 60, 'Too many order actions. Please try again later.');

// Image uploads (admin)
export const uploadLimiter = make(60 * 60 * 1000, 100, 'Too many uploads. Please try again later.');
