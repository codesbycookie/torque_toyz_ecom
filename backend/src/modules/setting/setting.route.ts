import { Router } from 'express';
import { upload } from '@config/cloudinary.config.ts';
import { authMiddleware } from '@core/middlewares/auth.middleware.js';
import { requireAdmin } from '@core/middlewares/access.middleware.ts';
import { zodValidate } from '@core/middlewares/zod.validator.js';
import { updateSettingSchema, bulkUpdateSettingsSchema } from './setting.validator.js';

import {
    getAllSettings,
    getSettingsGrouped,
    updateSetting,
    bulkUpdateSettings,
    downloadDatabaseDump,
    uploadBanner,
} from './setting.controller.ts';

const router = Router();

router.get('/public', getSettingsGrouped);

router.use(authMiddleware);
router.use(requireAdmin);

router.get('/', getSettingsGrouped); // powers the Settings page UI directly
router.get('/raw', getAllSettings); // flat list, for debugging/admin tools
router.get('/dump', downloadDatabaseDump); // route to stream a complete database dump

router.post('/upload-banner', upload.single('image'), uploadBanner);

router.put(
    '/bulk',
    zodValidate(bulkUpdateSettingsSchema, 'body', 'BulkUpdateSettingsSchema'),
    bulkUpdateSettings
);

router.put(
    '/:key',
    zodValidate(updateSettingSchema, 'body', 'UpdateSettingSchema'),
    updateSetting
);

export default router;