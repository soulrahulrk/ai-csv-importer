import rateLimit from 'express-rate-limit';

/** Protects the AI-backed import endpoint from accidental or abusive bulk traffic. */
export const importRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many imports. Please try again later.' } },
});
