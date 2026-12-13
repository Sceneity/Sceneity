import test from 'node:test';
import assert from 'node:assert/strict';

import { isSuccessfulGeneration } from '../services/generationBillingService.js';

test('failed and empty generations are never billable', () => {
    assert.equal(isSuccessfulGeneration({ success: false, kind: 'image', output: 'https://cdn.test/image.png' }), false);
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'image', output: '' }), false);
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'video', output: null, status: 'processing' }), false);
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'text', output: 'All providers failed to answer.' }), false);
});

test('mock and fallback media are never billable', () => {
    assert.equal(isSuccessfulGeneration({
        success: true,
        kind: 'audio',
        output: '/uploads/audio/fallback.wav',
        status: 'completed',
        mock: true,
    }), false);
});

test('usable provider outputs are billable after completion', () => {
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'image', output: 'https://cdn.test/image.png' }), true);
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'audio', output: Buffer.from([1]) }), true);
    assert.equal(isSuccessfulGeneration({ success: true, kind: 'text', output: 'This answer explains an error and its fix.' }), true);
});
