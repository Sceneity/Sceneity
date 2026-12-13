import { callAI } from '../../../../providers/router.js';

export async function generateScriptToVideo(req: any, res: any) {
    try {
        const { script, aspectRatio = '16:9', stylePreset = 'Cinematic', voiceId, projectId } = req.body;

        if (!script || typeof script !== 'string' || !script.trim()) {
            return res.status(400).json({ error: 'Script text is required.' });
        }

        const cleanScript = script.trim();
        let scenes: any[] = [];

        // Try AI breakdown
        try {
            const prompt = `You are an expert AI Video Director. Analyze the following video script and break it down into 3 to 6 visual scenes for a ${aspectRatio} ${stylePreset} video.
Return ONLY a valid JSON array of objects with NO markdown formatting, where each object has:
- "sceneNumber": integer (1, 2, 3...)
- "prompt": concise visual prompt for AI video generation (e.g. "Drone flyover of neon cyberpunk city in rain, 4k cinematic")
- "narration": the corresponding voiceover sentence from the script
- "duration": recommended duration in seconds (between 4 and 8)
- "cameraMotion": one of ("orbit", "pan-right", "pan-left", "zoom-in", "drone", "tilt-up", "static")

Script:
"${cleanScript}"`;

            const aiResponse = await callAI('gemini-flash-lite', prompt, {}, []);
            const jsonMatch = String(aiResponse).match(/\[[\s\S]*\]/);
            if (jsonMatch) {
                scenes = JSON.parse(jsonMatch[0]);
            }
        } catch (aiErr: any) {
            console.warn('[ScriptToVideo] AI parser notice, using rule-based segmenter:', aiErr.message);
        }

        // Rule-based fallback if AI parsing fails or returns empty
        if (!Array.isArray(scenes) || scenes.length === 0) {
            const sentences = cleanScript
                .split(/(?<=[.?!])\s+/)
                .filter(s => s.trim().length > 0);

            const motions = ['zoom-in', 'pan-right', 'orbit', 'drone', 'tilt-up', 'pan-left'];

            scenes = sentences.slice(0, 6).map((sentence, idx) => {
                const words = sentence.trim().split(/\s+/).length;
                const duration = Math.max(4, Math.min(8, Math.round(words * 0.45) || 5));
                return {
                    sceneNumber: idx + 1,
                    prompt: `${stylePreset} visual representation of: ${sentence.slice(0, 80)}, cinematic lighting, high quality 8k`,
                    narration: sentence.trim(),
                    duration,
                    cameraMotion: motions[idx % motions.length]
                };
            });
        }

        const totalDuration = scenes.reduce((acc, s) => acc + (Number(s.duration) || 5), 0);

        res.json({
            success: true,
            scenes,
            totalDuration,
            stylePreset,
            aspectRatio
        });

    } catch (err: any) {
        console.error('[ScriptToVideoController] Error:', err);
        res.status(500).json({ error: err.message || 'Failed to parse script to video' });
    }
}
