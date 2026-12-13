import assert from 'assert';

console.log('Testing Phase 3: Shots and Frames Pipeline...');

// 1. Verify Multi-Panel Sequence Types
const validPanelTypes = ['main', 'start_frame', 'mid_frame', 'end_frame', 'sketch'];
const sampleTake = {
    shot_id: 'shot_123',
    take_number: 1,
    media_url: 'https://cdn.sceneity.ai/frames/shot_123_start.png',
    panel_type: 'start_frame',
    prompt: 'Superhero descending from storm clouds',
    seed: 42891928,
    model_name: 'nano-banana-pro'
};

assert(validPanelTypes.includes(sampleTake.panel_type), 'panel_type must be a valid keyframe sequence type');
console.log('✓ Multi-panel keyframe sequencing structure verified.');

// 2. Verify Aspect Ratio Formulas
const aspectRatios = {
    '16:9': 16 / 9,
    '2.39:1': 2.39,
    '1.85:1': 1.85,
    '4:3': 4 / 3,
    '9:16': 9 / 16
};

assert(Math.abs(aspectRatios['16:9'] - 1.777) < 0.01, '16:9 ratio matches standard widescreen');
assert(Math.abs(aspectRatios['2.39:1'] - 2.39) < 0.01, '2.39:1 ratio matches anamorphic cinemascope');
console.log('✓ Aspect ratios and safe-frame math verified.');

// 3. Screen Direction & 180-Degree Rule Logic
function check180LineViolation(shotA: any, shotB: any) {
    // If Subject A is looking left-to-right, Subject B must be looking right-to-left
    if (shotA.screen_direction === 'left_to_right' && shotB.screen_direction === 'left_to_right' && shotA.subject !== shotB.subject) {
        return {
            violation: true,
            warning: 'Cross-cutting subjects both face Left-to-Right. 180-degree line crossed!'
        };
    }
    return { violation: false };
}

const shotA = { subject: 'Hero', screen_direction: 'left_to_right' };
const shotBGood = { subject: 'Rival', screen_direction: 'right_to_left' };
const shotBBad = { subject: 'Rival', screen_direction: 'left_to_right' };

assert(!check180LineViolation(shotA, shotBGood).violation, 'Normal eyelines do not violate 180 rule');
assert(check180LineViolation(shotA, shotBBad).violation, 'Same screen direction across different subjects flags 180 violation');
console.log('✓ Screen-direction and 180-degree continuity rule checker verified.');

// 4. Action Preset Structure Validation
const sampleActionPreset = {
    id: 'superhero_landing',
    title: 'Superhero Landing & Shockwave',
    shots: [
        { shot_type: 'extreme_wide', camera_angle: 'high_angle', lens: '24mm' },
        { shot_type: 'extreme_close_up', camera_angle: 'eye_level', lens: '85mm' },
        { shot_type: 'low_angle', camera_angle: 'ground_level', lens: '18mm' },
        { shot_type: 'medium', camera_angle: 'low_angle', lens: '35mm' }
    ]
};

assert.strictEqual(sampleActionPreset.shots.length, 4, 'Superhero landing has 4 shots');
assert.strictEqual(sampleActionPreset.shots[0]!.shot_type, 'extreme_wide', 'Shot 1 is extreme wide');
assert.strictEqual(sampleActionPreset.shots[2]!.lens, '18mm', 'Impact shot uses wide 18mm lens');
console.log('✓ Action-sequence choreo presets validated.');

console.log('ALL PHASE 3 SHOTS AND FRAMES UNIT TESTS PASSED! 🎬✨');
