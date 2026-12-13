import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import storyboardStoryScriptService from '../features/storyboard/services/storyboardStoryScriptService.js';

console.log('🧪 Running Storyboard Phase 1 (Story & Script Studio) & v1 API Tests...');

async function runTests() {
    let testUserId = null;
    let testStoryboardId = null;

    try {
        // 1. Fetch test user
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping DB test: No users found');
            return;
        }
        testUserId = userRes.rows[0].id;

        // 2. Create Storyboard
        const sb = await storyboardRepository.createStoryboard({
            userId: testUserId,
            title: 'Shadow Protocol — Studio Test',
            prompt: 'A rogue agent discovers an off-grid intelligence network.',
            style: 'cinematic',
            aspectRatio: '16:9'
        });
        assert(sb && sb.id, 'Storyboard must be created');
        testStoryboardId = sb.id;
        console.log(`✅ Created test storyboard: ${testStoryboardId}`);

        // 3. Test Story Engine (Save & Get)
        const savedStory = await storyboardRepository.saveStory(testStoryboardId, {
            premise: 'A disgraced cryptographer uncovers an echo inside quantum networks.',
            logline: 'When an isolated cryptographer intercepts an impossible transmission, she must evade deep-cover operatives to broadcast the truth.',
            synopsis: 'Elena Vance lives in cold exile until a dormant satellite begins broadcasting her father\'s voice...',
            genre: 'Sci-Fi Thriller',
            tone: 'Atmospheric & Tense',
            targetAudience: 'Adult Prestige',
            themes: ['Surveillance', 'Family Secrets', 'Redemption'],
            charactersSuggested: [
                { name: 'Elena Vance', role: 'Protagonist', description: 'Early 30s, observant with sharp hazel eyes' }
            ],
            actStructure: {
                acts: [
                    { act: 1, title: 'Act I: The Signal', description: 'An anomaly breaks the static.' },
                    { act: 2, title: 'Act II: The Hunt', description: 'Operatives breach the listening post.' },
                    { act: 3, title: 'Act III: The Broadcast', description: 'Final transmission to the world.' }
                ]
            },
            outline: '1. INT. LISTENING POST - NIGHT\n2. EXT. MOUNTAIN ROAD - DAWN\n3. INT. SAFE HOUSE - DAY'
        }, testUserId);

        assert(savedStory && savedStory.storyboard_id === testStoryboardId, 'Story must belong to storyboard');
        assert.strictEqual(savedStory.genre, 'Sci-Fi Thriller');
        console.log('✅ Story Engine: Story saved successfully');

        const fetchedStory = await storyboardRepository.getStory(testStoryboardId);
        assert(fetchedStory, 'Story must be retrievable');
        assert.strictEqual(fetchedStory.logline, savedStory.logline);
        console.log('✅ Story Engine: Story fetched successfully');

        // 4. Test Script Studio Blocks (Save, Get, Add, Update, Delete, Reorder)
        const initialBlocks = [
            {
                block_type: 'scene_heading',
                content: 'INT. SUBTERRANEAN LISTENING POST - NIGHT',
                order_index: 0
            },
            {
                block_type: 'action',
                content: 'Green phosphorus CRT monitors hum. ELENA VANCE (32) sits hunched over a reel-to-reel deck.',
                order_index: 1
            },
            {
                block_type: 'character',
                content: 'ELENA',
                order_index: 2
            },
            {
                block_type: 'dialogue',
                content: 'That frequency hasn\'t been active since nineteen ninety-two.',
                order_index: 3
            },
            {
                block_type: 'transition',
                content: 'CUT TO:',
                order_index: 4
            },
            {
                block_type: 'scene_heading',
                content: 'EXT. SNOW-COVERED RADAR ARRAY - DAWN',
                order_index: 5
            },
            {
                block_type: 'action',
                content: 'A convoy of black SUVs cuts through deep snow with high-beam headlights blinding the camera.',
                order_index: 6
            }
        ];

        const savedBlocks = await storyboardRepository.saveScriptBlocks(testStoryboardId, initialBlocks, testUserId);
        assert.strictEqual(savedBlocks.length, 7, 'Must have saved 7 script blocks');
        console.log('✅ Script Studio: Saved 7 screenplay blocks');

        // Add a block
        const addedBlock = await storyboardRepository.addScriptBlock(testStoryboardId, {
            block_type: 'dialogue',
            content: 'They found the signal.',
            order_index: 7
        }, testUserId);
        assert(addedBlock && addedBlock.id, 'New block must have ID');
        console.log('✅ Script Studio: Added single block');

        // Update block
        const updatedBlock = await storyboardRepository.updateScriptBlock(addedBlock.id, {
            content: 'They know where we are.'
        });
        assert.strictEqual(updatedBlock.content, 'They know where we are.');
        console.log('✅ Script Studio: Updated block content');

        // Delete block
        const deletedBlock = await storyboardRepository.deleteScriptBlock(addedBlock.id);
        assert(deletedBlock && deletedBlock.id === addedBlock.id, 'Block deleted successfully');
        console.log('✅ Script Studio: Deleted block');

        // 5. Test parseScriptToScenes (Script → Scenes & Shots DB Pipeline)
        const parseResult = await storyboardStoryScriptService.parseScriptToScenes({
            storyboardId: testStoryboardId,
            blocks: initialBlocks,
            userId: testUserId
        });

        assert.strictEqual(parseResult.scenesCount, 2, 'Should create exactly 2 scenes from the two scene headings');
        assert(parseResult.scenes[0].shots.length >= 1, 'Scene 1 must contain generated shots');
        console.log(`✅ Script-to-Scenes Pipeline: Created ${parseResult.scenesCount} scenes and ${parseResult.scenes.reduce((acc, s) => acc + s.shots.length, 0)} shots`);

        // 6. Test /api/v1 Discovery Endpoint via HTTP
        const res = await fetch('http://localhost:8000/api/v1');
        const v1Data: any = await res.json();
        assert.strictEqual(v1Data.version, 'v1');
        assert(Array.isArray(v1Data.endpoints));
        console.log('✅ API v1 Discovery verified');

        // Clean up test data
        await pool.query('DELETE FROM storyboards WHERE id = $1', [testStoryboardId]);
        console.log('🧹 Cleaned up test storyboard');
        console.log('🎉 ALL STORY & SCRIPT STUDIO TESTS PASSED SUCCESSFULLY!');
        await pool.end();
    } catch (err) {
        console.error('❌ Test failed:', err);
        if (testStoryboardId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [testStoryboardId]).catch(() => {});
        }
        process.exit(1);
    }
}

runTests();
