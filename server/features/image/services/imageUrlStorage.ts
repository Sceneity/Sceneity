import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '../../..');
const IMAGE_GENERATIONS_DIR = path.join(SERVER_ROOT, 'uploads', 'image-generations');

const DATA_IMAGE_RE = /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/;

const extensionFromMime = (mimeExt: any) => {
  const normalized = String(mimeExt || 'png').toLowerCase();
  if (normalized === 'jpeg') return 'jpg';
  if (['png', 'jpg', 'webp', 'gif', 'avif'].includes(normalized)) return normalized;
  return 'png';
};

export const isDataImageUrl = (value: any) => (
  typeof value === 'string' && DATA_IMAGE_RE.test(value.trim())
);

export const toPublicImageUrl = (req: any, value: any) => {
  const url = String(value || '').trim();
  if (!url) return '';
  if (/^(data:|blob:|https?:\/\/)/i.test(url)) return url;
  if (url.startsWith('//')) return `${req.protocol}:${url}`;

  const origin = process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`;
  if (url.startsWith('/')) return `${origin}${url}`;
  if (url.startsWith('uploads/')) return `${origin}/${url}`;

  return url;
};

export const persistDataImageUrl = async (dataUrl: any, idHint = crypto.randomUUID()) => {
  const match = String(dataUrl || '').trim().match(DATA_IMAGE_RE);
  if (!match || !match[1] || !match[2]) return dataUrl;

  await fs.mkdir(IMAGE_GENERATIONS_DIR, { recursive: true });

  const ext = extensionFromMime(match[1]);
  const buffer = Buffer.from(match[2], 'base64');
  const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
  const safeId = String(idHint || 'image').replace(/[^a-zA-Z0-9_-]/g, '-');
  const filename = `${safeId}-${hash}.${ext}`;
  const filePath = path.join(IMAGE_GENERATIONS_DIR, filename);

  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, buffer);
  }

  return `/uploads/image-generations/${filename}`;
};

export const materializeImageUrl = async (req: any, value: any, options: Record<string, any> = {}) => {
  if (!isDataImageUrl(value)) return toPublicImageUrl(req, value);

  const storedUrl = await persistDataImageUrl(value, options.idHint);

  if (options.pool && options.table && options.id) {
    try {
      await options.pool.query(
        `UPDATE ${options.table} SET ${options.column || 'image_url'} = $1 WHERE id = $2`,
        [storedUrl, options.id],
      );
    } catch (err: any) {
      console.warn(`[ImageStorage] Failed to update ${options.table}.${options.column || 'image_url'}: ${err.message}`);
    }
  }

  return toPublicImageUrl(req, storedUrl);
};
