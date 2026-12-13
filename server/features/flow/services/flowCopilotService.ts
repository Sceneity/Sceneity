import { callAI } from '../../../providers/router.js';

export class FlowCopilotService {
    /**
     * Generates or mutates an AI workflow DAG using AI reasoning or smart template synthesis.
     */
    async generateFlow({ prompt, currentNodes = [], currentEdges = [], user = {} }: any) {
        if (!prompt || typeof prompt !== 'string') {
            throw new Error('Prompt is required for Copilot workflow generation');
        }

        const trimmedPrompt = prompt.trim();
        const now = Date.now();

        // 1. Try LLM generation via callAI if available
        try {
            const llmResult = await this.generateViaLLM(trimmedPrompt, currentNodes, currentEdges, user);
            if (llmResult && llmResult.nodes && llmResult.nodes.length > 0) {
                return llmResult;
            }
        } catch (err: any) {
            console.warn('[FlowCopilot] LLM generation fallback, switching to heuristic synthesizer:', err.message);
        }

        // 2. Resilient Rule-Based Synthesizer (Instant, Zero Latency, 100% Reliable)
        return this.synthesizeHeuristicFlow(trimmedPrompt, currentNodes, currentEdges, now);
    }

    /**
     * Calls LLM with structured JSON schema
     */
    async generateViaLLM(prompt: any, currentNodes: any, currentEdges: any, user: any) {
        const isIncremental = currentNodes.length > 0 && 
            (prompt.toLowerCase().startsWith('add') || prompt.toLowerCase().startsWith('append') || prompt.toLowerCase().includes('after'));

        const systemPrompt = `
You are Sceneity Flow Architect, an expert in visual AI pipelines.
Convert the user request into a visual node graph for video production, image generation, and audio synthesis.

Node types available:
- text.input: config { text }
- image.input: config { url }
- image.generate: config { prompt, model, aspectRatio, quality }
- video.generate: config { prompt, model, duration, cameraMotion }
- audio.generate: config { voice, text }
- music.generate: config { genre, prompt, duration }
- processing.image_upscale: config { scale: 2 }
- processing.background_remove: config {}
- processing.video_trim: config { startTime: 0, endTime: 5 }
- output.send_to_project: config { label }
- output.save_asset: config { title }

Respond ONLY with valid JSON:
{
  "name": "Pipeline Title",
  "changesSummary": "What was built/modified",
  "isIncremental": ${isIncremental},
  "nodes": [
    { "id": "node_1", "type": "image.generate", "position": { "x": 100, "y": 100 }, "config": {} }
  ],
  "edges": [
    { "id": "edge_1", "source": "node_1", "sourceHandle": "image", "target": "node_2", "targetHandle": "image", "sourceType": "image", "targetType": "image" }
  ]
}
`;

        const res = await callAI(prompt, {
            user,
            systemPrompt,
            temperature: 0.6
        });

        const raw = typeof res === 'string' ? res : res?.text || res?.content || '';
        const cleanJson = raw.replace(/^```json/m, '').replace(/```$/m, '').trim();
        const parsed = JSON.parse(cleanJson);

        if (parsed.nodes && Array.isArray(parsed.nodes)) {
            return {
                success: true,
                name: parsed.name || 'AI Workflow',
                changesSummary: parsed.changesSummary || `Generated ${parsed.nodes.length}-node pipeline`,
                isIncremental: Boolean(parsed.isIncremental),
                nodes: parsed.nodes,
                edges: parsed.edges || []
            };
        }
        return null;
    }

