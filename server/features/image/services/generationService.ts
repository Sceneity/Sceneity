import { callImage, callUpscale, callAI, providers } from '../../../providers/router.js';

export const generateImageWithProvider = async (effectiveProvider: any, prompt: any, options: any) => {
    return await callImage(effectiveProvider, prompt, options);
};

export const upscaleImage = async (effectiveProvider: any, imageUrl: any, quality: any) => {
    let finalUrl = imageUrl;
    if (quality === '2k' || quality === '4k') {
        try {
            finalUrl = await callUpscale(effectiveProvider, finalUrl);
            if (quality === '4k') {
                finalUrl = await callUpscale(effectiveProvider, finalUrl);
            }
        } catch (upscaleErr: any) {
            console.error('[GenerationService] Upscale failed, returning original:', upscaleErr.message);
        }
    }
    return finalUrl;
};

export const processAIEdit = async (instruction: any, imageData: any, effectiveProvider: any) => {
    let imageUrl = null;
    let rawReply = null;

    try {
        const parsingPrompt = `Analyze this image editing instruction: "${instruction}".
Decide the action type. It must be exactly one of: "remove_background", "replace_background", "search_and_replace", or "other".
If it is "replace_background", extract the background prompt as "prompt".
If it is "search_and_replace", extract what to replace as "search_prompt" and what to replace it with as "prompt".
Return ONLY valid JSON like: {"action": "search_and_replace", "search_prompt": "dog", "prompt": "cat"}`;

        const parsingReply = await callAI('gemini-2.0-flash-exp', parsingPrompt, {});
        let jsonStr = parsingReply.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(jsonStr);

        if (providers.stability && providers.stability.apiKey && parsed.action !== 'other') {
            if (parsed.action === 'remove_background') {
                imageUrl = await providers.stability.removeBackground(imageData);
            } else if (parsed.action === 'replace_background' && parsed.prompt) {
                imageUrl = await providers.stability.replaceBackground(imageData, parsed.prompt);
            } else if (parsed.action === 'search_and_replace' && parsed.search_prompt && parsed.prompt) {
                imageUrl = await providers.stability.searchAndReplace(imageData, parsed.search_prompt, parsed.prompt);
            }
        }
    } catch (parseErr: any) {
        console.warn('[GenerationService] Intelligent routing failed, falling back:', parseErr.message);
    }

    if (!imageUrl) {
        rawReply = await callAI(effectiveProvider, `[IMAGE EDIT] ${instruction}`, {}, [{
            data: imageData,
            mimeType: 'image/jpeg',
        }]);
        
        if (typeof rawReply === 'string') {
            const imgMatch = rawReply.match(/!\[.*?\]\((data:image\/[^;]+;base64,[^)]+)\)/);
            if (imgMatch && imgMatch[1]) {
                imageUrl = imgMatch[1];
            }
        } else {
            imageUrl = rawReply;
        }
    }

    return { imageUrl, rawReply };
};
