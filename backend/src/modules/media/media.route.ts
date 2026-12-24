import { Router, Request, Response } from 'express';
import { fetchFromCloudreve } from '@config/cloudreve.config.ts';

const router = Router();

export const basePath = '/media';

// Public image proxy for Cloudreve WebDAV assets (with immutable caching & CORP cross-origin)
router.get('/*path', async (req: Request, res: Response) => {
  try {
    const rawParam = (req.params as any).path;
    const remotePath = Array.isArray(rawParam) ? rawParam.join('/') : String(rawParam || '');

    // Strict path traversal & prefix guard
    if (
      !remotePath ||
      remotePath.includes('..') ||
      remotePath.includes('\\') ||
      !remotePath.startsWith('torque_toyz/')
    ) {
      return res.status(400).json({ success: false, message: 'Invalid media path' });
    }

    const upstream = await fetchFromCloudreve(remotePath);

    if (upstream.status === 404) {
      return res.status(404).json({ success: false, message: 'Media not found' });
    }

    if (!upstream.ok) {
      return res.status(502).json({ success: false, message: 'Failed to retrieve media from storage' });
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const buffer = Buffer.from(await upstream.arrayBuffer());

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    return res.status(200).send(buffer);
  } catch (err) {
    console.error('❌ Media proxy error:', err);
    return res.status(502).json({ success: false, message: 'Unable to fetch media' });
  }
});

export default router;
