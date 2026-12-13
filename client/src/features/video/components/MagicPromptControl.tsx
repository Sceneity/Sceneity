import React, { useState } from 'react';
import { Sparkles, SlidersHorizontal, X, Plus, ChevronDown } from 'lucide-react';
import apiClient from '../../../services/apiClient';
import './MagicPrompt.css';

const QUICK_NEGATIVE_CHIPS = [
    'Low quality',
    'Flicker',
    'Deformed hands',
    'Watermark & logos',
    'Blurry & jittery',
    'Morphing glitches',
    'Oversaturated',
    'Grainy noise'
];

export default function MagicPromptControl({
    prompt,
    setPrompt,
    selectedStyle,
    selectedCameraMotion,
    negativePrompt,
    setNegativePrompt
}: any) {
    const [isEnhancing, setIsEnhancing] = useState(false);
    const [showNegative, setShowNegative] = useState(false);

    const handleMagicEnhance = async () => {
        if (!prompt.trim() || isEnhancing) return;
        setIsEnhancing(true);

        try {
            const res = await apiClient.post('/video/enhance-prompt', {
                prompt,
                style: selectedStyle,
                cameraMotion: selectedCameraMotion
            });

            if (res.data?.success && res.data?.enhancedPrompt) {
                setPrompt(res.data.enhancedPrompt);
            }
        } catch (err) {
            // Local fallback enhancement if offline / error
            const fallbackAdditions = [
                'cinematic lighting',
                'shot on 35mm anamorphic lens',
                'photorealistic 8k detail',
                'volumetric atmospheric haze'
            ];
            setPrompt(`${prompt.trim()}, ${fallbackAdditions.join(', ')}`);
        } finally {
            setIsEnhancing(false);
        }
    };

    const toggleNegativeChip = (chip: any) => {
        const current = negativePrompt || '';
        const regex = new RegExp(`(^|,\\s*)${chip}`, 'i');
        if (regex.test(current)) {
            // Remove chip
            const updated = current
                .split(',')
                .map( (s: any) => s.trim())
                .filter( (s: any) => s.toLowerCase() !== chip.toLowerCase())
                .join(', ');
            setNegativePrompt(updated);
        } else {
            // Add chip
            const updated = current.trim() ? `${current.trim()}, ${chip}` : chip;
            setNegativePrompt(updated);
        }
    };

    const isChipActive = (chip: any) => {
        if (!negativePrompt) return false;
        return negativePrompt.toLowerCase().includes(chip.toLowerCase());
    };

    return (
        <div className="magic-prompt-wrap">
            <div className="magic-prompt-actions">
                <button
                    type="button"
                    className={`magic-enhance-btn ${isEnhancing ? 'loading' : ''}`}
                    onClick={handleMagicEnhance}
                    disabled={!prompt.trim() || isEnhancing}
                    title="Enrich prompt with cinematic lighting, camera lenses, and 8k detail"
                >
                    <Sparkles size={13} className={isEnhancing ? 'sparkle-spin' : ''} />
                    <span>{isEnhancing ? 'Enhancing…' : 'Magic Prompt'}</span>
                </button>

                <button
                    type="button"
                    className={`negative-toggle-btn ${showNegative || (negativePrompt && negativePrompt.trim()) ? 'active' : ''}`}
                    onClick={() => setShowNegative(!showNegative)}
                >
                    <SlidersHorizontal size={12} />
                    <span>Negative Prompt</span>
                    <ChevronDown size={12} className={`neg-chevron ${showNegative ? 'open' : ''}`} />
                </button>
            </div>

            {showNegative && (
                <div className="negative-drawer">
                    <div className="negative-chips">
                        {QUICK_NEGATIVE_CHIPS.map(chip => (
                            <button
                                key={chip}
                                type="button"
                                className={`negative-chip ${isChipActive(chip) ? 'active' : ''}`}
                                onClick={() => toggleNegativeChip(chip)}
                            >
                                <span>{chip}</span>
                                {isChipActive(chip) ? <X size={10} /> : <Plus size={10} />}
                            </button>
                        ))}
                    </div>

                    <textarea
                        className="negative-textarea"
                        placeholder="Elements, artifacts, and styles to avoid (e.g. watermark, distortion)…"
                        value={negativePrompt}
                        onChange={(e) => setNegativePrompt(e.target.value)}
                        rows={2}
                    />
                </div>
            )}
        </div>
    );
}
