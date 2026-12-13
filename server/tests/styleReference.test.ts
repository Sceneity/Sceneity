import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStyleReference, STYLE_REFERENCE_PROMPT_INSTRUCTION } from '../features/image/services/styleReference.js';

test('normalizes a new style reference payload', () => {
    assert.deepEqual(normalizeStyleReference({
        type: 'style',
        url: 'https://example.com/reference.png',
        source: 'preset',
        name: 'Soft watercolor',
    }), {
        type: 'style',
        source: 'preset',
        presetId: null,
        url: 'https://example.com/reference.png',
        thumbnail: 'https://example.com/reference.png',
        name: 'Soft watercolor',
        strength: 0.75,
    });
});

test('keeps legacy references payloads backward compatible', () => {
    const reference = normalizeStyleReference(null, [
        { type: 'base', image: 'https://example.com/base.png' },
        { type: 'style', image: 'https://example.com/style.png' },
    ]);

    assert.equal(reference?.url, 'https://example.com/style.png');
    assert.equal(reference?.type, 'style');
});

test('returns null when no usable reference image exists', () => {
    assert.equal(normalizeStyleReference({ type: 'style' }), null);
    assert.match(STYLE_REFERENCE_PROMPT_INSTRUCTION, /visual guidance/i);
});
