import generationService from './service.js';

export async function generateImage(req: any, res: any) {
    try {
        const { prompt, quality, mode, model, projectId, aspectRatio, resolution, ...params } = req.body;
        if (!prompt) {
            return res.status(400).json({ success: false, error: 'Prompt is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'image',
            task: 'text-to-image',
            prompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params: { aspectRatio, resolution, ...params }
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Image generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Image generation failed',
            creditsNeeded: error.creditsNeeded,
            creditsAvailable: error.creditsAvailable
        });
    }
}

export async function generateVideo(req: any, res: any) {
    try {
        const { prompt, imageUrl, duration, quality, mode, model, projectId, ...params } = req.body;
        if (!prompt && !imageUrl) {
            return res.status(400).json({ success: false, error: 'Prompt or imageUrl is required' });
        }

        const task = imageUrl ? 'image-to-video' : 'text-to-video';
        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'video',
            task,
            prompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params: { imageUrl, duration: duration || 5, ...params }
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Video generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Video generation failed',
            creditsNeeded: error.creditsNeeded,
            creditsAvailable: error.creditsAvailable
        });
    }
}

export async function generateVoice(req: any, res: any) {
    try {
        const { text, prompt, voiceId, quality, mode, model, projectId, ...params } = req.body;
        const speechText = text || prompt;
        if (!speechText) {
            return res.status(400).json({ success: false, error: 'Text or prompt is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'voice',
            task: 'text-to-speech',
            prompt: speechText,
            quality: quality || 'hd',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params: { voiceId, ...params }
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Voice generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Voice generation failed',
            creditsNeeded: error.creditsNeeded,
            creditsAvailable: error.creditsAvailable
        });
    }
}

export async function generateMusic(req: any, res: any) {
    try {
        const { prompt, quality, mode, model, projectId, ...params } = req.body;
        if (!prompt) {
            return res.status(400).json({ success: false, error: 'Prompt is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'music',
            task: 'music-generation',
            prompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Music generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Music generation failed',
            creditsNeeded: error.creditsNeeded,
            creditsAvailable: error.creditsAvailable
        });
    }
}

export async function generateChat(req: any, res: any) {
    try {
        const { prompt, message, quality, mode, model, ...params } = req.body;
        const chatPrompt = prompt || message;
        if (!chatPrompt) {
            return res.status(400).json({ success: false, error: 'Prompt or message is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'chat',
            task: params.task || 'chat',
            prompt: chatPrompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            params
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Chat generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Chat generation failed',
            creditsNeeded: error.creditsNeeded,
            creditsAvailable: error.creditsAvailable
        });
    }
}

export async function generateAmbience(req: any, res: any) {
    try {
        const { prompt, duration, quality, mode, model, projectId, ...params } = req.body;
        if (!prompt) {
            return res.status(400).json({ success: false, error: 'Prompt is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'ambience',
            task: 'sound-effects',
            prompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params: { duration, ...params }
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Ambience generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Ambience generation failed'
        });
    }
}

export async function generateFoley(req: any, res: any) {
    try {
        const { prompt, duration, action, material, quality, mode, model, projectId, ...params } = req.body;
        if (!prompt) {
            return res.status(400).json({ success: false, error: 'Prompt is required' });
        }

        const result = await generationService.executeGeneration({
            user: req.user,
            modality: 'foley',
            task: 'sound-effects',
            prompt,
            quality: quality || 'standard',
            mode: mode || (model ? 'manual' : 'auto'),
            model,
            projectId,
            params: { duration, action, material, ...params }
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Foley generation error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Foley generation failed'
        });
    }
}

export default {
    generateImage,
    generateVideo,
    generateVoice,
    generateMusic,
    generateChat,
    generateAmbience,
    generateFoley
};

