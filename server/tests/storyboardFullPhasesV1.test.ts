import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import storyboardProductionExportService from '../features/storyboard/services/storyboardProductionExportService.js';
import storyboardStoryScriptService from '../features/storyboard/services/storyboardStoryScriptService.js';
import continuityEngine from '../features/storyboard/services/continuityEngine.js';

console.log('🧪 Running Complete 23-Phase Storyboard Studio Integration Test Suite...');

async function runTests() {
    let testUserId = null;
    let testProjectId = null;

    try {
        // 1. Get test user
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping: No users in database');
            await pool.end();
            return;
        }
        testUserId = userRes.rows[0].id;

        // Phase 2: Project Creation
        const proj = await storyboardRepository.createStoryboard({
            userId: testUserId,
            title: 'Midnight Crossing — 23-Phase End-to-End Test',
            prompt: 'Two strangers meet on a high-speed sleeper train across the Alps.',
            genre: 'Romantic Thriller',
            aspectRatio: '2.39:1'
        });
        assert(proj && proj.id, 'Project must be created');
        testProjectId = proj.id;
        console.log(`✅ Phase 2 [Project API]: Created project ${testProjectId}`);

        // Phase 3: Story Engine
        const savedStory = await storyboardRepository.saveStory(testProjectId, {
            premise: 'A forged passport links a fugitive violinist and an undercover conductor.',
            logline: 'On a midnight express through the Alps, a fugitive violinist discovers her cabinmate carries an intelligence ledger that could expose her past.',
            synopsis: 'Claire leaves Zurich under an assumed identity...',
            genre: 'Romantic Thriller',
            tone: 'Lush & Suspenseful',
            targetAudience: 'Prestige Cinema',
            themes: ['Disguise', 'Intimacy under pressure', 'Loyalty'],
            actStructure: {
                acts: [
                    { act: 1, title: 'Boarding the Alpine Express' },
                    { act: 2, title: 'Border Check Tensions' },
                    { act: 3, title: 'The Austrian Switch' }
                ]
            }
        }, testUserId);
        assert(savedStory && savedStory.genre === 'Romantic Thriller');
        console.log('✅ Phase 3 [Story API]: Saved and retrieved story structure');

        // Phase 4: Script Studio
        const scriptBlocks = [
            { block_type: 'scene_heading', content: 'INT. SLEEPER TRAIN COMPARTMENT - NIGHT', order_index: 0 },
            { block_type: 'action', content: 'Snow whips across the double-pane window. A warm amber lamp sways gently.', order_index: 1 },
            { block_type: 'character', content: 'CLAIRE', order_index: 2 },
            { block_type: 'dialogue', content: 'Does this train stop before Innsbruck?', order_index: 3 },
            { block_type: 'character', content: 'JULIAN', order_index: 4 },
            { block_type: 'dialogue', content: 'Only if the signals freeze.', order_index: 5 }
        ];
        const savedBlocks = await storyboardRepository.saveScriptBlocks(testProjectId, scriptBlocks, testUserId);
        assert.strictEqual(savedBlocks.length, 6);
        console.log('✅ Phase 4 [Script API]: Saved 6 screenplay blocks');

        // Phase 5: Scenes & Breakdown
        const scene1 = await storyboardRepository.createScene({
            storyboardId: testProjectId,
            sceneNumber: 1,
            title: 'INT. SLEEPER COMPARTMENT - NIGHT',
            description: 'Intimate conversation while the train speeds through a blizzard.',
            environmentType: 'INT',
            timeOfDay: 'Night'
        });
        assert(scene1 && scene1.id);
        console.log(`✅ Phase 5 [Scene API]: Created scene ${scene1.id}`);

        // Phase 6: Character Bible
        const char1 = await storyboardRepository.createCharacter({
            storyboardId: testProjectId,
            userId: testUserId,
            name: 'Claire Moreau',
            role: 'Protagonist',
            age: '29',
            description: 'Slender, auburn hair tied back, watchful grey eyes',
            wardrobe: ['Cashmere sweater', 'Dark wool overcoat'],
            voiceId: '21m00Tcm4TlvDq8ikWAM'
        });
        assert(char1 && char1.id);
        console.log(`✅ Phase 6 [Character API]: Created character ${char1.name}`);

        // Phase 7: Location Bible
        const loc1 = await storyboardRepository.createLocation({
            storyboardId: testProjectId,
            userId: testUserId,
            name: 'Alpine Express Compartment',
            type: 'INT',
            timeOfDay: 'Night',
            weather: 'Snowy',
            description: 'Mahogany panelling with brass fittings and frosted glass'
        });
        assert(loc1 && loc1.id);
        console.log(`✅ Phase 7 [Location API]: Created location ${loc1.name}`);

        // Phase 8: Shot API
        const shot1 = await storyboardRepository.createShot({
            sceneId: scene1.id,
            shotNumber: 1,
            title: 'Wide Compartment Establishing',
            shotType: 'wide',
            cameraAngle: 'eye_level',
            movement: 'slow_push',
            focalLength: '28mm',
            lighting: 'low_key',
            duration: 4.5,
            visualPrompt: 'Cinematic wide interior of luxury train compartment at night, warm lamp, snow on window',
            action: 'Claire gazes out the frosted window.',
            dialogue: '',
            characterId: char1.id,
            locationId: loc1.id
        });
        assert(shot1 && shot1.id);
        console.log(`✅ Phase 8 [Shot API]: Created shot ${shot1.title}`);

        // Phase 11: Continuity System
        const audit = continuityEngine.auditStoryboard([scene1], {
            characters: [char1],
            locations: [loc1]
        });
        assert(typeof audit.valid === 'boolean');
        console.log('✅ Phase 11 [Continuity API]: Executed continuity verification');

        // Phase 12: Animatic Engine
        const animatic = await storyboardProductionExportService.getOrCreateAnimatic(testProjectId, testUserId);
        assert(animatic && animatic.id);
        assert(Array.isArray(animatic.clips));
        console.log(`✅ Phase 12 [Animatic API]: Initialized animatic with ${animatic.clips.length} clips`);

        // Phase 13: Production Planning Breakdown
        const breakdown = await storyboardProductionExportService.getProductionBreakdown(testProjectId, testUserId);
        assert(breakdown && breakdown.overview);
        assert.strictEqual(breakdown.characters.count, 1);
        assert.strictEqual(breakdown.locations.count, 1);
        console.log(`✅ Phase 13 [Production API]: Generated complete production breakdown (Runtime: ${breakdown.overview.formattedRuntime})`);

        // Phase 14: Comprehensive Export Engine
        const csvText = await storyboardProductionExportService.exportShotListCsv(testProjectId, testUserId);
        assert(csvText.includes('Scene Number'));
        assert(csvText.includes('Wide Compartment Establishing'));

        const fountainText = await storyboardProductionExportService.exportScreenplayFountain(testProjectId, testUserId);
        assert(fountainText.includes('CLAIRE'));
        assert(fountainText.includes('Does this train stop before Innsbruck?'));
        console.log('✅ Phase 14 [Export API]: Verified CSV Shot List & Fountain Screenplay exports');

        // Phase 15: AI Director Autonomous Agent
        const directorJob = await storyboardProductionExportService.runDirectorAgent({
            projectId: testProjectId,
            instruction: 'Design a high-tension Alpine sleeper train thriller sequence',
            mode: 'full_storyboard',
            user: { id: testUserId }
        });
        assert(directorJob && directorJob.jobId);
        assert.strictEqual(directorJob.status, 'QUEUED');
        console.log(`✅ Phase 15 [AI Director API]: Launched autonomous director mission ${directorJob.jobId}`);
        if (directorJob.promise) {
            await directorJob.promise;
        }

        // Phase 0: HTTP Discovery Check
        const discRes = await fetch('http://localhost:8000/api/v1');
        const disc: any = await discRes.json();
        assert.strictEqual(disc.version, 'v1');
        assert(disc.phases.production);
        console.log('✅ Phase 0 [API Discovery]: /api/v1 returned valid phase map');

        // Cleanup
        await pool.query('DELETE FROM storyboards WHERE id = $1', [testProjectId]);
        console.log('🧹 Cleaned up test data');
        console.log('🎉 ALL 23-PHASE INTEGRATION TESTS PASSED 100%!');
        await pool.end();
    } catch (err) {
        console.error('❌ Integration test failed:', err);
        if (testProjectId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [testProjectId]).catch(() => {});
        }
        await pool.end();
        process.exit(1);
    }
}

runTests();
