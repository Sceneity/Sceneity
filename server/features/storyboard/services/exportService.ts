import PDFDocument from 'pdfkit';
import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class ExportService {
    async getAnimaticTimeline(storyboardId: any) {
        const storyboard = await storyboardRepository.getStoryboardById(storyboardId);
        if (!storyboard) throw new Error('Storyboard not found');

        let accumulatedTime = 0.0;
        const timelineShots: any[] = [];

        for (const scene of storyboard.scenes || []) {
            for (const shot of scene.shots || []) {
                const duration = parseFloat(shot.duration) || 3.0;
                const startTime = accumulatedTime;
                accumulatedTime += duration;

                const primaryAsset = shot.linked_assets?.find((a: any) => a.is_primary) || shot.linked_assets?.[0];

                timelineShots.push({
                    id: shot.id,
                    sceneId: scene.id,
                    sceneNumber: scene.scene_number,
                    shotNumber: shot.shot_number,
                    title: shot.title,
                    startTime,
                    endTime: accumulatedTime,
                    duration,
                    mediaUrl: primaryAsset?.url || null,
                    dialogue: shot.dialogue,
                    voiceover: shot.voiceover_text,
                    subtitles: shot.subtitles || []
                });
            }
        }

        return {
            storyboardId,
            totalDuration: accumulatedTime,
            fps: parseFloat(storyboard.fps) || 24.0,
            shots: timelineShots
        };
    }

    async exportPdf(storyboardId: any) {
        const storyboard = await storyboardRepository.getStoryboardById(storyboardId);
        if (!storyboard) throw new Error('Storyboard not found');

        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({ margin: 40, size: 'A4' });
            const buffers: any[] = [];

            doc.on('data', (b: any) => buffers.push(b));
            doc.on('end', () => resolve(Buffer.concat(buffers)));
            doc.on('error', reject);

            // Title Header
            doc.fontSize(22).font('Helvetica-Bold').text(storyboard.title || 'Storyboard Production Deck', { align: 'center' });
            doc.moveDown(0.5);
            doc.fontSize(10).font('Helvetica').fillColor('#666666').text(
                `Aspect Ratio: ${storyboard.aspect_ratio || '16:9'}  |  Style: ${storyboard.style || 'Cinematic'}  |  Status: ${storyboard.status || 'Draft'}`,
                { align: 'center' }
            );
            doc.moveDown(1.5);

            // Scenes & Shots
            for (const scene of storyboard.scenes || []) {
                doc.fillColor('#000000').fontSize(14).font('Helvetica-Bold').text(`Scene ${scene.scene_number}: ${scene.description || 'Scene'}`);
                doc.moveDown(0.5);

                for (const shot of scene.shots || []) {
                    doc.fontSize(10).font('Helvetica-Bold').fillColor('#106876').text(`Shot ${shot.shot_number} — ${shot.title || 'Shot'}`);
                    doc.fontSize(9).font('Helvetica').fillColor('#333333').text(`Camera: ${shot.camera_angle || 'eye_level'} | Lens: ${shot.focal_length || '35mm'} | Lighting: ${shot.lighting || 'natural'} | Duration: ${shot.duration}s`);
                    if (shot.visual_prompt) {
                        doc.fillColor('#555555').text(`Visual: ${shot.visual_prompt}`);
                    }
                    if (shot.dialogue) {
                        doc.fillColor('#000000').font('Helvetica-Oblique').text(`Dialogue: "${shot.dialogue}"`);
                    }
                    doc.moveDown(0.8);
                }
                doc.moveDown(1);
            }

            doc.end();
        });
    }

    async exportJson(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');
        return {
            version: '2.0.0',
            exportedAt: new Date().toISOString(),
            storyboard: sb
        };
    }

    async exportToTimeline(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const projectId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        return {
            success: true,
            project: {
                id: projectId,
                title: `${sb.title || 'Storyboard'} (Video Project)`,
                fps: sb.fps || 24,
                storyboardId: sb.id
            }
        };
    }

    async convertToFlow(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const flowId = `flow_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        return {
            success: true,
            flow: {
                id: flowId,
                name: `${sb.title || 'Storyboard'} Flow Pipeline`,
                storyboardId: sb.id
            }
        };
    }
}

export default new ExportService();
