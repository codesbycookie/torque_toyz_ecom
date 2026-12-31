import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import type { Request } from 'express';

interface LimiterOptions {
  windowMs: number;
  max: number;
  message: string;
  useUserKey?: boolean;
  skipMedia?: boolean;
}

const getUserIdFromRequest = (req: Request): string | null => {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const authHeader = req.headers?.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
  const token = (req as any).cookies?.access_token || bearerToken;

  if (!token) return null;

  try {
    const decoded = jwt.verify(token, secret) as Record<string, any>;
    const userId = decoded?.id || decoded?._id || decoded?.userId;
    return userId ? String(userId) : null;
  } catch {
    return null;
  }
};

const createLimiter = ({ windowMs, max, message, useUserKey = false, skipMedia = false }: LimiterOptions) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req: Request) =>
      process.env.NODE_ENV === 'test' ||
      (skipMedia && (req.path.startsWith('/media') || req.originalUrl.startsWith('/api/v1/media'))),
    keyGenerator: (req: Request) => {
      if (useUserKey) {
        const userId = getUserIdFromRequest(req);
        if (userId) return `user:${userId}`;
      }
      return ipKeyGenerator(req.ip || 'unknown');
    },
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
        code: 'RATE_LIMITED',
        timestamp: new Date().toISOString(),
      });
    },
  });

// General baseline limit across /api/v1/* (keyed by userId when authenticated, IP for guests; skips /media)
export const generalApiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  useUserKey: true,
  skipMedia: true,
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
