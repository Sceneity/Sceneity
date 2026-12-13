import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import storyboardGenerationService from '../features/storyboard/services/storyboardGenerationService.js';
import {
    screenplayBreakdownSchema,
    generateShotImageSchema,
    generateShotVideoSchema,
    generateShotVoiceSchema,
    generateShotSfxSchema,
    generateSceneMusicSchema,
    generateProjectAllSchema
} from '../features/storyboard/validations/storyboardValidation.js';

console.log('🧪 Running Storyboard Multi-Provider Generation Pipeline Integration Tests...');

async function runPipelineTests() {
    let testUserId = null;
    let testStoryboardId = null;
    let testJobId = null;

    try {
        // 1. Fetch test user
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping pipeline test: No users found');
            return;
        }
        testUserId = userRes.rows[0].id;

        // 2. Validate Zod Schemas
        console.log('Testing Zod generation validation schemas...');
        const imagePayload = generateShotImageSchema.parse({
            prompt: 'Cinematic wide angle shot of rainy Neo-Tokyo',
            quality: 'standard',
            aspectRatio: '16:9'
        });
        assert.strictEqual(imagePayload.quality, 'standard');

        const videoPayload = generateShotVideoSchema.parse({
            prompt: 'Camera pushes in past neon signs',
            duration: 5.0,
            aspectRatio: '16:9'
        });
        assert.strictEqual(videoPayload.duration, 5.0);

        const voicePayload = generateShotVoiceSchema.parse({
            text: 'Wake up, we have a city to burn.',
            voiceId: '21m00Tcm4TlvDq8ikWAM',
            emotion: 'intense'
        });
        assert.strictEqual(voicePayload.voiceId, '21m00Tcm4TlvDq8ikWAM');

        const sfxPayload = generateShotSfxSchema.parse({
            prompt: 'Futuristic hovercar engine whoosh',
            durationSeconds: 4
        });
        assert.strictEqual(sfxPayload.durationSeconds, 4);

        const musicPayload = generateSceneMusicSchema.parse({
            prompt: 'Atmospheric cyberpunk synthwave',
            mood: 'dark',
            durationSeconds: 30
        });
        assert.strictEqual(musicPayload.mood, 'dark');

        const projectAllPayload = generateProjectAllSchema.parse({
            modality: 'image',
            quality: 'standard'
        });
        assert.strictEqual(projectAllPayload.modality, 'image');
        console.log('✅ All Zod Generation schemas validated cleanly');

        // 3. Validate Screenplay Breakdown Schema
        console.log('Testing Screenplay Breakdown Zod Schema...');
        const sampleBreakdown = {
            project: {
                title: 'Neon Requiem',
                logline: 'A detective uncovers a conspiracy in cybernetic slums.',
                genre: 'Cyberpunk Noir',
                visual_style: 'Blade Runner aesthetic, anamorphic lens',
                aspect_ratio: '16:9'
            },
            characters: [
                {
                    name: 'Kaelen Vance',
                    role: 'Protagonist',
                    appearance: 'Piercing silver eyes, dark cybernetic hair, scarred brow',
                    wardrobe: 'Matte black trenchcoat with high collar',
                    voice_id: 'ErXwobaYiN019PkySvjV', // Antoni
                    voice_timbre: 'gruff'
                },
                {
                    name: 'Aria Chen',
                    role: 'Antagonist',
                    appearance: 'Sharp cheekbones, chrome prosthetic arm',
                    wardrobe: 'White tailored corporate blazer',
                    voice_id: 'AZnzlk1XvdvUeBnXmlld', // Domi
                    voice_timbre: 'intense'
                }
            ],
            locations: [
                {
                    name: 'Sector 4 Neon Alley',
                    setting_type: 'EXT',
                    time_of_day: 'NIGHT',
                    weather: 'RAIN',
                    lighting_description: 'Cyan and magenta neon reflection in wet asphalt',
                    environment_details: 'Towering holographic billboards, dense steam vents'
                }
            ],
            props: [
                {
                    name: 'Encrypted Cortex Chip',
                    category: 'Key Item',
                    description: 'Hexagonal golden datapad glowing faintly blue',
                    character_owner: 'Kaelen Vance'
                }
            ],
            scenes: [
                {
                    scene_number: 1,
                    heading: 'EXT. SECTOR 4 NEON ALLEY - NIGHT',
                    description: 'Rain pours over a crowded marketplace as Kaelen tracks his target.',
                    music_mood: 'Dark brooding synthwave',
                    shots: [
                        {
                            shot_number: 1,
                            title: 'Establishing Alley Shot',
                            shot_type: 'wide',
                            camera_angle: 'low_angle',
                            camera_movement: 'dolly_in',
                            lens: '24mm',
                            lighting: 'low_key neon',
                            duration: 4.0,
                            visual_prompt: 'Cinematic wide low-angle shot of Kaelen in rain-soaked Neo-Tokyo alleyway',
                            voiceover_text: 'The city was bleeding neon again.',
                            dialogue: 'Watch your back.',
                            action: 'Kaelen steps past steam vent'
                        }
                    ]
                }
            ]
        };

        const parsedBreakdown = screenplayBreakdownSchema.parse(sampleBreakdown);
        assert.strictEqual(parsedBreakdown.project.title, 'Neon Requiem');
        assert.strictEqual(parsedBreakdown.characters.length, 2);
        assert.strictEqual(parsedBreakdown.characters[0]!.voice_id, 'ErXwobaYiN019PkySvjV');
        assert.strictEqual(parsedBreakdown.characters[0]!.voice_timbre, 'gruff');
        assert.strictEqual(parsedBreakdown.locations.length, 1);
        assert.strictEqual(parsedBreakdown.scenes.length, 1);
        console.log('✅ Screenplay Breakdown Zod Schema parsed & verified successfully');

        // 4. Test Character Voice Resolution via DB
        console.log('Testing Character Voice Bible persistence & resolution...');
        const createdSb = await storyboardRepository.createStoryboard({
            userId: testUserId,
            title: 'Voice Continuity Test Project',
            style: 'cinematic',
            aspectRatio: '16:9'
        });
        testStoryboardId = createdSb.id;

        const character = await storyboardRepository.createCharacter({
            storyboardId: testStoryboardId,
            userId: testUserId,
            name: 'Kaelen Vance',
            role: 'Protagonist',
            voiceId: 'ErXwobaYiN019PkySvjV',
            voiceTimbre: 'gruff',
            appearance: 'Tall, scarred, cybernetic eye',
            wardrobe: [{ name: 'Default', description: 'Matte black trenchcoat' }]
        });
        assert(character.id, 'Character must have an ID');
        assert.strictEqual(character.voice_id, 'ErXwobaYiN019PkySvjV');
        assert.strictEqual(character.voice_timbre, 'gruff');

        const resolvedVoice = await storyboardGenerationService.resolveCharacterVoice(character.id);
        assert.strictEqual(resolvedVoice.voiceId, 'ErXwobaYiN019PkySvjV', 'Resolved voice ID must match Character Bible');
        assert.strictEqual(resolvedVoice.voiceTimbre, 'gruff', 'Resolved voice timbre must match Character Bible');
        console.log(`✅ Character Voice resolved from Bible: ${resolvedVoice.characterName} -> Voice ID: ${resolvedVoice.voiceId} (${resolvedVoice.voiceTimbre})`);

        // 5. Test Scene and Shot Prompt Context Resolution
        const scene = await storyboardRepository.createScene({
            storyboardId: testStoryboardId,
            sceneNumber: 1,
            duration: 5.0,
            description: 'Neon alley confrontation',
            musicMood: 'Dark synthwave'
        });

        const location = await storyboardRepository.createLocation({
            storyboardId: testStoryboardId,
            userId: testUserId,
            name: 'Sector 4 Neon Alley',
            type: 'EXT',
            lighting: 'High contrast cyan and magenta neon'
        });

        const outfit = await storyboardRepository.createCharacterOutfit({
            characterId: character.id,
            name: 'Tactical Stealth Gear',
            style: 'Cyberpunk Combat'
        });

        const shot = await storyboardRepository.createShot({
            sceneId: scene.id,
            shotNumber: 1,
            title: 'Kaelen stands in rain',
            cameraAngle: 'low_angle',
            movement: 'dolly_in',
            duration: 3.5,
            visualPrompt: 'Kaelen emerges from shadows',
            characterId: character.id,
            outfitId: outfit.id,
            locationId: location.id,
            voiceoverText: 'The rain hides everything.'
        });

        const enhancedPrompt = await storyboardGenerationService.resolveShotPromptContext(shot);
        assert(enhancedPrompt.includes('Kaelen Vance'), 'Composed prompt should mention character name');
        assert(enhancedPrompt.includes('Tactical Stealth Gear'), 'Composed prompt should mention active outfit');
        assert(enhancedPrompt.includes('Sector 4 Neon Alley'), 'Composed prompt should mention location');
        console.log(`✅ Resolved Shot Prompt Context: "${enhancedPrompt.slice(0, 100)}..."`);

        // 6. Test SHA-256 Idempotency Key Generation
        const key1 = storyboardGenerationService.generateIdempotencyKey({
            shotId: shot.id,
            type: 'image',
            prompt: enhancedPrompt,
            model: 'flux-schnell'
        });
        const key2 = storyboardGenerationService.generateIdempotencyKey({
            shotId: shot.id,
            type: 'image',
            prompt: enhancedPrompt,
            model: 'flux-schnell'
        });
        const differentKey = storyboardGenerationService.generateIdempotencyKey({
            shotId: shot.id,
            type: 'image',
            prompt: 'Different prompt',
            model: 'flux-schnell'
        });
        assert.strictEqual(key1, key2, 'Identical request payloads must yield identical idempotency keys');
        assert.notStrictEqual(key1, differentKey, 'Different payloads must yield different idempotency keys');
        assert.strictEqual(key1.length, 32, 'Key length should be 32 hex characters');
        console.log(`✅ Deterministic SHA-256 Idempotency Key verified: ${key1}`);

        // 7. Test Generation Job Creation and Caching
        console.log('Testing generation_jobs creation, idempotency, and job lifecycle...');
        const jobResult1 = await storyboardGenerationService.createOrGetJob({
            storyboardId: testStoryboardId,
            sceneId: scene.id,
            shotId: shot.id,
            type: 'image',
            provider: 'fal',
            model: 'flux-schnell',
            requestPayload: { prompt: enhancedPrompt },
            creditsNeeded: 15,
            user: { id: testUserId, role: 'admin' }
        });
        assert(!jobResult1.cached, 'First job run should not be cached');
        assert(jobResult1.job.id, 'Job must have a generated ID');
        assert.strictEqual(jobResult1.job.status, 'QUEUED');
        testJobId = jobResult1.job.id;

        // Simulate Job Completion
        await pool.query(
            `UPDATE generation_jobs 
             SET status = 'COMPLETED', result = $1, response_metadata = $2, credits_used = 15, completed_at = NOW()
             WHERE id = $3`,
            [
                JSON.stringify({ url: 'https://example.com/generated_frame.jpg' }),
                JSON.stringify({ provider: 'fal', model: 'flux-schnell' }),
                testJobId
            ]
        );

        // Run identical request again - MUST hit the idempotency cache!
        const jobResult2 = await storyboardGenerationService.createOrGetJob({
            storyboardId: testStoryboardId,
            sceneId: scene.id,
            shotId: shot.id,
            type: 'image',
            provider: 'fal',
            model: 'flux-schnell',
            requestPayload: { prompt: enhancedPrompt },
            creditsNeeded: 15,
            user: { id: testUserId, role: 'admin' }
        });
        assert(jobResult2.cached, 'Second identical job run MUST return cached: true');
        assert.strictEqual(jobResult2.creditsUsed, 0, 'Cached job must charge 0 credits');
        assert.strictEqual(jobResult2.resultUrl, 'https://example.com/generated_frame.jpg');
        console.log('✅ Idempotency & Zero-Redundant Credit Deductions verified: Cached completed job returned immediately');

        // 8. Test Job Status Retrieval
        const fetchedJob = await storyboardGenerationService.getJobStatus(testJobId, testUserId);
        assert(fetchedJob, 'Job should be found');
        assert.strictEqual(fetchedJob.status, 'COMPLETED');
        console.log(`✅ getJobStatus verified: ${fetchedJob.id} status=${fetchedJob.status}`);

        // 9. Test Job Cancellation
        const cancelableJob = await storyboardGenerationService.createOrGetJob({
            storyboardId: testStoryboardId,
            sceneId: scene.id,
            shotId: shot.id,
            type: 'video',
            provider: 'runway',
            model: 'gen4.5',
            requestPayload: { prompt: 'Camera pan', duration: 5 },
            creditsNeeded: 25,
            user: { id: testUserId, role: 'admin' }
        });
        assert(cancelableJob.job?.id, 'Should create a new queued video job');
        const cancelled = await storyboardGenerationService.cancelJob(cancelableJob.job.id, testUserId);
        assert(cancelled, 'cancelJob should return the updated job');
        assert.strictEqual(cancelled.status, 'CANCELLED');
        console.log(`✅ cancelJob verified: ${cancelableJob.job.id} status=${cancelled.status}`);

        console.log('🎉 All Multi-Provider AI Generation Pipeline tests passed successfully!');
    } catch (err) {
        console.error('❌ Generation pipeline test failed:', err);
        throw err;
    } finally {
        if (testStoryboardId) {
            await pool.query('DELETE FROM storyboards WHERE id = $1', [testStoryboardId]).catch(() => {});
        }
        if (testJobId) {
            await pool.query('DELETE FROM generation_jobs WHERE id = $1', [testJobId]).catch(() => {});
        }
        await pool.end();
    }
}

runPipelineTests().catch(() => process.exit(1));
