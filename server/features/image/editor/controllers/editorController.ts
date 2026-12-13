import { CREDIT_COSTS, getImageCreditCost } from '../../../../config/pricing.js';
import { getCreditAvailability } from '../../../../services/creditWalletService.js';
import {
    chargeSuccessfulGeneration,
    isSuccessfulGeneration,
} from '../../../../services/generationBillingService.js';
import {
    adjustImage as adjustImageSvc,
    autoAdjustImage as autoAdjustImageSvc,
    deleteAllProjects as deleteAllProjectsSvc,
    deleteProject as deleteProjectSvc,
    editImage as editImageSvc,
    getGeneratedProjects as getGeneratedProjectsSvc,
    expandImage as expandImageSvc,
    getProject as getProjectSvc,
    removeBackground as removeBackgroundSvc,
    saveProject as saveProjectSvc,
    upscaleImage as upscaleImageSvc,
    relightImage as relightImageSvc,
    inpaintImage as inpaintImageSvc,
    precisionImage as precisionImageSvc,
    styleTransferImage as styleTransferImageSvc,
    faceEnhanceImage as faceEnhanceImageSvc,
    colorizeImage as colorizeImageSvc,
    colorBackgroundImage as colorBackgroundImageSvc,
    segmentImage as segmentImageSvc,
} from '../services/imageEditorService.js';

const getUserId = (req: any) => req.user?.id || req.user?.userId;
const isAdmin = (req: any) => req.user?.plan === 'admin';

const handleEditorAction = (action: any) => async (req: any, res: any) => {
    try {
        const result = await action(req, req.body || {});
        res.json(result);
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        res.status(500).json({
            success: false,
            error: err.message || 'Image editor action failed',
        });
    }
};

const checkAvailableCredits = async (userId: any, creditCost: any) => {
    const availability = await getCreditAvailability(userId, 'image_generation');
    if (!availability.exists) {
        return { success: false, status: 404, error: 'User not found' };
    }
    const credits = Number(availability.available || 0);
    if (credits < creditCost) {
        return {
            success: false,
            status: 402,
            error: 'Insufficient credits',
            creditsNeeded: creditCost,
            creditsAvailable: credits,
        };
    }

    return { success: true, creditsAvailable: credits };
};

const getGeneratedImage = (result: any) => result?.image
    || result?.imageUrl
    || result?.image_url
    || result?.url
    || result?.outputUrl
    || result?.output?.url;

const handleEditorActionWithCredits = (action: any, getCost: any, reason: any) => async (req: any, res: any) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ success: false, error: 'Unauthorized' });
        }

        const creditCost = Number(getCost(req.body || {})) || 1;

        if (!isAdmin(req)) {
            const creditCheck = await checkAvailableCredits(userId, creditCost);
            if (!creditCheck.success) {
                return res.status(creditCheck.status || 402).json(creditCheck);
            }
        }

        const result = await action(req, req.body || {});
        if (!result?.success) {
            return res.json({ ...result, creditsCharged: 0 });
        }

        const generationOutcome = {
            success: true,
            kind: 'image',
            output: getGeneratedImage(result),
            status: 'completed',
            mock: Boolean(result.mock || result.fallback),
        };
        if (!isSuccessfulGeneration(generationOutcome)) {
            if (result.mock || result.fallback) {
                return res.json({
                    ...result,
                    creditsCharged: 0,
                    billingStatus: 'not_charged_fallback',
                });
            }
            return res.status(502).json({
                success: false,
                error: 'The image provider did not produce a usable image. No credits were charged.',
                creditsCharged: 0,
            });
        }

        if (isAdmin(req)) {
            return res.json({
                ...result,
                creditsCharged: 0,
                remainingCredits: -1,
            });
        }

        const deduction = await chargeSuccessfulGeneration({
            req,
            userId,
            amount: creditCost,
            reason,
            service: 'image_generation',
            model: result.provider || null,
            operationId: result.id || result.projectId || null,
            outcome: generationOutcome,
            metadata: { editorAction: reason },
        });
        if (!deduction.success) {
            return res.status(402).json({
                success: false,
                error: deduction.error || 'Insufficient credits',
                creditsNeeded: creditCost,
            });
        }

        return res.json({
            ...result,
            creditsCharged: deduction.creditsCharged,
            remainingCredits: deduction.remainingCredits,
        });
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        return res.status(500).json({
            success: false,
            error: err.message || 'Image editor action failed',
            creditsCharged: 0,
        });
    }
};

export const editImage = handleEditorActionWithCredits(
    editImageSvc,
    () => getImageCreditCost({ action: 'edit' }),
    'api_call:image_editor:edit'
);

export const upscaleImage = handleEditorActionWithCredits(
    upscaleImageSvc,
    ({ scale }: any) => getImageCreditCost({ action: Number(scale) > 2 ? 'upscale_4x' : 'upscale_2x' }),
    'api_call:image_editor:upscale'
);

