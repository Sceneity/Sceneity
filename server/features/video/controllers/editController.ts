import pool from '../../../config/db.js';
import { editVideoSchema } from '../validations/videoValidations.js';
import { checkVideoAccessAndCredits, chargeVideoCredits, isSuccessfulGeneration } from '../services/creditService.js';
import { extractVideoGenerationResult } from '../services/generationService.js';
import { callVideo, callAI } from '../../../providers/router.js';

export const editVideo = async (req: any, res: any) => {
    const startTime = Date.now();
    try {
        const validated = editVideoSchema.parse(req.body);
        const { instruction, videoUrl, provider } = validated;

        const effectiveProvider = provider || 'gemini';
        const userId = req.user?.id;
        const userTier = req.user?.plan || req.user?.tier || 'free';

        const accessCheck = await checkVideoAccessAndCredits(userId, userTier, effectiveProvider, null, null, 'edit');
        if (!accessCheck.allowed) {
            return res.status(accessCheck.creditsNeeded ? 402 : 403).json({
                success: false,
                error: accessCheck.error,
                creditsNeeded: accessCheck.creditsNeeded,
                creditsAvailable: accessCheck.available,
                purchaseUrl: accessCheck.purchaseUrl
            });
        }

        const editPrompt = `[VIDEO EDIT] I have a video. Please apply this edit: "${instruction}". Return the edited video.`;
        let result;
        try {
            result = await callVideo(effectiveProvider, editPrompt, { videoUrl, instruction });
        } catch (providerErr) {
            console.log('[EditController] Direct video edit failed, falling back to chat...');
            result = await callAI(effectiveProvider, editPrompt, {}, []);
        }

        const { videoUrl: editedVideoUrl } = extractVideoGenerationResult(result);
        const generationOutcome = { success: Boolean(editedVideoUrl), kind: 'video', output: editedVideoUrl, status: editedVideoUrl ? 'completed' : 'failed', mock: Boolean(result?.mock || result?.simulated) };

        if (editedVideoUrl && !isSuccessfulGeneration(generationOutcome)) {
            return res.status(502).json({ success: false, error: 'Video provider returned a simulated or unusable edit. No credits were charged.', creditsCharged: 0 });
        }

        if (userId && editedVideoUrl) {
            try {
                await pool.query(
                    `INSERT INTO video_generations (user_id, prompt, style, provider, video_url, status, generation_time_ms)
                     VALUES ($1, $2, 'edit', $3, $4, 'completed', $5)`,
                    [userId, `[EDIT] ${instruction}`, effectiveProvider, editedVideoUrl, Date.now() - startTime]
                );
            } catch (dbErr: any) {
                console.error('[EditController] DB save edit error:', dbErr.message);
            }
        }

        let deduction = null;
        if (userId && userTier !== 'admin' && editedVideoUrl) {
            deduction = await chargeVideoCredits(req, userId, accessCheck.cost, effectiveProvider, generationOutcome, { action: 'edit' });
            if (deduction && !deduction.success) {
                return res.status(402).json({ success: false, error: 'Insufficient credits', creditsNeeded: accessCheck.cost, purchaseUrl: '/pricing' });
            }
        }

        res.json({
            success: !!editedVideoUrl, video: editedVideoUrl, provider: effectiveProvider, generationTime: Date.now() - startTime,
            error: editedVideoUrl ? null : 'Could not produce an edited video. Try a different instruction.',
            creditsCharged: deduction?.creditsCharged || 0, remainingCredits: deduction?.remainingCredits || null,
        });

    } catch (err: any) {
        if (err.name === 'ZodError') return res.status(400).json({ error: 'Validation Error', details: err.errors });
        console.error('[EditController] Edit error:', err);
        res.status(500).json({ error: 'Video editing failed', details: err.message, creditsCharged: 0 });
    }
};
