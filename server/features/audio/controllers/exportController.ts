import pool from '../../../config/db.js';
import path from 'path';
import { randomUUID } from 'crypto';
import { getAudioUploadsDir, resolveLocalAudioPath, saveAudioGeneration } from '../services/generationService.js';
import { generateAudiogramVideo, trimAudioFile } from '../services/ffmpegAudioService.js';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export const exportTimelineProject = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { title = 'Untitled Project', tracks } = req.body;
        if (!tracks || !tracks.length) return res.status(400).json({ error: 'No tracks provided' });

        const audioUploadsDir = getAudioUploadsDir();
        const fileName = `mix-${randomUUID()}.mp3`;
        const outputPath = path.join(audioUploadsDir, fileName);
        
        let inputs = '';
        let filterComplex = '';
        
        tracks.forEach((track: any, index: any) => {
            const localPath = path.resolve(audioUploadsDir, path.basename(track.url));
            inputs += `-i "${localPath}" `;
            const delayMs = Math.floor((track.startTime || 0) * 1000);
            const volume = track.volume !== undefined ? track.volume : 1;
            filterComplex += `[${index}:a]volume=${volume},adelay=${delayMs}|${delayMs}[a${index}]; `;
        });

        const mixInputs = tracks.map((_: any, i: any) => `[a${i}]`).join('');
        filterComplex += `${mixInputs}amix=inputs=${tracks.length}:duration=longest[out]`;

        const command = `ffmpeg -y ${inputs} -filter_complex "${filterComplex}" -map "[out]" "${outputPath}"`;
        await execPromise(command);

        const audioUrl = `/uploads/audio/${fileName}`;
        
        let projectId;
        if (userId) {
            const result = await pool.query(`INSERT INTO audio_projects (user_id, title, tracks_json, audio_url) VALUES ($1, $2, $3, $4) RETURNING id`, [userId, title, JSON.stringify(tracks), audioUrl]);
            projectId = result.rows[0].id;
        }

        res.json({ success: true, audioUrl, projectId });
    } catch (err) {
        console.error('[ExportController] Export timeline error:', err);
        res.status(500).json({ error: 'Failed to export timeline' });
    }
};

export const generateAudiogram = async (req: any, res: any) => {
    try {
        const { audioUrl, coverUrl, title = 'Audiogram', waveColor = '0x6366f1', bgColor = '0x0f172a' } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });

        const audioPath = resolveLocalAudioPath(audioUrl, req);
        let coverPath = null;
        if (coverUrl) {
            try {
                coverPath = await resolveLocalAudioPath(coverUrl, req);
            } catch {
                coverPath = null;
            }
        }

        const videoPath: any = await (generateAudiogramVideo as any)(audioPath, coverPath, { waveColor, bgColor });
        const videoUrl = `/uploads/audio/${path.basename(videoPath)}`;

        res.json({ success: true, videoUrl, title });
    } catch (err: any) {
        console.error('[ExportController] Audiogram generation error:', err);
        res.status(500).json({ error: err.message || 'Failed to generate audiogram' });
    }
};

export const trimAudio = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { audioUrl, startSec = 0, endSec, title = 'Trimmed Audio' } = req.body;
        if (!audioUrl) return res.status(400).json({ error: 'audioUrl is required' });

        const localPath = await resolveLocalAudioPath(audioUrl, req);
        const trimmedPath: any = await trimAudioFile(localPath, startSec, endSec);
        const newAudioUrl = `/uploads/audio/${path.basename(trimmedPath)}`;
        const duration = endSec ? Math.max(1, Math.round(endSec - startSec)) : null;

        const saved = await saveAudioGeneration({
            userId,
            prompt: `Trimmed: ${title}`,
            title: `${title} (Trimmed)`,
            genre: 'Audio Clip',
            audioUrl: newAudioUrl,
            duration,
            provider: 'ffmpeg',
            audioType: 'trimmed_clip'
        });

        res.json({ success: true, audioUrl: newAudioUrl, id: saved.id, duration });
    } catch (err: any) {
        console.error('[ExportController] Audio trim error:', err);
        res.status(500).json({ error: err.message || 'Failed to trim audio' });
    }
};