    /**
     * Heuristic flow synthesizer that creates production-grade, beautifully positioned pipelines
     */
    synthesizeHeuristicFlow(prompt: any, currentNodes: any, currentEdges: any, now: any) {
        const lower = prompt.toLowerCase();
        let nodes: any[] = [];
        let edges: any[] = [];
        let name = prompt.length > 28 ? `${prompt.slice(0, 25)}...` : prompt;
        let changesSummary = '';
        let isIncremental = false;

        // Pattern A: Incremental - Add background removal or upscale
        if (currentNodes.length > 0 && (lower.includes('upscale') || lower.includes('background') || lower.includes('remove bg'))) {
            isIncremental = true;
            const lastImageNode = [...currentNodes].reverse().find(n => n.type.includes('image')) || currentNodes[currentNodes.length - 1];
            const startX = (lastImageNode.position?.x || 400) + 360;
            const startY = lastImageNode.position?.y || 100;

            if (lower.includes('background') || lower.includes('remove bg')) {
                const bgNodeId = `node_bg_${now}`;
                nodes.push({
                    id: bgNodeId,
                    type: 'processing.background_remove',
                    position: { x: startX, y: startY },
                    config: {}
                });
                edges.push({
                    id: `edge_${lastImageNode.id}_${bgNodeId}`,
                    source: lastImageNode.id,
                    sourceHandle: 'image',
                    target: bgNodeId,
                    targetHandle: 'image',
                    sourceType: 'image',
                    targetType: 'image'
                });
                changesSummary = 'Appended background removal step after image output';
            } else {
                const upNodeId = `node_upscale_${now}`;
                nodes.push({
                    id: upNodeId,
                    type: 'processing.image_upscale',
                    position: { x: startX, y: startY },
                    config: { scale: 2 }
                });
                edges.push({
                    id: `edge_${lastImageNode.id}_${upNodeId}`,
                    source: lastImageNode.id,
                    sourceHandle: 'image',
                    target: upNodeId,
                    targetHandle: 'image',
                    sourceType: 'image',
                    targetType: 'image'
                });
                changesSummary = 'Appended 2x AI Upscaling step after image output';
            }

            return {
                success: true,
                name: `Modified Workflow: ${name}`,
                changesSummary,
                isIncremental: true,
                nodes: [...currentNodes, ...nodes],
                edges: [...currentEdges, ...edges]
            };
        }

        // Pattern B: Incremental - Add Music / Audio
        if (currentNodes.length > 0 && (lower.includes('music') || lower.includes('soundtrack') || lower.includes('audio'))) {
            isIncremental = true;
            const musicNodeId = `node_music_${now}`;
            const sendNode = currentNodes.find((n: any) => n.type.includes('send_to_project') || n.type.includes('save_asset'));

            nodes.push({
                id: musicNodeId,
                type: 'music.generate',
                position: { x: 440, y: 520 },
                config: { genre: 'cinematic ambient', prompt: `Atmospheric soundtrack matching ${name}`, duration: 15 }
            });

            if (sendNode) {
                edges.push({
                    id: `edge_${musicNodeId}_${sendNode.id}`,
                    source: musicNodeId,
                    sourceHandle: 'audio',
                    target: sendNode.id,
                    targetHandle: 'audio',
                    sourceType: 'audio',
                    targetType: 'audio'
                });
            }

            return {
                success: true,
                name: `Modified Workflow: ${name}`,
                changesSummary: 'Added cinematic soundtrack generator track',
                isIncremental: true,
                nodes: [...currentNodes, ...nodes],
                edges: [...currentEdges, ...edges]
            };
        }

        // Pattern C: Product / Commercial / Ecommerce Ad
        if (lower.includes('product') || lower.includes('perfume') || lower.includes('shoe') || lower.includes('ad') || lower.includes('commercial')) {
            name = `Commercial: ${name}`;
            nodes = [
                {
                    id: `node_prompt_${now}`,
                    type: 'text.input',
                    position: { x: 60, y: 140 },
                    config: { text: prompt }
                },
                {
                    id: `node_img_${now}`,
                    type: 'image.generate',
                    position: { x: 420, y: 100 },
                    config: { prompt: `${prompt}, commercial product studio photography, soft lighting, 4K`, model: 'flux-2-pro', aspectRatio: '16:9' }
                },
                {
                    id: `node_upscale_${now}`,
                    type: 'processing.image_upscale',
                    position: { x: 780, y: 80 },
                    config: { scale: 2 }
                },
                {
                    id: `node_vid_${now}`,
                    type: 'video.generate',
                    position: { x: 1140, y: 80 },
                    config: { prompt: 'Slow cinematic dolly push-in, luxury commercial lighting', model: 'kling', duration: 5, cameraMotion: 'zoom_in' }
                },
                {
                    id: `node_tts_${now}`,
                    type: 'audio.generate',
                    position: { x: 420, y: 460 },
                    config: { voice: 'Rachel', text: `Discover true excellence with ${name}. Designed for the extraordinary.` }
                },
                {
                    id: `node_music_${now}`,
                    type: 'music.generate',
                    position: { x: 780, y: 460 },
                    config: { genre: 'luxury corporate ambient', prompt: 'Elegant warm synth and piano', duration: 10 }
                },
                {
                    id: `node_master_${now}`,
                    type: 'output.send_to_project',
                    position: { x: 1500, y: 220 },
                    config: { label: 'Commercial Master Handoff' }
                }
            ];

            edges = [
                { id: `e1_${now}`, source: `node_prompt_${now}`, sourceHandle: 'prompt', target: `node_img_${now}`, targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
                { id: `e2_${now}`, source: `node_img_${now}`, sourceHandle: 'image', target: `node_upscale_${now}`, targetHandle: 'image', sourceType: 'image', targetType: 'image' },
                { id: `e3_${now}`, source: `node_upscale_${now}`, sourceHandle: 'image', target: `node_vid_${now}`, targetHandle: 'image', sourceType: 'image', targetType: 'image' },
                { id: `e4_${now}`, source: `node_vid_${now}`, sourceHandle: 'video', target: `node_master_${now}`, targetHandle: 'video', sourceType: 'video', targetType: 'video' },
                { id: `e5_${now}`, source: `node_tts_${now}`, sourceHandle: 'audio', target: `node_master_${now}`, targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' },
                { id: `e6_${now}`, source: `node_music_${now}`, sourceHandle: 'audio', target: `node_master_${now}`, targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
            ];
            changesSummary = 'Generated 7-node complete commercial video production pipeline with image upscale, video generation, voiceover TTS, and soundtrack.';
        }
        // Pattern D: Default Cinematic Visual Storytelling Pipeline
        else {
            nodes = [
                {
                    id: `node_prompt_${now}`,
                    type: 'text.input',
                    position: { x: 80, y: 160 },
                    config: { text: prompt }
                },
                {
                    id: `node_img_${now}`,
                    type: 'image.generate',
                    position: { x: 440, y: 120 },
                    config: { prompt: `${prompt}, cinematic cinematography, photorealistic, 4K`, model: 'flux-2-pro', aspectRatio: '16:9' }
                },
                {
                    id: `node_vid_${now}`,
                    type: 'video.generate',
                    position: { x: 800, y: 120 },
                    config: { prompt: `${prompt}, smooth cinematic motion`, model: 'kling', duration: 5, cameraMotion: 'auto' }
                },
                {
                    id: `node_tts_${now}`,
                    type: 'audio.generate',
                    position: { x: 440, y: 440 },
                    config: { voice: 'Rachel', text: `Chapter One: ${prompt.slice(0, 30)}.` }
                },
                {
                    id: `node_out_${now}`,
                    type: 'output.send_to_project',
                    position: { x: 1160, y: 220 },
                    config: { label: 'Cinematic Scene 1' }
                }
            ];

            edges = [
                { id: `e1_${now}`, source: `node_prompt_${now}`, sourceHandle: 'prompt', target: `node_img_${now}`, targetHandle: 'prompt', sourceType: 'prompt', targetType: 'prompt' },
                { id: `e2_${now}`, source: `node_img_${now}`, sourceHandle: 'image', target: `node_vid_${now}`, targetHandle: 'image', sourceType: 'image', targetType: 'image' },
                { id: `e3_${now}`, source: `node_vid_${now}`, sourceHandle: 'video', target: `node_out_${now}`, targetHandle: 'video', sourceType: 'video', targetType: 'video' },
                { id: `e4_${now}`, source: `node_tts_${now}`, sourceHandle: 'audio', target: `node_out_${now}`, targetHandle: 'audio', sourceType: 'audio', targetType: 'audio' }
            ];
            changesSummary = `Synthesized 5-node cinematic video pipeline for: "${prompt}"`;
        }

        return {
            success: true,
            name,
            changesSummary,
            isIncremental: false,
            nodes,
            edges
        };
    }
}

export const flowCopilotService = new FlowCopilotService();
export default flowCopilotService;
