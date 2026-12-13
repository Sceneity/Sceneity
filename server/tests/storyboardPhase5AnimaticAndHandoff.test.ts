/**
 * storyboardPhase5AnimaticAndHandoff.test.js
 * 
 * Unit test suite for Phase 5:
 * - 3D and VFX Handoff Service (Simulation tagging, CG asset checklist, USD/JSON Previs schema)
 * - Sound & Music Planning Service (Temp music cue sheets, Foley/SFX detection, emotional intensity curve)
 * - Timeline & Industry Export Service (CMX 3600 EDL, OpenTimelineIO, Multi-Panel PDF)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import vfxHandoffService from '../features/storyboard/services/vfxHandoffService.js';
import soundMusicService from '../features/storyboard/services/soundMusicService.js';
import timelineExportService from '../features/storyboard/services/timelineExportService.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';

describe('Phase 5: Animatic, 3D/VFX Handoff & Timeline Pipeline', () => {

    const mockStoryboard = {
        id: 'sb_blockbuster_phase5_test',
        title: 'Project Apex: Dawn of Guardians',
        fps: 24.0,
        aspect_ratio: '16:9',
        scenes: [
            {
                id: 'sc_01',
                scene_number: 1,
                title: 'Skyline Incursion',
                description: 'High-octane superhero aerial battle over the metropolis',
                shots: [
                    {
                        id: 'sh_01',
                        shot_number: 1,
                        title: 'Metropolis Establishing Wide',
                        duration: 3.5,
                        framing: 'Extreme Wide Shot',
                        focal_length: '24mm',
                        movement: 'crane up',
                        action: 'Heavy rain pours over neon skyline as distant smoke and flame rise from the city center.',
                        visual_prompt: 'Cinematic wide city under rain with glowing skyscrapers and distant fire',
                        dialogue: 'COMMAND: Target is descending fast.'
                    },
                    {
                        id: 'sh_02',
                        shot_number: 2,
                        title: 'Superhero Aerial Intercept',
                        duration: 2.0,
                        framing: 'Medium Action',
                        focal_length: '50mm',
                        movement: 'dolly in',
                        action: 'Guardian launches forward with a plasma energy beam blast, flying past debris at supersonic speed.',
                        visual_prompt: 'Hero flying forward with glowing energy beam blast, digital double motion',
                        vfx_flag: true
                    },
                    {
                        id: 'sh_03',
                        shot_number: 3,
                        title: 'Monolith Impact Explosion',
                        duration: 4.0,
                        framing: 'Close-Up Impact',
                        focal_length: '85mm',
                        movement: 'handheld',
                        action: 'Massive blast explodes as skyscraper facade collapses into concrete dust and sparks.',
                        visual_prompt: 'Explosion blast with falling concrete destruction Voronoi debris and sparks'
                    }
                ]
            },
            {
                id: 'sc_02',
                scene_number: 2,
                title: 'The Crater Confrontation',
                description: 'Tense standoff in the rain amidst burning rubble',
                shots: [
                    {
                        id: 'sh_04',
                        shot_number: 1,
                        title: 'Walking through the Embers',
                        duration: 3.0,
                        framing: 'Low Angle Hero',
                        focal_length: '35mm',
                        movement: 'slow push',
                        action: 'Guardian steps forward with heavy footstep in mud, cloak rustling as embers drift.',
                        visual_prompt: 'Low angle boots walking in muddy crater with embers and smoke',
                        dialogue: 'GUARDIAN: It ends here.'
                    }
                ]
            }
        ]
    };

    // Mock repository getStoryboardById for tests
    const origGetStoryboardById = storyboardRepository.getStoryboardById;
    storyboardRepository.getStoryboardById = async (id) => {
        if (id === mockStoryboard.id) return mockStoryboard;
        return origGetStoryboardById ? origGetStoryboardById.call(storyboardRepository, id) : null;
    };

    describe('1. 3D and VFX Handoff Service', () => {
        it('should detect simulation classifications and compute complexity rating', async () => {
            const breakdown = await vfxHandoffService.getVfxBreakdown(mockStoryboard.id);

            assert.strictEqual(breakdown.storyboardId, mockStoryboard.id);
            assert.strictEqual(breakdown.totalScenes, 2);
            assert.ok(breakdown.totalVfxShots >= 3, 'Should detect at least 3 VFX shots from actions');

            // Shot 1 has smoke, rain/particles, fire
            const shot1 = breakdown.vfxShots.find(s => s.shotId === 'sh_01');
            assert.ok(shot1, 'Shot 1 should be in VFX breakdown');
            assert.ok(shot1.simulations.includes('smoke') || shot1.simulations.includes('fire'));

            // Shot 2 has energy effects, flying / digital double
            const shot2 = breakdown.vfxShots.find(s => s.shotId === 'sh_02');
            assert.ok(shot2, 'Shot 2 should be in VFX breakdown');
            assert.ok(shot2.simulations.includes('energy_effects') || shot2.simulations.includes('digital_double'));

            // Shot 3 has destruction and sparks / particles
            const shot3 = breakdown.vfxShots.find(s => s.shotId === 'sh_03');
            assert.ok(shot3, 'Shot 3 should be in VFX breakdown');
            assert.ok(shot3.simulations.includes('destruction'));

            // Asset checklist verification
            assert.ok(breakdown.assetChecklist.length > 0, 'Checklist should contain required CG assets');
        });

        it('should export 3D Previs metadata with sensor geometry, optics, and FOV', async () => {
            const previs: any = await vfxHandoffService.exportPrevisData(mockStoryboard.id, 'json');

            assert.strictEqual(previs.schema_version, '1.2.0');
            assert.strictEqual(previs.project.fps, 24);
            assert.strictEqual(previs.shots.length, 4);

            const cam1 = previs.shots[0].camera;
            assert.strictEqual(cam1.sensor.width_mm, 36.0);
            assert.strictEqual(cam1.sensor.height_mm, 24.0);
            assert.strictEqual(cam1.optics.focal_length_mm, 24.0);
            assert.ok(cam1.optics.horizontal_fov_degrees > 70, '24mm lens should have wide FOV > 70 deg');

            // Verify Unreal nDisplay metadata
            assert.ok(previs.shots[0].virtual_set_unreal?.level_sequence_name.includes('SC1_SH1'));
        });

        it('should export USDA ASCII camera definitions for Houdini Solaris and Maya', async () => {
            const usda = await vfxHandoffService.exportPrevisData(mockStoryboard.id, 'usd');

            assert.ok(typeof usda === 'string');
            assert.ok(usda.startsWith('#usda 1.0'));
            assert.ok(usda.includes('def Scope "PrevisCameras"'));
            assert.ok(usda.includes('def Camera "CAM_SC1_SH1"'));
            assert.ok(usda.includes('float focalLength = 24'));
        });
    });

    describe('2. Sound and Music Planning Service', () => {
        it('should extract Foley, SFX, and Ambience sound cues per shot', async () => {
            const plan = await soundMusicService.getSoundMusicPlan(mockStoryboard.id);

            assert.strictEqual(plan.storyboardId, mockStoryboard.id);
            assert.strictEqual(plan.totalShots, 4);
            assert.strictEqual(plan.soundCues.length, 4);

            // Shot 4 has footsteps and cloak rustle foley
            const shot4Cue = plan.soundCues.find(s => s.shotId === 'sh_04');
            assert.ok(shot4Cue);
            assert.ok(shot4Cue.foley.some((f: any) => f.toLowerCase().includes('footstep') || f.toLowerCase().includes('fabric')));
        });

        it('should generate Hollywood music cue sheet and emotional intensity curve', async () => {
            const plan = await soundMusicService.getSoundMusicPlan(mockStoryboard.id);

            assert.strictEqual(plan.musicCues.length, 2);
            assert.strictEqual(plan.musicCues[0].cueNumber, '1M1');
            assert.ok(plan.musicCues[0].bpm > 0);
            assert.ok(plan.musicCues[0].instrumentation.length > 5);

            // Intensity curve
            assert.strictEqual(plan.intensityCurve.length, 4);
            plan.intensityCurve.forEach(pt => {
                assert.ok(pt.intensity >= 10 && pt.intensity <= 100);
            });
        });
    });

    describe('3. Timeline & Industry Standard Export Service', () => {
        it('should generate standard CMX 3600 Edit Decision List (EDL)', async () => {
            const edl = await timelineExportService.exportCmx3600Edl(mockStoryboard.id);

            assert.ok(typeof edl === 'string');
            assert.ok(edl.includes('TITLE: PROJECT_APEX__DAWN_OF_GUARDIANS'));
            assert.ok(edl.includes('FCM: NON-DROP FRAME'));
            // Check standard event 001 line:
            // 001  AX_001   V     C        00:00:00:00 00:00:03:12 01:00:00:00 01:00:03:12
            assert.ok(edl.includes('001  AX_001'));
            assert.ok(edl.includes('V     C'));
            assert.ok(edl.includes('* FROM CLIP NAME: SC1_SH1_Metropolis_Establishing_Wide'));
            assert.ok(edl.includes('002  AX_002'));
        });

        it('should generate OpenTimelineIO (OTIO) JSON schema', async () => {
            const otio = await timelineExportService.exportOtio(mockStoryboard.id);

            assert.strictEqual(otio.OTIO_SCHEMA, 'Timeline.1');
            assert.strictEqual(otio.tracks.OTIO_SCHEMA, 'Stack.1');
            const videoTrack = otio.tracks.children[0]!;
            assert.strictEqual(videoTrack.kind, 'Video');
            assert.strictEqual(videoTrack.children.length, 4);

            const clip1 = videoTrack.children[0];
            assert.strictEqual(clip1.OTIO_SCHEMA, 'Clip.1');
            assert.strictEqual(clip1.name, 'SC1_SH1');
            assert.strictEqual(clip1.source_range.duration.rate, 24);
        });

        it('should generate Multi-Panel Storyboard PDF buffer', async () => {
            const pdfBuffer = await timelineExportService.exportMultiPanelPdf(mockStoryboard.id, { panelsPerPage: 4 });

            assert.ok(Buffer.isBuffer(pdfBuffer));
            assert.ok(pdfBuffer.length > 500, 'PDF buffer should contain valid PDF data');
            // Check PDF magic bytes '%PDF'
            assert.strictEqual(pdfBuffer.toString('utf8', 0, 4), '%PDF');
        });
    });
});
