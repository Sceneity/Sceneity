import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFile } from '../controllers/uploadcontroller.js';
import { proxyDownload } from '../controllers/downloadController.js';

const uploadDir = path.resolve(process.cwd(), 'uploads');
const allowedTypes = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav'
]);
const maxUploadBytes = Number(process.env.MAX_UPLOAD_BYTES || 100 * 1024 * 1024);

const storage = multer.diskStorage({
    destination: function (req: any, file: any, cb: any) {
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req: any, file: any, cb: any) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: maxUploadBytes, files: 1 },
    fileFilter: (_req: any, file: any, cb: any) => {
        if (!allowedTypes.has(file.mimetype)) {
            cb(new Error('Unsupported upload type.'));
            return;
        }
        cb(null, true);
    }
});

const router = express.Router();

router.post('/', upload.single('file'), uploadFile);
router.get('/proxy-download', proxyDownload);

router.use((error: any, _req: any, res: any, next: any) => {
    if (!error) return next();
    if (error instanceof (multer as any).MulterError) {
        return res.status(400).json({ error: error.message });
    }
    if (error.message === 'Unsupported upload type.') {
        return res.status(400).json({ error: 'Upload a supported image, video, or audio file.' });
    }
    return next(error);
});

export default router;
