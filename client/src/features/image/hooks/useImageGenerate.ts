import { useCallback } from 'react';
import { useImageStore } from './useImageStore';
import * as imageService from '../services/imageService';
import { SIZE_PRESETS } from '../constants/sizes';
import { useInvalidation } from '../../../hooks/useQueryHooks';
import { normalizeImageUrl, extractImageUrl } from '../utils/imageUrl';

export const useImageGenerate = () => {
    const {
        prompt, selectedStyle, selectedCharacter, selectedElement, selectedColour, selectedEffect,
        selectedSize, selectedQuality, negativePrompt, styleReference, promptStrength, activeTunes,
        seed, batchCount,
        setIsGenerating, setDesignError, setGeneratedImage, setGeneratedMeta
    } = useImageStore();

    const { invalidateCredits, invalidateGallery } = useInvalidation();

    const handleDesign = useCallback(async () => {
        if (!prompt.trim()) return;
        setIsGenerating(true);
        setDesignError(null);
        setGeneratedImage(null);
        setGeneratedMeta(null);

        const size = SIZE_PRESETS.find((s) => s.id === selectedSize) ?? SIZE_PRESETS[0]!;

        let formattedReference: {
            type: string;
            presetId?: string;
            url: string;
            thumbnail: string;
            name: string;
            strength: number;
        } | undefined = undefined;
        if (styleReference && styleReference.url) {
            const refStrength = typeof styleReference.strength === 'number' 
                ? styleReference.strength 
                : (promptStrength || 75) / 100;

            formattedReference = {
                type: (typeof styleReference.type === 'string' ? styleReference.type : '') || (styleReference.presetId ? 'preset' : 'upload'),
                presetId: typeof styleReference.presetId === 'string' ? styleReference.presetId : undefined,
                url: styleReference.url,
                thumbnail: (typeof styleReference.thumbnail === 'string' ? styleReference.thumbnail : '') || styleReference.url,
                name: styleReference.name || 'Style reference',
                strength: Number(refStrength.toFixed(2))
            };
        }

        try {
            const data = await imageService.generateImage({
                prompt,
                style: selectedStyle,
                character: selectedCharacter,
                element: selectedElement,
                colour: selectedColour,
                effect: selectedEffect,
                quality: selectedQuality,
                width: size.w,
                height: size.h,
                negativePrompt: negativePrompt || undefined,
                promptStrength: (promptStrength || 75) / 100,
                strength: formattedReference?.strength ?? ((promptStrength || 75) / 100),
                tune: activeTunes || [],
                referenceImage: formattedReference,
                seed: seed !== '' ? seed : undefined,
                batchCount: batchCount || 1
            });

            const responseImage = normalizeImageUrl(data);

            if (data.success && responseImage) {
                setGeneratedImage(responseImage);
                setGeneratedMeta({
                    id: data.id,
                    prompt: data.prompt || prompt,
                    style: data.style,
                    provider: data.provider,
                    model: data.model,
                    time: data.generationTime,
                    seed: data.seed || seed || null,
                    referenceImage: data.referenceImage || formattedReference || null,
                });
            } else if (data.rawReply) {
                const markdownMatch = data.rawReply.match(/!\[.*?\]\(([^)]+)\)/);
                const rawReplyImage = normalizeImageUrl(markdownMatch?.[1] || extractImageUrl(data.rawReply));
                if (rawReplyImage) {
                    setGeneratedImage(rawReplyImage);
                    setGeneratedMeta({ prompt, provider: data.provider, source: 'rawReply', seed });
                } else {
                    setDesignError('No image was generated. Try a different prompt or style.');
                }
            } else {
                setDesignError('No image was generated. Try a different prompt.');
            }
        } catch (err: unknown) {
            console.error('[useImageGenerate] Generation error:', err);
            const axiosErr = err as { response?: { data?: { error?: string } }; message?: string };
            setDesignError(axiosErr.response?.data?.error || axiosErr.message || 'Generation failed. Please try again.');
        } finally {
            setIsGenerating(false);
            invalidateCredits();
            invalidateGallery();
        }
    }, [
        prompt, selectedStyle, selectedCharacter, selectedElement, selectedColour, selectedEffect,
        selectedSize, selectedQuality, negativePrompt, styleReference, promptStrength, activeTunes,
        seed, batchCount,
        setIsGenerating, setDesignError, setGeneratedImage, setGeneratedMeta,
        invalidateCredits, invalidateGallery
    ]);

    return { handleDesign };
};
