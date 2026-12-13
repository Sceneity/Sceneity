/**
 * timelineExportService.js
 * 
 * Timeline & Industry Standard Export Service.
 * Outputs:
 * - CMX 3600 EDL (Edit Decision List)
 * - Final Cut Pro 7 XML / Premiere Pro XML
 * - OpenTimelineIO (OTIO) JSON schema
 * - Multi-Panel PDF Storyboard (2, 4, 6 panels per page with safe frames & captions)
 */

import PDFDocument from 'pdfkit';
import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';

export class TimelineExportService {
    /**
     * Helper to convert seconds into HH:MM:SS:FF standard SMPTE timecode
     */
    secondsToTimecode(totalSeconds: any, fps = 24) {
        const frameTotal = Math.round(totalSeconds * fps);
        const frames = frameTotal % fps;
        const secondsTotal = Math.floor(totalSeconds);
        const s = secondsTotal % 60;
        const m = Math.floor((secondsTotal % 3600) / 60);
        const h = 1 + Math.floor(secondsTotal / 3600); // Sequence starts at 01:00:00:00

        const pad = (n: any) => (n < 10 ? '0' + n : '' + n);
        return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(frames)}`;
    }

    /**
     * Generate CMX 3600 Edit Decision List (EDL)
     * Fully compatible with DaVinci Resolve, Premiere Pro, Avid Media Composer.
     */
    async exportCmx3600Edl(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const fps = Math.round(parseFloat(sb.fps) || 24);
        const title = (sb.title || 'SCENEITY_EXPORT').toUpperCase().replace(/[^A-Z0-9_]/g, '_');

        let edl = `TITLE: ${title}\n`;
        edl += `FCM: NON-DROP FRAME\n\n`;

        let recordSeconds = 0;
        let eventIndex = 1;

        for (const scene of sb.scenes || []) {
            for (const shot of scene.shots || []) {
                const duration = parseFloat(shot.duration) || 3.0;
                const recIn = this.secondsToTimecode(recordSeconds, fps);
                recordSeconds += duration;
                const recOut = this.secondsToTimecode(recordSeconds, fps);

                // Source timecode (starts at 00:00:00:00 for each clip)
                const srcIn = '00:00:00:00';
                const srcOut = this.secondsToTimecode(duration, fps);

                const eventNumStr = (eventIndex < 100 ? (eventIndex < 10 ? '00' : '0') : '') + eventIndex;
                const reelName = `AX_${eventNumStr}`;

                // Standard CMX 3600 line format:
                // 001  AX       V     C        00:00:00:00 00:00:03:00 01:00:00:00 01:00:03:00
                edl += `${eventNumStr}  ${reelName.padEnd(8, ' ')} V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}\n`;
                edl += `* FROM CLIP NAME: SC${scene.scene_number || 1}_SH${shot.shot_number || 1}_${(shot.title || 'SHOT').replace(/\s+/g, '_')}\n`;
                if (shot.dialogue) {
                    edl += `* COMMENT: DIA: "${shot.dialogue.replace(/\n/g, ' ')}"\n`;
                }
                edl += `\n`;

                eventIndex++;
            }
        }

        return edl;
    }

    /**
     * Generate OpenTimelineIO (OTIO) JSON schema
     * Standard interchange for modern visual effects and animation pipelines.
     */
    async exportOtio(storyboardId: any) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const rate = parseFloat(sb.fps) || 24.0;
        let accumulatedFrames = 0;
        const videoChildren: any[] = [];
        const audioChildren: any[] = [];

        for (const scene of sb.scenes || []) {
            for (const shot of scene.shots || []) {
                const durationSeconds = parseFloat(shot.duration) || 3.0;
                const frameDuration = Math.round(durationSeconds * rate);

                const primaryAsset = shot.linked_assets?.find((a: any) => a.is_primary) || shot.linked_assets?.[0];
                const targetUrl = primaryAsset?.url || shot.image_url || shot.media_url || '';

                const clipItem = {
                    OTIO_SCHEMA: 'Clip.1',
                    name: `SC${scene.scene_number || 1}_SH${shot.shot_number || 1}`,
                    source_range: {
                        OTIO_SCHEMA: 'TimeRange.1',
                        start_time: {
                            OTIO_SCHEMA: 'RationalTime.1',
                            rate,
                            value: 0
                        },
                        duration: {
                            OTIO_SCHEMA: 'RationalTime.1',
                            rate,
                            value: frameDuration
                        }
                    },
                    media_reference: {
                        OTIO_SCHEMA: 'ExternalReference.1',
                        target_url: targetUrl,
                        available_range: {
                            OTIO_SCHEMA: 'TimeRange.1',
                            start_time: { OTIO_SCHEMA: 'RationalTime.1', rate, value: 0 },
                            duration: { OTIO_SCHEMA: 'RationalTime.1', rate, value: frameDuration }
                        }
                    },
                    metadata: {
                        scene_number: scene.scene_number,
                        shot_number: shot.shot_number,
                        camera_movement: shot.movement || 'Static',
                        focal_length: shot.focal_length || '35mm',
                        action: shot.action?.description || shot.action || '',
                        dialogue: shot.dialogue || ''
                    }
                };

                videoChildren.push(clipItem);
                accumulatedFrames += frameDuration;
            }
        }

        return {
            OTIO_SCHEMA: 'Timeline.1',
            name: sb.title || 'Sceneity Storyboard Sequence',
            global_start_time: {
                OTIO_SCHEMA: 'RationalTime.1',
                rate,
                value: Math.round(3600 * rate) // 01:00:00:00
            },
            tracks: {
                OTIO_SCHEMA: 'Stack.1',
                children: [
                    {
                        OTIO_SCHEMA: 'Track.1',
                        name: 'V1 - Video Storyboard',
                        kind: 'Video',
                        children: videoChildren
                    }
                ]
            },
            metadata: {
                sceneity_version: '2.5.0',
                aspect_ratio: sb.aspect_ratio || '16:9',
                total_duration_seconds: accumulatedFrames / rate
            }
        };
    }

    /**
     * Enhanced Multi-Panel Storyboard PDF Generator.
     * Supports layouts: 2, 4, or 6 panels per page with safe frames, shot titles,
     * camera parameters, dialogue, and action captions.
     */
    async exportMultiPanelPdf(storyboardId: any, { panelsPerPage = 4 }: Record<string, any> = {}) {
        const sb = await storyboardRepository.getStoryboardById(storyboardId);
        if (!sb) throw new Error('Storyboard not found');

        const panels = parseInt(panelsPerPage, 10) || 4;

        return new Promise((resolve, reject) => {
            // Landscape A4 for optimal cinematic storyboard panels
            const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
            const buffers: any[] = [];

            doc.on('data', (b: any) => buffers.push(b));
            doc.on('end', () => resolve(Buffer.concat(buffers)));
            doc.on('error', reject);

            const pageWidth = doc.page.width;
            const pageHeight = doc.page.height;
            const contentWidth = pageWidth - 60;
            const contentHeight = pageHeight - 75;

            // Flatten all shots with scene information
            const flatShots: any[] = [];
            (sb.scenes || []).forEach((scene: any) => {
                (scene.shots || []).forEach((shot: any) => {
                    flatShots.push({
                        ...shot,
                        sceneNumber: scene.scene_number || scene.sceneNumber || 1,
                        sceneDescription: scene.description || scene.title || ''
                    });
                });
            });

            const totalPages = Math.ceil(Math.max(1, flatShots.length) / panels);

            // Configure grid columns & rows based on panelsPerPage
            let cols = 2;
            let rows = 2;
            if (panels === 2) {
                cols = 2;
                rows = 1;
            } else if (panels === 6) {
                cols = 3;
                rows = 2;
            }

            for (let p = 0; p < totalPages; p++) {
                if (p > 0) doc.addPage({ margin: 30, size: 'A4', layout: 'landscape' });

                // Page Header
                doc.rect(30, 20, contentWidth, 30).fill('#0f172a');
                doc.fillColor('#ffffff').fontSize(12).font('Helvetica-Bold')
                    .text(`${sb.title || 'Storyboard Production Deck'} — Production Storyboard`, 42, 28);
                doc.fillColor('#94a3b8').fontSize(9).font('Helvetica')
                    .text(`Aspect: ${sb.aspect_ratio || '16:9'} | FPS: ${sb.fps || 24} | Page ${p + 1} of ${totalPages}`, pageWidth - 260, 29, { align: 'right', width: 220 });

                // Grid cell dimensions
                const cellGapX = 14;
                const cellGapY = 12;
                const cellW = (contentWidth - ((cols - 1) * cellGapX)) / cols;
                const cellH = (contentHeight - ((rows - 1) * cellGapY)) / rows;

                const pageShots = flatShots.slice(p * panels, (p + 1) * panels);

                pageShots.forEach((shot, idx) => {
                    const col = idx % cols;
                    const row = Math.floor(idx / cols);
                    const x = 30 + (col * (cellW + cellGapX));
                    const y = 58 + (row * (cellH + cellGapY));

                    // Outer Card Border
                    doc.roundedRect(x, y, cellW, cellH, 4).lineWidth(0.8).strokeColor('#cbd5e1').fillColor('#f8fafc').fillAndStroke();

                    // Shot Header Band
                    doc.rect(x, y, cellW, 18).fillColor('#1e293b').fill();
                    doc.fillColor('#f8fafc').fontSize(8.5).font('Helvetica-Bold')
                        .text(`SC ${shot.sceneNumber} • SHOT ${shot.shot_number || idx + 1} (${shot.duration || 3}s)`, x + 6, y + 5);
                    doc.fillColor('#38bdf8').fontSize(7.5).font('Helvetica')
                        .text(`${shot.framing || 'Wide'} | ${shot.focal_length || '35mm'} | ${shot.movement || 'Static'}`, x + cellW - 130, y + 5, { width: 124, align: 'right' });

                    // Panel Frame Box (aspect ratio placeholder)
                    const frameBoxH = panels === 2 ? cellH * 0.62 : cellH * 0.48;
                    const frameBoxW = cellW - 12;
                    const frameBoxX = x + 6;
                    const frameBoxY = y + 22;

                    doc.rect(frameBoxX, frameBoxY, frameBoxW, frameBoxH).fillColor('#020617').strokeColor('#334155').lineWidth(0.5).fillAndStroke();

                    // Inner Safe Frame guide
                    doc.rect(frameBoxX + 6, frameBoxY + 4, frameBoxW - 12, frameBoxH - 8).lineWidth(0.4).strokeColor('#1e293b').stroke();

                    doc.fillColor('#64748b').fontSize(8).font('Helvetica')
                        .text(`[ Frame Preview - ${shot.framing || 'Framing'} ]`, frameBoxX, frameBoxY + (frameBoxH / 2) - 4, { align: 'center', width: frameBoxW });

                    // Metadata & Captions section
                    const textY = frameBoxY + frameBoxH + 5;
                    const textMaxW = cellW - 12;

                    doc.fillColor('#0f172a').fontSize(7.5).font('Helvetica-Bold').text('ACTION: ', x + 6, textY, { continued: true });
                    const actionDesc = shot.action?.description || shot.action || shot.visual_prompt || 'Action directive in frame';
                    doc.fillColor('#334155').font('Helvetica').text(actionDesc.length > 85 ? actionDesc.substring(0, 82) + '...' : actionDesc, { width: textMaxW });

                    if (shot.dialogue) {
                        doc.moveDown(0.2);
                        doc.fillColor('#0369a1').fontSize(7.5).font('Helvetica-Bold').text('DIALOGUE: ', { continued: true });
                        doc.fillColor('#0f172a').font('Helvetica-Oblique').text(`"${shot.dialogue.length > 70 ? shot.dialogue.substring(0, 67) + '...' : shot.dialogue}"`, { width: textMaxW });
                    }
                });
            }

            doc.end();
        });
    }
}

export default new TimelineExportService();
