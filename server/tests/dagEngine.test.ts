import assert from 'assert';
import { validateAndSortDAG, arePortsCompatible, interpolateVariables } from '../features/flow/services/dagEngine.js';

console.log('🧪 Running DAG Engine Unit Tests...');

// 1. Port compatibility tests
assert.strictEqual(arePortsCompatible('prompt', 'text'), true, 'prompt should be compatible with text');
assert.strictEqual(arePortsCompatible('image', 'image'), true, 'image should be compatible with image');
assert.strictEqual(arePortsCompatible('audio', 'image'), false, 'audio should NOT be compatible with image');
assert.strictEqual(arePortsCompatible('video', 'image'), false, 'video should NOT be compatible with image');
assert.strictEqual(arePortsCompatible('any', 'video'), true, 'any should be compatible with video');
console.log('✅ Port compatibility tests passed');

// 2. Valid linear and branching DAG
const nodes = [
    { id: 'node_prompt', type: 'prompt_input' },
    { id: 'node_char', type: 'character_input' },
    { id: 'node_image', type: 'text_to_image' },
    { id: 'node_video', type: 'image_to_video' }
];

const edges = [
    { id: 'e1', source: 'node_prompt', sourceHandle: 'prompt', target: 'node_image', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
    { id: 'e2', source: 'node_char', sourceHandle: 'character', target: 'node_image', targetHandle: 'character', sourceType: 'character', targetType: 'character' },
    { id: 'e3', source: 'node_image', sourceHandle: 'image', target: 'node_video', targetHandle: 'image', sourceType: 'image', targetType: 'image' }
];

const sortResult = validateAndSortDAG(nodes, edges);
assert.strictEqual(sortResult.valid, true, 'DAG should be valid');
assert.strictEqual(sortResult.executionWaves!.length, 3, 'DAG should have 3 execution waves');
assert.deepStrictEqual(sortResult.executionWaves![0]!.sort(), ['node_char', 'node_prompt'], 'Wave 0 should have input nodes');
assert.deepStrictEqual(sortResult.executionWaves![1], ['node_image'], 'Wave 1 should have image node');
assert.deepStrictEqual(sortResult.executionWaves![2], ['node_video'], 'Wave 2 should have video node');
console.log('✅ DAG topological sort & wave scheduling passed');

// 3. Circular dependency detection
const cyclicEdges = [
    { id: 'e1', source: 'node_prompt', target: 'node_image' },
    { id: 'e2', source: 'node_image', target: 'node_video' },
    { id: 'e3', source: 'node_video', target: 'node_prompt' } // Cycle!
];

const cycleResult = validateAndSortDAG(nodes, cyclicEdges);
assert.strictEqual(cycleResult.valid, false, 'Cyclic graph must be invalid');
assert(cycleResult.error!.includes('Circular dependency cycle detected'), 'Error must report cycle');
console.log('✅ Cycle detection tests passed');

// 4. Port type mismatch rejection
const invalidEdges = [
    { id: 'e1', source: 'node_prompt', sourceHandle: 'prompt', target: 'node_image', targetHandle: 'image', sourceType: 'audio', targetType: 'image' }
];
const typeMismatchResult = validateAndSortDAG(nodes, invalidEdges);
assert.strictEqual(typeMismatchResult.valid, false, 'Type mismatch must be invalid');
assert(typeMismatchResult.error!.includes('Type mismatch'), 'Error must report type mismatch');
console.log('✅ Type mismatch rejection tests passed');

// 5. Variable template interpolation
const template = 'A close-up shot of {character.name} in {location.name} with {style} lighting.';
const context = {
    character: { name: 'Elena Vance' },
    location: { name: 'Neo-Tokyo Rooftop' },
    style: 'cyberpunk neon'
};
const resolved = interpolateVariables(template, context);
assert.strictEqual(resolved, 'A close-up shot of Elena Vance in Neo-Tokyo Rooftop with cyberpunk neon lighting.');
console.log('✅ Variable interpolation tests passed');

console.log('🎉 All DAG Engine Unit Tests Passed Successfully!');
