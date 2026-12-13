import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { extractMetadata } from '../services/metadataService.js';
import { mediaDir, uploadUrlToPath } from '../services/paths.js';

const kindFromMime = (mime: any) => {
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  return 'file';
};

export async function uploadEditorMedia(req: any, res: any) {
  if (!req.file) return res.status(400).json({ error: 'Media file is required.' });

  const metadata = await extractMetadata(req.file.path);
  const relativeUrl = `/uploads/video-editor/media/${path.basename(req.file.filename)}`;

  res.status(201).json({
    success: true,
    media: {
      id: uuidv4(),
      name: req.file.filename,
      originalName: req.file.originalname,
      mime: req.file.mimetype,
      kind: kindFromMime(req.file.mimetype),
      size: req.file.size,
      url: relativeUrl,
      metadata,
      createdAt: new Date().toISOString(),
    },
  });
}

export async function deleteEditorMedia(req: any, res: any) {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') return res.status(400).json({ error: 'URL is required' });
    
    // Prevent path traversal
    if (url.includes('..')) return res.status(403).json({ error: 'Invalid path' });

    if (!url.startsWith('/uploads/video-editor/media/')) {
      return res.status(403).json({ error: 'Not a valid media path' });
    }

    const absolutePath = uploadUrlToPath(url);

    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }
    
    res.status(200).json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

export async function importEditorMediaFromUrl(req: any, res: any) {
  try {
    const { url, originalName } = req.body;
    if (!url || typeof url !== 'string') return res.status(400).json({ error: 'URL is required' });
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'Only HTTP(S) media URLs can be imported' });

    fs.mkdirSync(mediaDir, { recursive: true });

    const response = await axios.get(url, {
      responseType: 'stream',
      timeout: 120000,
      maxRedirects: 5,
      headers: { Accept: 'video/mp4,video/*;q=0.9,*/*;q=0.5' },
    });

    const rawContentType = String(response.headers['content-type'] || 'video/mp4');
    const contentType = (rawContentType.split(';')[0] || '').trim().toLowerCase();
    const urlPath = new URL(url).pathname.toLowerCase();
    const looksLikeVideo = contentType.startsWith('video/')
      || contentType === 'application/octet-stream'
      || /\.(mp4|webm|mov)(\?|$)/i.test(urlPath);

    if (!looksLikeVideo) {
      response.data.destroy();
      return res.status(400).json({ error: 'Imported URL must point to a video file' });
    }

    const ext = contentType.includes('webm') || urlPath.endsWith('.webm')
      ? '.webm'
      : contentType.includes('quicktime') || urlPath.endsWith('.mov')
        ? '.mov'
        : '.mp4';
    const safeOriginalName = String(originalName || `generated-video${ext}`).replace(/[\\/:*?"<>|]/g, '-');
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const outputPath = path.join(mediaDir, filename);

    await new Promise<void>((resolve, reject) => {
      const writer = fs.createWriteStream(outputPath);
      response.data.pipe(writer);
      writer.on('finish', resolve);
      writer.on('error', reject);
      response.data.on('error', reject);
    });

    const metadata = await extractMetadata(outputPath);
    const relativeUrl = `/uploads/video-editor/media/${filename}`;
    const stats = fs.statSync(outputPath);

    res.status(201).json({
      success: true,
      media: {
        id: uuidv4(),
        name: filename,
        originalName: safeOriginalName,
        mime: contentType,
        kind: 'video',
        size: stats.size,
        url: relativeUrl,
        serverUrl: relativeUrl,
        metadata,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    console.error('Import generated media error:', err.response?.data || err.message);
    res.status(500).json({ error: 'Failed to import generated video: ' + err.message });
  }
}
