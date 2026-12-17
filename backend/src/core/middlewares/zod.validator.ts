import { ZodSchema } from 'zod';
import { Request, Response, NextFunction } from 'express';
import sendResponse from '@core/constants/responsewrapper.constant.ts';
import { redactSensitive } from '@core/constants/logger.constant.ts';
import { ENVCONFIG } from '@config/env.config.ts';

const shouldLogValidation = !ENVCONFIG.prod && ENVCONFIG.debug;

export const zodValidate =
  (
    schema: ZodSchema,
    property: 'body' | 'query' | 'params' = 'body',
    schemaName = 'UnknownSchema'
  ) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (shouldLogValidation) {
      console.log('────────────────────────────────────');
      console.log('🔍 ZOD VALIDATION STARTED');
      console.log('📌 Schema:', schemaName);
      console.log('📌 Property:', property);
      console.log('📌 Route:', `${req.method} ${req.originalUrl}`);
      console.log('📥 Incoming Data:', redactSensitive(req[property]));
    }

    const result = schema.safeParse(req[property]);

    if (!result.success) {
      const issues = result.error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));

      if (shouldLogValidation) {
        console.log('❌ VALIDATION FAILED');
        console.log('🧨 Errors:', issues);
        console.log('────────────────────────────────────');
      }

      return sendResponse.validationError(res, issues.map((i) => i.message).join(', '));
    }

    if (shouldLogValidation) {
      console.log('✅ VALIDATION PASSED');
      console.log('🧼 Sanitized Data:', redactSensitive(result.data));
      console.log('➡️ Forwarding to controller');
      console.log('────────────────────────────────────');
    }

    if (property === 'query') {
      for (const key in req.query) {
        delete req.query[key];
      }
      Object.assign(req.query, result.data);
    } else {
      req[property] = result.data;
    }
    next();
  };
