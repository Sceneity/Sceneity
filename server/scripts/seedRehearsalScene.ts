import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import { parseShotSheetText } from '../features/storyboard/services/storyboardShotSheetParser.js';

const sampleSheet = `SCENE 1: [INT. REHEARSAL STUDIO – LATE AFTERNOON](https://app.storyboarder.ai/projects/4e545415-7c9d-4645-bfce-75630040d70a/storyboard/#) GOLDEN HOUR LIGHT
Scene
Shot
Description
Dialogue
ERT
Size
Perspective
Movement
Equipment
Focal Length
Aspect Ratio
Notes
1
1
Wide view of the rehearsal studio shows [Maya](https://app.storyboarder.ai/projects/4e545415-7c9d-4645-bfce-75630040d70a/storyboard/#) running through precise choreography in front of the mirror.
5
Wide
Eye-level
Slow push-in
Steady cam
24mm
16:9`;

async function seed() {
    try {
        console.log('🎬 Seeding Rehearsal Studio Scene 1 into active storyboards...');
        const sbsRes = await pool.query('SELECT id, user_id, title FROM storyboards ORDER BY created_at DESC');
        if (sbsRes.rows.length === 0) {
            console.log('No storyboards found in DB.');
            process.exit(0);
        }

        const parsed = parseShotSheetText(sampleSheet);

        for (const sb of sbsRes.rows) {
            console.log(`Processing storyboard ${sb.id} (${sb.title})...`);
            
            // Check if scene already exists
            const scenesRes = await pool.query('SELECT id, description FROM scenes WHERE storyboard_id = $1', [sb.id]);
            const hasRehearsalScene = scenesRes.rows.some(s => s.description?.toLowerCase().includes('rehearsal'));
            if (hasRehearsalScene) {
                console.log(`- Storyboard ${sb.id} already has Rehearsal Studio scene. Skipping.`);
                continue;
            }

            // 1. Ensure Character Maya
            let charId = null;
            const existingChars = await pool.query('SELECT id FROM storyboard_characters WHERE storyboard_id = $1 AND name = $2', [sb.id, 'Maya']);
            if (existingChars.rows.length > 0) {
                charId = existingChars.rows[0].id;
            } else {
                const char = await storyboardRepository.createCharacter({
                    storyboardId: sb.id,
                    userId: sb.user_id,
                    name: 'Maya',
                    role: 'Protagonist',
                    description: 'Graceful dancer with athletic poise, expressive eyes, and focused demeanor',
                    personality: 'Dedicated and focused dancer',
                    voiceTimbre: 'calm & focused'
                });
                charId = char.id;
            }

            // 2. Ensure Location INT. REHEARSAL STUDIO
            let locId = null;
            const existingLocs = await pool.query('SELECT id FROM storyboard_locations WHERE storyboard_id = $1 AND name ILIKE $2', [sb.id, '%REHEARSAL%']);
            if (existingLocs.rows.length > 0) {
                locId = existingLocs.rows[0].id;
            } else {
                const loc = await storyboardRepository.createLocation({
                    storyboardId: sb.id,
                    userId: sb.user_id,
                    name: 'INT. REHEARSAL STUDIO',
                    type: 'INT',
                    timeOfDay: 'LATE AFTERNOON',
                    weather: 'CLEAR',
                    description: 'Golden hour amber light streaming through expansive floor-to-ceiling windows with long warm shadows and mirror reflections',
                    environmentDetails: {
                        lighting: 'Golden Hour Light streaming through expansive studio windows',
                        details: 'Spacious dance studio with polished hardwood floors, wall-to-wall rehearsal mirrors, and ballet barres'
                    }
                });
                locId = loc.id;
            }

            // 3. Create Scene 1
            const sceneNumber = scenesRes.rows.length + 1;
            const scene = await storyboardRepository.createScene({
                storyboardId: sb.id,
                sceneNumber,
                description: 'SCENE 1: INT. REHEARSAL STUDIO – LATE AFTERNOON (Golden Hour Light)',
                musicMood: 'Warm reflective acoustic piano & strings',
                duration: 5.0
            });

            // 4. Create Shot 1.1
            await storyboardRepository.createShot({
                sceneId: scene.id,
                shotNumber: 1,
                title: 'Shot 1.1: Wide Choreography',
                shotType: 'wide',
                framing: 'wide',
                cameraAngle: 'eye_level',
                movement: 'slow_push_in',
                focalLength: '24mm',
                lighting: 'golden_hour',
                duration: 5.0,
                visualPrompt: 'Wide view of the rehearsal studio shows Maya running through precise choreography in front of the mirror. 24mm wide-angle lens, eye-level perspective, slow push-in on Steadicam. Golden hour amber light streaming through large windows reflecting across dance floor mirrors, cinematic depth of field.',
                voiceoverText: '',
                dialogue: '',
                action: 'Maya runs through precise choreography in front of the rehearsal mirror',
                characterId: charId,
                locationId: locId,
                metadata: {
                    equipment: 'Steadicam',
                    ert: 5,
                    aspectRatio: '16:9',
                    notes: 'Golden hour light pouring through expansive windows'
                }
            });

            console.log(`✅ Successfully seeded Scene 1 & Shot 1.1 into storyboard ${sb.id}!`);
        }

        console.log('🎉 Seeding completed successfully.');
        process.exit(0);
    } catch (e) {
        console.error('Seeding error:', e);
        process.exit(1);
    }
}

seed();