export const relightImage = handleEditorActionWithCredits(
    relightImageSvc,
    () => getImageCreditCost({ action: 'edit' }),
    'api_call:image_editor:relight'
);

export const adjustImage = handleEditorAction(adjustImageSvc);
export const autoAdjustImage = handleEditorAction(autoAdjustImageSvc);
export const expandImage = handleEditorActionWithCredits(
    expandImageSvc,
    () => getImageCreditCost({ action: 'expand' }),
    'api_call:image_editor:expand'
);
export const removeBackground = handleEditorActionWithCredits(
    removeBackgroundSvc,
    () => CREDIT_COSTS.image_edit_bg_remove,
    'api_call:image_editor:remove_background'
);
export const saveProject = handleEditorAction(saveProjectSvc);
export const inpaintImage = handleEditorActionWithCredits(
    inpaintImageSvc,
    () => getImageCreditCost({ action: 'edit' }),
    'api_call:image_editor:inpaint'
);
export const precisionImage = handleEditorActionWithCredits(
    precisionImageSvc,
    () => getImageCreditCost({ action: 'edit' }),
    'api_call:image_editor:precision'
);
export const styleTransfer = handleEditorActionWithCredits(
    styleTransferImageSvc,
    () => getImageCreditCost({ action: 'edit' }),
    'api_call:image_editor:style_transfer'
);
export const faceEnhance = handleEditorActionWithCredits(
    faceEnhanceImageSvc,
    () => CREDIT_COSTS.image_edit_bg_remove,
    'api_call:image_editor:face_enhance'
);
export const colorize = handleEditorActionWithCredits(
    colorizeImageSvc,
    () => CREDIT_COSTS.image_edit_bg_remove,
    'api_call:image_editor:colorize'
);
export const colorBackground = handleEditorActionWithCredits(
    colorBackgroundImageSvc,
    () => CREDIT_COSTS.image_edit_bg_remove,
    'api_call:image_editor:color_background'
);

export const getGeneratedProjects = async (req: any, res: any) => {
    try {
        const result = await getGeneratedProjectsSvc(req, req.query || {});
        res.json(result);
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        res.status(500).json({
            success: false,
            error: err.message || 'Image editor generated projects failed',
        });
    }
};

export const deleteProject = async (req: any, res: any) => {
    try {
        const result = await deleteProjectSvc(req, req.params.id);
        res.json(result);
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        res.status(500).json({
            success: false,
            error: err.message || 'Image editor project delete failed',
        });
    }
};

export const deleteAllProjects = async (req: any, res: any) => {
    try {
        const result = await (deleteAllProjectsSvc as any)(req);
        res.json(result);
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        res.status(500).json({
            success: false,
            error: err.message || 'Image editor projects delete failed',
        });
    }
};

export const segmentImage = handleEditorAction(segmentImageSvc);

export const getProject = async (req: any, res: any) => {
    try {
        const result = await getProjectSvc(req, req.params.id);
        res.json(result);
    } catch (err: any) {
        console.error('[ImageEditor]', err);
        res.status(404).json({
            success: false,
            error: err.message || 'Image editor project not found',
        });
    }
};

const SURPRISE_ADJECTIVES = [
    'golden', 'neon', 'vintage', 'dramatic', 'winter', 'warm', 'cinematic', 'dark', 'studio', 'soft',
    'moody', 'retro', 'glowing', 'pastel', 'monochrome', 'ethereal', 'vibrant', 'crystal', 'cyberpunk', 'mystic',
    'bold', 'silky', 'autumn', 'cosmic', 'crimson', 'emerald', 'sapphire', 'velvet', 'misty', 'radiant'
];

const SURPRISE_NOUNS = [
    'hour', 'cyberpunk', 'film', 'shadow', 'snow', 'sunset', 'bloom', 'fantasy', 'lighting', 'bokeh',
    'fog', 'synthwave', 'aurora', 'dream', 'noir', 'mist', 'colors', 'detail', 'rain', 'glow',
    'sketch', 'watercolor', 'breeze', 'horizon', 'skyline', 'portrait', 'texture', 'contrast', 'aura', 'sparkle'
];

const SURPRISE_MODIFIERS = [
    'style', 'effect', 'tone', 'light', 'vibe', 'mood', 'look', 'art', 'filter', 'finish'
];

export const getSurprisePrompt = (req: any, res: any) => {
    try {
        const adj = SURPRISE_ADJECTIVES[Math.floor(Math.random() * SURPRISE_ADJECTIVES.length)];
        const noun = SURPRISE_NOUNS[Math.floor(Math.random() * SURPRISE_NOUNS.length)];
        const includeMod = Math.random() < 0.35;
        const mod = includeMod ? SURPRISE_MODIFIERS[Math.floor(Math.random() * SURPRISE_MODIFIERS.length)] : null;
        const words = [adj, noun, mod].filter(Boolean);
        const prompt = words.join(' ');
        res.json({
            success: true,
            prompt
        });
    } catch (err) {
        res.status(500).json({ success: false, prompt: 'golden hour' });
    }
};
