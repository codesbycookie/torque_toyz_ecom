import { Router } from 'express';
import { zodValidate } from '@core/middlewares/zod.validator.js';
import { otpLimiter } from '@core/middlewares/ratelimit.middleware.ts';
import { sendOtpSchema, verifyOtpSchema } from './otp.validator.js';
import { sendOtp, verifyOtp } from './otp.controller.js';

const router = Router();

// both public — a user requesting an OTP or verifying one isn't logged in yet
router.post('/send', otpLimiter, zodValidate(sendOtpSchema, 'body', 'SendOtpSchema'), sendOtp);
router.post('/verify', otpLimiter, zodValidate(verifyOtpSchema, 'body', 'VerifyOtpSchema'), verifyOtp);

export default router;