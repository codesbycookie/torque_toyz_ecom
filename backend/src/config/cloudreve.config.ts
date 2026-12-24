import path from 'path';
import multer, { StorageEngine } from 'multer';
import { Request } from 'express';
import { ENV } from './env.config.ts';
import { ApiError } from '@core/errors/api.error.ts';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const createdDirsCache = new Set<string>();

function getWebDavBaseUrl(): string {
  const base = ENV.CLOUDREVE_WEBDAV_URL?.replace(/\/+$/, '');
  if (!base) {
    throw new ApiError(500, 'CLOUDREVE_WEBDAV_URL is not configured', 'STORAGE_CONFIG_ERROR');
  }
  return base;
}

function getWebDavAuthHeader(): string {
  const user = ENV.CLOUDREVE_USERNAME;
  const pass = ENV.CLOUDREVE_PASSWORD;
  if (!user || !pass) {
    throw new ApiError(500, 'Cloudreve WebDAV credentials are not configured', 'STORAGE_CONFIG_ERROR');
  }
  return `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
}

function encodeWebDavPath(remotePath: string): string {
  return remotePath
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function slugifySegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function ensureWebDavDir(dirPath: string): Promise<void> {
  const segments = dirPath.split('/').filter(Boolean);
  const baseUrl = getWebDavBaseUrl();
  const authHeader = getWebDavAuthHeader();

  let current = '';
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    if (createdDirsCache.has(current)) continue;

    const url = `${baseUrl}/${encodeWebDavPath(current)}/`;
    const res = await fetch(url, {
      method: 'MKCOL',
      headers: { Authorization: authHeader },
    });

    // 201 Created, 405 Method Not Allowed (already exists), 301/409 (exists)
    if (res.status === 201 || res.status === 405 || res.status === 301 || res.status === 409) {
      createdDirsCache.add(current);
      continue;
    }

    const errText = await res.text().catch(() => '');
    throw new Error(`Cloudreve MKCOL failed for "${current}" (${res.status}): ${errText}`);
  }
}

export async function uploadBufferToCloudreve(
  remotePath: string,
  buffer: Buffer,
  contentType: string
): Promise<void> {
  const cleanPath = remotePath.replace(/^\/+/, '');
  const dir = path.posix.dirname(cleanPath);
  if (dir && dir !== '.') {
    await ensureWebDavDir(dir);
  }

  const url = `${getWebDavBaseUrl()}/${encodeWebDavPath(cleanPath)}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: getWebDavAuthHeader(),
      'Content-Type': contentType || 'application/octet-stream',
      'Content-Length': String(buffer.length),
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Cloudreve PUT failed for "${cleanPath}" (${res.status}): ${errText}`);
  }
}

export async function deleteFromCloudreve(remotePath: string): Promise<void> {
  const cleanPath = remotePath.replace(/^\/+/, '');
  const url = `${getWebDavBaseUrl()}/${encodeWebDavPath(cleanPath)}`;
  await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: getWebDavAuthHeader() },
  });
}

export async function fetchFromCloudreve(remotePath: string): Promise<globalThis.Response> {
  const cleanPath = remotePath.replace(/^\/+/, '');
  const url = `${getWebDavBaseUrl()}/${encodeWebDavPath(cleanPath)}`;
  return fetch(url, {
    method: 'GET',
    headers: { Authorization: getWebDavAuthHeader() },
  });
}

function resolveFolderAndFilename(req: Request, file: Express.Multer.File): { folder: string; filename: string } {
  const ext = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.jpg';
  const baseOriginal = slugifySegment(path.basename(file.originalname, path.extname(file.originalname))) || 'image';

  let folder = 'torque_toyz/misc';
  let filename = `${Date.now()}-${baseOriginal}${ext}`;

  if (req.baseUrl.includes('/users')) {
    folder = 'torque_toyz/users';
  } else if (req.baseUrl.includes('/settings')) {
    folder = 'torque_toyz/banners';
  } else if (req.baseUrl.includes('/categories')) {
    const cleanName = req.body?.name ? slugifySegment(req.body.name) : 'unknown-category';
    folder = `torque_toyz/categories/${cleanName || 'unknown-category'}`;
    (req as any)._fileCounter = ((req as any)._fileCounter || 0) + 1;
    filename = `${cleanName || 'category'}_${Date.now()}_${(req as any)._fileCounter}${ext}`;
  } else if (req.baseUrl.includes('/products')) {
    const cleanName = req.body?.name ? slugifySegment(req.body.name) : 'unknown-product';
    folder = `torque_toyz/products/${cleanName || 'unknown-product'}`;
    (req as any)._fileCounter = ((req as any)._fileCounter || 0) + 1;
    filename = `${cleanName || 'product'}_${Date.now()}_${(req as any)._fileCounter}${ext}`;
  }

  return { folder, filename };
}

function buildPublicUrl(req: Request, remotePath: string): string {
  const cleanPath = remotePath.replace(/^\/+/, '');
  if (ENV.CLOUDREVE_PUBLIC_URL) {
    return `${ENV.CLOUDREVE_PUBLIC_URL.replace(/\/+$/, '')}/${cleanPath}`;
  }
  const apiBase = ENV.PUBLIC_API_URL
    ? ENV.PUBLIC_API_URL.replace(/\/+$/, '')
    : `${req.protocol}://${req.get('host')}`;
  return `${apiBase}/api/v1/media/${cleanPath}`;
}

class CloudreveStorage implements StorageEngine {
  _handleFile(
    req: Request,
    file: Express.Multer.File,
    callback: (error?: any, info?: Partial<Express.Multer.File>) => void
  ): void {
    const chunks: Buffer[] = [];
    file.stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    file.stream.on('error', (err) => callback(err));
    file.stream.on('end', async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const { folder, filename } = resolveFolderAndFilename(req, file);
        const remotePath = `${folder}/${filename}`;

        await uploadBufferToCloudreve(remotePath, buffer, file.mimetype);

        const publicUrl = buildPublicUrl(req, remotePath);
        callback(null, {
          destination: folder,
          filename,
          path: publicUrl,
          size: buffer.length,
        });
      } catch (err) {
        callback(err);
      }
    });
  }

  _removeFile(
    _req: Request,
    file: Express.Multer.File & { destination?: string; filename?: string },
    callback: (error: Error | null) => void
  ): void {
    if (file.destination && file.filename) {
      deleteFromCloudreve(`${file.destination}/${file.filename}`)
        .then(() => callback(null))
        .catch((err) => callback(err));
    } else {
      callback(null);
    }
  }
}

const storage: StorageEngine =
  ENV.NODE_ENV === 'test' ? multer.memoryStorage() : new CloudreveStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE_BYTES,
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only JPG, PNG, and WEBP image files are allowed', 'INVALID_FILE_TYPE'));
    }
  },
});
