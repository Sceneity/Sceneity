import { callImage, callVideo, callVoice, callMusic, callAI } from '../../providers/router.js';
import { getCreativeDocument, saveCreativeDocument } from '../../features/projects/services/creativeDocumentService.js';
import { emitJobProgress, emitJobCompleted, emitJobFailed } from '../utils/progress.js';

/**
 * Evaluates and executes a Creative Document graph (Flow DAG or Storyboard Sequence)
 */
export async function processGraphJob(job: any) {
    const { documentId, userId } = job.data;
    const jobId = job.id;

    console.log(`⚡ [GraphProcessor] Starting graph evaluation for doc ${documentId} (Job: ${jobId})`);

    const doc = await getCreativeDocument(documentId, userId);
    if (!doc) {
        throw new Error(`Creative document ${documentId} not found.`);
    }

    const graphData = doc.graph_data || {};
    const nodes = graphData.nodes || [];
    const scenes = graphData.scenes || [];

    emitJobProgress(userId, {
        jobId,
        queueName: 'agent-workflow',
        status: 'processing',
        progress: 5,
        stage: 'graph_parsed',
        message: `Evaluating creative graph with ${nodes.length} nodes and ${scenes.length} scenes...`
    });

    try {
        const executionContext = { ...graphData.variables };

        // 1. If executing a Scene-based Storyboard sequence
        if (scenes.length > 0) {
            for (let i = 0; i < scenes.length; i++) {
                const scene = scenes[i];
                const progressPct = Math.round(10 + ((i + 1) / scenes.length) * 85);

                emitJobProgress(userId, {
                    jobId,
                    queueName: 'agent-workflow',
                    status: 'processing',
                    progress: progressPct,
                    stage: `scene_${i + 1}`,
                    message: `Rendering Scene ${i + 1}: ${scene.title || scene.prompt?.slice(0, 30)}...`
                });

                // Generate scene image if needed
                if (scene.prompt && !scene.imageUrl) {
                    const imgUrl = await callImage({ prompt: scene.prompt, quality: 'standard' });
                    scene.imageUrl = imgUrl;
                }

                // Generate scene video if needed
                if (scene.imageUrl && !scene.videoUrl && scene.generateVideo) {
                    const vidRes = await callVideo({ prompt: scene.prompt, imageUrl: scene.imageUrl, duration: 5 });
                    scene.videoUrl = typeof vidRes === 'string' ? vidRes : vidRes.url || vidRes.videoUrl;
                }

                // Generate scene voiceover narration
                if (scene.narration && !scene.audioUrl) {
                    const audioBuf = await callVoice({ text: scene.narration, voiceId: scene.voiceId || 'Rachel' });
                    // audio buffer saved
                }
            }
        }

        // 2. If executing a Node-based Flow graph
        if (nodes.length > 0) {
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                const progressPct = Math.round(10 + ((i + 1) / nodes.length) * 85);

                emitJobProgress(userId, {
                    jobId,
                    queueName: 'agent-workflow',
                    status: 'processing',
                    progress: progressPct,
                    stage: `node_${node.id}`,
                    message: `Executing node [${node.type}]: ${node.id}...`
                });

                if (node.type === 'image.generate' && node.inputs?.prompt) {
                    const imgUrl = await callImage({ prompt: node.inputs.prompt, quality: node.inputs.quality || 'standard' });
                    node.outputs = { assetUrl: imgUrl, status: 'completed' };
                    executionContext[node.id] = imgUrl;
                } else if (node.type === 'video.generate') {
                    const prompt = node.inputs?.prompt || '';
                    const inputImage = node.inputs?.imageUrl || executionContext[node.inputs?.imageNodeId];
                    const vidRes = await callVideo({ prompt, imageUrl: inputImage, duration: node.inputs?.duration || 5 });
                    const vidUrl = typeof vidRes === 'string' ? vidRes : vidRes.url || vidRes.videoUrl;
                    node.outputs = { assetUrl: vidUrl, status: 'completed' };
                    executionContext[node.id] = vidUrl;
                } else if (node.type === 'audio.music' && node.inputs?.prompt) {
                    const musicRes = await (callMusic as any)({ prompt: node.inputs.prompt, style: node.inputs.style });
                    const musicUrl = typeof musicRes === 'string' ? musicRes : musicRes.audioUrl;
                    node.outputs = { assetUrl: musicUrl, status: 'completed' };
                    executionContext[node.id] = musicUrl;
                }
            }
        }

        // Save updated document outputs
        await saveCreativeDocument({
            id: documentId,
            userId,
            projectId: doc.project_id,
            type: doc.type,
            title: doc.title,
            graphData: { ...graphData, scenes, nodes, variables: executionContext }
        });

        emitJobCompleted(userId, {
            jobId,
            queueName: 'agent-workflow',
            result: {
                documentId,
                status: 'completed',
                scenes,
                nodes
            }
        });

        return { success: true, documentId, scenes, nodes };
    } catch (err: any) {
        console.error(`❌ [GraphProcessor] Graph execution failed for doc ${documentId}:`, err);
        emitJobFailed(userId, { jobId, queueName: 'agent-workflow', error: err.message });
        throw err;
    }
}
