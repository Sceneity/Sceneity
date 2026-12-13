import assert from 'assert';
import { checkDamageState } from '../features/storyboard/continuity/rules/damageStateRule.js';
import { checkPropContinuity } from '../features/storyboard/continuity/rules/propRule.js';
import { checkActionContinuity } from '../features/storyboard/continuity/rules/actionDiffRule.js';
import { checkScreenDirection } from '../features/storyboard/continuity/rules/screenDirectionRule.js';

console.log('Testing Phase 4: Continuity Engine Rules & Diagnostics...');

// 1. Damage State Regression Test
const shotDmgA = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 1,
    damage_state: 'heavy_damage'
};
const shotDmgBRegressed = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 2,
    damage_state: 'pristine'
};
const shotDmgBProgressed = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 2,
    damage_state: 'bloody'
};

const dmgIssue = checkDamageState(shotDmgA, shotDmgBRegressed, { char_hero: { name: 'Elena' } });
assert(dmgIssue !== null, 'Should detect damage state regression');
assert.strictEqual(dmgIssue.type, 'damage_state_regression');
assert.strictEqual(dmgIssue.auto_fix_payload.suggestedValue, 'heavy_damage');

const noDmgIssue = checkDamageState(shotDmgA, shotDmgBProgressed, { char_hero: { name: 'Elena' } });
assert.strictEqual(noDmgIssue, null, 'Worsening battle damage is valid progression, not a regression');
console.log('✓ Damage state continuity & regression detector verified.');

// 2. Prop Custody Disappearance Test
const shotPropA = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 1,
    prop_ids: ['prop_quantum_blade'],
    action: 'Hero charges forward clutching the quantum blade.'
};
const shotPropB = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 2,
    prop_ids: [],
    action: 'Hero pauses and looks up at the sky.'
};

const propIssue = checkPropContinuity(shotPropA, shotPropB, { prop_quantum_blade: { name: 'Quantum Blade' } });
assert(propIssue !== null, 'Should flag missing hero prop without dropping action');
assert.strictEqual(propIssue.type, 'prop_disappearance');
console.log('✓ Prop continuity & custody tracker verified.');

// 3. Action Continuity Pose Diff Test
const shotActionA = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 1,
    action: 'Hero is seated on the cold bench breathing heavily.'
};
const shotActionB = {
    scene_id: 'sc_1',
    character_id: 'char_hero',
    shot_number: 2,
    action: 'Hero is sprinting at maximum speed across the rooftop.'
};

const actionIssue = checkActionContinuity(shotActionA, shotActionB);
assert(actionIssue !== null, 'Should detect abrupt transition from seated to sprinting');
assert.strictEqual(actionIssue.type, 'action_mismatch');
console.log('✓ Action continuity and pose diff verified.');

// 4. 180-Degree Screen Direction Rule Test
const shotCamA = {
    scene_id: 'sc_1',
    shot_number: 1,
    movement: 'pan_left',
    camera_angle: 'eye_level'
};
const shotCamB = {
    scene_id: 'sc_1',
    shot_number: 2,
    movement: 'pan_right',
    camera_angle: 'eye_level'
};

const dirIssue = checkScreenDirection(shotCamA, shotCamB);
assert(dirIssue !== null, 'Should detect 180 degree camera pan direction clash');
assert.strictEqual(dirIssue.type, '180_degree');
console.log('✓ 180-degree camera vector & line rule verified.');

console.log('ALL PHASE 4 CONTINUITY ENGINE UNIT TESTS PASSED! 🛡️✨');
