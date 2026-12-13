import assert from 'assert';
import pool from '../config/db.js';
import storyboardRepository from '../features/storyboard/repositories/storyboardRepository.js';
import { parseShotSheetText } from '../features/storyboard/services/storyboardShotSheetParser.js';

async function runTest() {
    console.log('🧪 Running Shot Sheet Import & Parser Integration Tests...');

    // 1. Test Parser with exact user input
    const input = `SCENE 1: [INT. REHEARSAL STUDIO – LATE AFTERNOON](https://app.storyboarder.ai/projects/4e545415-7c9d-4645-bfce-75630040d70a/storyboard/#) GOLDEN HOUR LIGHT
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

    const parsed = parseShotSheetText(input);
    assert.strictEqual(parsed.scenes.length, 1, 'Must parse exactly 1 scene');
    assert.strictEqual(parsed.characters.length, 1, 'Must extract Maya character');
    assert.strictEqual(parsed.characters[0].name, 'Maya', 'Character name must be Maya');
    assert.strictEqual(parsed.locations.length, 1, 'Must extract rehearsal studio location');
    
    const shot = parsed.scenes[0].shots[0];
    assert.strictEqual(shot.shot_number, 1, 'Shot number must be 1');
    assert.strictEqual(shot.shot_type, 'wide', 'Shot type must be wide');
    assert.strictEqual(shot.camera_angle, 'eye_level', 'Angle must be eye_level');
    assert.strictEqual(shot.movement, 'slow_push_in', 'Movement must be slow_push_in');
    assert.strictEqual(shot.focal_length, '24mm', 'Focal length must be 24mm');
    assert.strictEqual(shot.duration, 5.0, 'Duration/ERT must be 5.0');
    assert.strictEqual(shot.metadata.equipment, 'Steady cam', 'Equipment must be Steady cam');
    assert.strictEqual(shot.metadata.aspectRatio, '16:9', 'Aspect ratio must be 16:9');
    console.log('✅ parseShotSheetText parsed exact Storyboarder.ai shot sheet format with 100% precision');

    // 2. Test Repository Shot creation with metadata
    const userRes = await pool.query('SELECT id FROM users LIMIT 1');
    const userId = userRes.rows[0]?.id || '00000000-0000-0000-0000-000000000001';

    const sb = await storyboardRepository.createStoryboard({
        userId,
        title: 'Test Shot Sheet Import Project',
        prompt: 'Rehearsal studio dance project',
        style: 'cinematic',
        aspectRatio: '16:9'
    });
    assert.ok(sb.id, 'Storyboard created');

    const char = await storyboardRepository.createCharacter({
        storyboardId: sb.id,
        userId,
        name: 'Maya',
        role: 'Protagonist'
    });
    assert.ok(char.id, 'Character Maya created');

    const loc = await storyboardRepository.createLocation({
        storyboardId: sb.id,
        userId,
        name: 'INT. REHEARSAL STUDIO',
        type: 'INT'
    });
    assert.ok(loc.id, 'Location INT. REHEARSAL STUDIO created');

    const scene = await storyboardRepository.createScene({
        storyboardId: sb.id,
        sceneNumber: 1,
        description: 'SCENE 1: INT. REHEARSAL STUDIO – LATE AFTERNOON GOLDEN HOUR LIGHT',
        musicMood: 'Warm acoustic piano',
        duration: 5.0
    });
    assert.ok(scene.id, 'Scene 1 created');

    const createdShot = await storyboardRepository.createShot({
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
        visualPrompt: shot.visual_prompt,
        characterId: char.id,
        locationId: loc.id,
        metadata: {
            equipment: 'Steadicam',
            ert: 5,
            aspectRatio: '16:9',
            notes: 'Golden hour light'
        }
    });
    assert.ok(createdShot.id, 'Shot 1 created');
    assert.strictEqual(Number(createdShot.duration), 5.0, 'Shot duration is 5.0');
    assert.strictEqual(createdShot.shot_type, 'wide', 'Shot type is wide');
    assert.strictEqual(createdShot.camera_angle, 'eye_level', 'Angle is eye_level');
    assert.strictEqual(createdShot.focal_length, '24mm', 'Focal length is 24mm');
    assert.strictEqual(createdShot.metadata?.equipment, 'Steadicam', 'Equipment is Steadicam');

    // Clean up test storyboard
    await (storyboardRepository as any).deleteStoryboard(sb.id, userId);
    console.log('✅ Storyboard DB lifecycle and shot metadata verified');

    console.log('🎉 All Shot Sheet Import & Parser tests passed successfully!');
    process.exit(0);
}

runTest().catch(e => {
    console.error('❌ Test failed:', e);
    process.exit(1);
});
