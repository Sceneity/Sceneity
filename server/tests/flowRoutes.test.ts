import assert from 'assert';
import pool from '../config/db.js';
import flowRepository from '../features/flow/repositories/flowRepository.js';
import flowRunRepository from '../features/flow/repositories/flowRunRepository.js';
import { estimateFlowCost } from '../features/flow/services/flowExecutionService.js';

console.log('🧪 Running Flow Repository & API Integration Tests...');

async function runTests() {
    let testUserId = null;
    let testFlowId = null;

    try {
        // 1. Get or create a test user
        const userRes = await pool.query('SELECT id FROM users LIMIT 1');
        if (userRes.rows.length === 0) {
            console.log('Skipping DB integration test: No test users available.');
            return;
        }
        testUserId = userRes.rows[0].id;

        // 2. Test template listing
        const templates = await flowRepository.listTemplates();
        assert(templates.length >= 5, `Expected at least 5 seeded templates, found ${templates.length}`);
        console.log(`✅ Flow templates listed successfully (${templates.length} templates)`);

        // 3. Test Flow Creation
        const sampleNodes = [
            { id: 'n1', type: 'prompt_input', position: { x: 0, y: 0 }, config: { prompt: 'Epic cybernetic dragon' } },
            { id: 'n2', type: 'text_to_image', position: { x: 300, y: 0 }, config: { quality: 'standard' } }
        ];
        const sampleEdges = [
            { id: 'e1', source: 'n1', sourceHandle: 'prompt', target: 'n2', targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' }
        ];

        const createdFlow = await flowRepository.createFlow({
            userId: testUserId,
            name: 'Integration Test Flow',
            description: 'Automated test pipeline',
            category: 'general',
            nodes: sampleNodes,
            edges: sampleEdges,
            viewport: { x: 0, y: 0, zoom: 1 },
            variables: { dragonColor: 'gold' }
        });

        assert.strictEqual(createdFlow.name, 'Integration Test Flow');
        assert.strictEqual(createdFlow.current_version, 1);
        testFlowId = createdFlow.id;
        console.log('✅ Flow creation and initial version 1 recorded');

        // 4. Test Flow Update with Version increment
        const updatedFlow = await flowRepository.updateFlow(
            testFlowId,
            testUserId,
            {
                name: 'Integration Test Flow v2',
                nodes: [...sampleNodes, { id: 'n3', type: 'media_preview', position: { x: 600, y: 0 }, config: {} }]
            },
            true,
            'Added media preview output node'
        );

        assert.strictEqual(updatedFlow.current_version, 2);
        assert.strictEqual(updatedFlow.name, 'Integration Test Flow v2');
        console.log('✅ Flow update with snapshot version 2 recorded');

        // 5. Test Version Listing
        const versions = await flowRepository.getFlowVersions(testFlowId, testUserId);
        assert.strictEqual(versions.length, 2, 'Should have exactly 2 versions recorded');
        console.log('✅ Flow version history verified');

        // 6. Test Cost Estimation
        const estimatedCost = estimateFlowCost(updatedFlow.nodes);
        assert(estimatedCost >= 0, 'Estimated cost should be >= 0');
        console.log(`✅ Flow cost estimation verified (${estimatedCost} credits)`);

        // 7. Test Flow Run Record Creation
        const runRecord = await flowRunRepository.createRun({
            flowId: testFlowId,
            userId: testUserId,
            totalCredits: estimatedCost,
            variablesOverride: { testRun: true }
        });
        assert.strictEqual(runRecord.status, 'QUEUED');
        console.log('✅ Flow run record created with QUEUED status');

        // 8. Clean up
        await flowRepository.deleteFlow(testFlowId, testUserId);
        console.log('✅ Test flow cleaned up');

        console.log('🎉 All Flow Backend Integration Tests Passed Successfully!');
    } catch (err) {
        console.error('❌ Integration test failed:', err);
        if (testFlowId && testUserId) {
            await flowRepository.deleteFlow(testFlowId, testUserId).catch(() => {});
        }
        process.exit(1);
    } finally {
        await pool.end();
    }
}

runTests();
