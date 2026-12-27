import rateLimit from 'express-rate-limit';

interface LimiterOptions {
  windowMs: number;
  max: number;
  message: string;
}

const createLimiter = ({ windowMs, max, message }: LimiterOptions) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test',
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
        code: 'RATE_LIMITED',
        timestamp: new Date().toISOString(),
      });
    },
  });

// General baseline limit across /api/v1/*
export const generalApiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests, please try again later',
});

// Strict limit on login, register, password reset
export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts, please try again after 15 minutes',
});

// Strict limit on OTP send & verify (protects EmailJS quota & brute-force)
export const otpLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many OTP requests, please try again after 15 minutes',
});

// Checkout & payment creation/verification limit
export const orderPaymentLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many order or payment requests, please try again shortly',
});

// CPU-intensive PDF invoice generation limit
export const invoiceLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many invoice download requests, please try again later',
});
