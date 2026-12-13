import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { applyVideoVfx } from '../features/video/editor/controllers/vfxController.js';
import { mediaDir } from '../features/video/editor/services/paths.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: (_req: any, _file: any, cb: any) => {
    fs.mkdirSync(mediaDir, { recursive: true });
    cb(null, mediaDir);
  },
  filename: (_req: any, file: any, cb: any) => {
    const ext = path.extname(file.originalname) || '.mp4';
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req: any, file: any, cb: any) => {
    if (!file.mimetype.startsWith('video/')) {
      cb(new Error('Only video uploads are supported for VFX.'));
      return;
    }
    cb(null, true);
  },
});

router.post('/apply', upload.single('video'), applyVideoVfx);

export default router;
