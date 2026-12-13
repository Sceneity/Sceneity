import React, { useRef } from 'react';
import { useImageStore } from '../hooks/useImageStore';
import { useImageGenerate } from '../hooks/useImageGenerate';
import { RANDOM_PROMPTS, enhancePrompt } from '../constants/promptInspirations';
import { Sparkles, Dices, X, Ban, ChevronDown, ChevronUp } from 'lucide-react';

const COMMON_NEGATIVE_TAGS = [
    'blurry',
    'bad anatomy',
    'distorted face',
    'low resolution',
    'watermark',
    'extra limbs'
];

const PromptBox = () => {
    const {
        prompt, setPrompt,
        negativePrompt, setNegativePrompt,
        showNegative, setShowNegative,
        selectedStyle,
        styleReference,
        isEnhancingPrompt, setIsEnhancingPrompt
    } = useImageStore();
    const { handleDesign } = useImageGenerate();
    const promptRef = useRef<any>(null);

    const handleSurpriseMe = () => {
        const randomIndex = Math.floor(Math.random() * RANDOM_PROMPTS.length);
        const randomPrompt = RANDOM_PROMPTS[randomIndex] ?? '';
        setPrompt(randomPrompt);
        if (promptRef.current) {
            promptRef.current.focus();
        }
    };

    const handleEnhancePrompt = () => {
        if (!prompt.trim()) return;
        setIsEnhancingPrompt(true);
        try {
            const enriched = enhancePrompt(prompt, selectedStyle);
            setPrompt(enriched);
        } finally {
            setTimeout(() => setIsEnhancingPrompt(false), 300);
        }
    };

    const handleClearPrompt = () => {
        setPrompt('');
        if (promptRef.current) {
            promptRef.current.focus();
        }
    };

    const handleToggleNegativeTag = (tag: any) => {
        const current = (negativePrompt || '').trim();
        if (!current) {
            setNegativePrompt(tag);
            return;
        }
        const regex = new RegExp(`(^|,\\s*)${tag}(,\\s*|$)`, 'i');
        if (regex.test(current)) {
            const updated = current.replace(regex, (m, p1, p2) => (p1 && p2 ? ', ' : '')).trim().replace(/^,\s*|,\s*$/g, '');
            setNegativePrompt(updated);
        } else {
            setNegativePrompt(`${current}, ${tag}`);
        }
    };

    return (
        <div className="prompt-container">
            {/* Quick Actions Header */}
            <div className="prompt-actions-bar">
                <div className="prompt-actions-left">
                    <button
                        type="button"
                        className="prompt-action-pill"
                        onClick={handleSurpriseMe}
                        title="Generate creative prompt idea"
                    >
                        <Dices size={13} className="action-pill-icon" />
                        <span>Surprise Me</span>
                    </button>

                    <button
                        type="button"
                        className={`prompt-action-pill ${isEnhancingPrompt ? 'is-loading' : ''}`}
                        onClick={handleEnhancePrompt}
                        disabled={!prompt.trim() || isEnhancingPrompt}
                        title="Enrich prompt with details and lighting"
                    >
                        <Sparkles size={13} className="action-pill-icon" />
                        <span>Enhance</span>
                    </button>
                </div>

                {prompt && (
                    <button
                        type="button"
                        className="prompt-clear-btn"
                        onClick={handleClearPrompt}
                        title="Clear prompt"
                        aria-label="Clear prompt"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            {/* Main Prompt Textarea */}
            <div className="prompt-box">
                <textarea
                    ref={promptRef}
                    className="prompt-textarea"
                    placeholder={styleReference
                        ? 'Describe a new image to create in this style...'
                        : 'Describe what you want to create (or click Surprise Me for ideas)...'}
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            handleDesign();
                        }
                    }}
                    rows={3}
                />
            </div>

            {/* Negative Prompt Collapsible Toggle */}
            <div className="negative-prompt-wrapper">
                <button
                    type="button"
                    className="negative-prompt-toggle"
                    onClick={() => setShowNegative(!showNegative)}
                    aria-expanded={showNegative}
                >
                    <span className="negative-toggle-label">
                        <Ban size={12} className="negative-icon" />
                        Negative Prompt (Avoid)
                        {negativePrompt && <span className="negative-badge">Active</span>}
                    </span>
                    <span className="negative-toggle-chevron">
                        {showNegative ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </span>
                </button>

                {showNegative && (
                    <div className="negative-prompt-body">
                        <input
                            type="text"
                            className="negative-input"
                            placeholder="Things to exclude (e.g. blurry, watermark, extra limbs)..."
                            value={negativePrompt}
                            onChange={(e) => setNegativePrompt(e.target.value)}
                            aria-label="Negative prompt text"
                        />
                        <div className="negative-tags-row">
                            {COMMON_NEGATIVE_TAGS.map((tag) => {
                                const isAdded = (negativePrompt || '').toLowerCase().includes(tag);
                                return (
                                    <button
                                        key={tag}
                                        type="button"
                                        className={`negative-tag-pill ${isAdded ? 'active' : ''}`}
                                        onClick={() => handleToggleNegativeTag(tag)}
                                    >
                                        {isAdded ? `✕ ${tag}` : `+ ${tag}`}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(PromptBox);
