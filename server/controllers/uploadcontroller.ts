import { processMedia } from '../services/mediaProcessor.js';

export const uploadFile = async (req: any, res: any) => {
    try {
        if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
        
        // Process the file using FFmpeg
        const processed = await processMedia(req.file);
        
        const baseUrl = `${req.protocol}://${req.get('host')}/uploads/`;
        const originalUrl = `${baseUrl}${req.file.filename}`;
        
        res.json({ 
            url: originalUrl, 
            filename: req.file.filename, 
            mimetype: req.file.mimetype, 
            size: req.file.size,
            duration: processed.duration,
            codecInfo: processed.codecInfo,
            thumbnailUrl: processed.thumbnail ? `${baseUrl}${processed.thumbnail}` : null,
            waveformUrl: processed.waveform ? `${baseUrl}${processed.waveform}` : null,
            previewUrl: processed.preview ? `${baseUrl}${processed.preview}` : null,
        });
    } catch (err) {
        console.error('Upload Error:', err);
        res.status(500).json({ error: 'Upload failed' });
    }
};
