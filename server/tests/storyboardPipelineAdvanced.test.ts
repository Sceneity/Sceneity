import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository, { formatCanonicalShot } from '../features/storyboard/repositories/storyboardRepository.js';
import continuityEngine from '../features/storyboard/services/continuityEngine.js';
import storyboardGenerationService from '../features/storyboard/services/storyboardGenerationService.js';
import storyboardAiService from '../features/storyboard/services/storyboardAiService.js';

console.log('🧪 Running Storyboard Advanced Pipeline Integration Tests...');

async function runTests() {
    let testUserId = null;
    let testStoryboardId = null;

    try {
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping DB test: No users found');
            return;
        }
        testUserId = userRes.rows[0].id;

        // 1. Test Storyboard & Scene
        const sb = await storyboardRepository.createStoryboard({
            userId: testUserId,
            title: 'Sci-Fi Odyssey Master',
            prompt: 'An interstellar exploratory crew encounters an ancient monolith',
            style: 'cinematic',
            aspectRatio: '16:9'
        });
        testStoryboardId = sb.id;

        const scene = await storyboardRepository.createScene({
            storyboardId: sb.id,
            sceneNumber: 1,
            duration: 6.0,
            description: 'Approaching the Monolith'
        });

        // 2. Test Canonical Shot Representation
        const shot1 = await storyboardRepository.createShot({
            sceneId: scene.id,
            shotNumber: 1,
            title: 'Monolith Discovery',
            canonical: {
                visual: {
                    prompt: 'Astronaut standing before monolithic structure on red dusty planet',
                    style: 'cinematic',
                    mood: 'heroic',
                    framing: 'wide'
                },
                camera: {
                    angle: 'low_angle',
                    movement: 'dolly_in',
                    focalLength: '24mm',
                    shotType: 'wide'
                },
                lighting: {
                    setup: 'golden_hour'
                },
                audio: {
                    dialogue: 'We found it.',
                    voiceover: 'Log date 2442.',
                    sfx: 'Radio static and wind'
                },
                continuity: {
                    locks: {
                        character: true,
                        location: true,
                        style: true,
                        lighting: true,
                        camera: true
                    }
                }
            }
        });

        assert(shot1.canonical, 'Shot must have canonical representation');
        assert.strictEqual(shot1.canonical.visual.framing, 'wide');
        assert.strictEqual(shot1.canonical.camera.focalLength, '24mm');
        assert.strictEqual(shot1.canonical.continuity.locks.character, true);
        assert.strictEqual(shot1.canonical.continuity.locks.camera, true);
        assert.strictEqual(shot1.canonical.continuity.locks.lighting, true);
        console.log('✅ Canonical Shot Representation created and verified');

        // Test update via canonical object
        const updatedShot1 = await storyboardRepository.updateShot(shot1.id, {
            canonical: {
                camera: {
                    focalLength: '35mm'
                },
                audio: {
                    dialogue: 'It is reacting to our proximity.'
                }
            }
        });
        assert.strictEqual(updatedShot1.canonical.camera.focalLength, '35mm');
        assert.strictEqual(updatedShot1.dialogue, 'It is reacting to our proximity.');
        console.log('✅ Canonical Shot update verified');

        // 3. Test 5 Reference Locks in AI Service
        const composedPrompt = storyboardAiService.composeShotPrompt({
            shot: updatedShot1,
            characters: [{ name: 'Commander Nova', physical_attributes: { hair: 'black', eyes: 'brown' }, wardrobe: [{ name: 'EVA Suit' }] }],
            location: { name: 'Titan Ridge', environment_details: { lighting: 'Amber sunset' } },
            style: 'cinematic'
        });
        assert(composedPrompt.components.locks.camera, 'Camera lock must be active in prompt composition');
        assert(composedPrompt.components.locks.lighting, 'Lighting lock must be active in prompt composition');
        assert(composedPrompt.composedPrompt.includes('[LOCKED CAMERA'), 'Prompt must contain locked camera directive');
        assert(composedPrompt.composedPrompt.includes('[LOCKED LIGHTING'), 'Prompt must contain locked lighting directive');
        console.log('✅ 5 Reference Locks strictly enforced in composed prompt');

        // 4. Test Continuity 3.0 Engine (Cinematography checks)
        const shot2 = await storyboardRepository.createShot({
            sceneId: scene.id,
            shotNumber: 2,
            title: 'Extreme Close Up Lens Jump',
            cameraAngle: 'close_up',
            movement: 'pan_left', // opposite to pan_right
            duration: 3.0,
            visualPrompt: 'Astronaut eyes behind visor',
            focalLength: '100mm', // 100mm vs 35mm -> focal length jump!
            characterId: 'char_same_hero',
            lighting: 'golden_hour'
        });

        // Set same character on shot1 for test
        await storyboardRepository.updateShot(shot1.id, { characterId: 'char_same_hero' });
        const refreshedSb = await storyboardRepository.getStoryboardById(sb.id, testUserId);
        const auditResult = continuityEngine.auditStoryboard(refreshedSb.scenes);

        assert(auditResult.scores.cinematography, 'Continuity 3.0 must report cinematography score');
        const cinemaWarnings = auditResult.warnings.filter(w => w.category === 'cinematography' || w.type === 'focal_length_jump');
        assert(cinemaWarnings.length >= 1, 'Should detect focal length jump between 35mm and 100mm');
        console.log(`✅ Continuity 3.0 detected: ${cinemaWarnings.map(w => w.type).join(', ')} (Score: ${auditResult.scores.cinematography.score}%)`);

        // 5. Test AI Media Router
        const imageRoute = storyboardGenerationService.routeMediaTask({ task: 'image' });
        assert.strictEqual(imageRoute.selected.provider, 'fal');
        const videoRoute = storyboardGenerationService.routeMediaTask({ task: 'video' });
        assert.strictEqual(videoRoute.selected.provider, 'runway');
        const voiceRoute = storyboardGenerationService.routeMediaTask({ task: 'voice' });
        assert.strictEqual(voiceRoute.selected.provider, 'elevenlabs');
        console.log('✅ AI Media Router resolved providers successfully');

        // 6. Test Automated Final Video Generation Pipeline
        const pipelineResult = await storyboardGenerationService.generateFinalVideoPipeline(sb.id, testUserId, {
            skipBilling: true,
            generateVideos: false // mock test run without live video credit calls
        });
        assert.strictEqual(pipelineResult.status, 'COMPLETED');
        assert(pipelineResult.stepsCompleted.includes('Master Timeline Assembly'));
        assert(pipelineResult.timelineProject.projectId, 'Timeline project must be assembled');
        console.log(`✅ Automated Final Video Pipeline generated master timeline: ${pipelineResult.timelineProject.projectId}`);

        // 7. Test Bidirectional Timeline Sync
        const projectId = pipelineResult.timelineProject.projectId;
        // Edit timeline clip duration in DB directly to simulate user trimming clip on timeline
        const projRes = await pool.query('SELECT project_data FROM video_editor_projects WHERE id = $1', [projectId]);
        const projData = typeof projRes.rows[0].project_data === 'string' ? JSON.parse(projRes.rows[0].project_data) : projRes.rows[0].project_data;
        projData.tracks[0].clips[0].duration = 8.5; // Changed from original duration
        await pool.query('UPDATE video_editor_projects SET project_data = $1 WHERE id = $2', [JSON.stringify(projData), projectId]);

        // Sync FROM timeline back to storyboard
        const syncBack = await storyboardRepository.syncFromTimeline(sb.id, projectId, testUserId);
        assert(syncBack.syncedShotsCount >= 1, 'Shots should be updated from timeline');
        const shotAfterSync = await storyboardRepository.getShotById(shot1.id);
        assert.strictEqual(Number(shotAfterSync.duration), 8.5, 'Shot duration in storyboard must match timeline change');
        console.log('✅ Bidirectional Timeline Sync verified (Timeline -> Storyboard updated duration to 8.5s)');

        // Sync TO timeline
        const syncTo = await storyboardRepository.syncToTimeline(sb.id, projectId, testUserId);
        assert(syncTo.updatedClipsCount >= 1, 'Clips should be pushed to timeline');
        console.log('✅ Bidirectional Timeline Sync verified (Storyboard -> Timeline)');

        // 8. Test Versioning Visual Diff
        const v1 = await storyboardRepository.createVersion(sb.id, testUserId, 'Initial Version');
        await storyboardRepository.updateShot(shot1.id, { title: 'Modified Discovery Title', duration: 10.0 });
        const v2 = await storyboardRepository.createVersion(sb.id, testUserId, 'Version with Modified Shot');

        const diffResult = await storyboardRepository.compareVersions(sb.id, v1.id, v2.id);
        assert(diffResult.summary.modifiedCount >= 1, 'Should detect modified shot in diff');
        console.log(`✅ Visual Version Diff verified: ${diffResult.summary.modifiedCount} modified shot detected`);

        console.log('🎉 All Storyboard Advanced Pipeline tests passed successfully!');
    } catch (err) {
        console.error('❌ Advanced Pipeline test failed:', err);
        throw err;
    } finally {
        if (testStoryboardId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [testStoryboardId]).catch(() => {});
        }
        await pool.end();
    }
}

runTests().catch(() => process.exit(1));
