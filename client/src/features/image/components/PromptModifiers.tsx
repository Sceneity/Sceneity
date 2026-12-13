import React, { useState } from 'react';
import { useImageStore } from '../hooks/useImageStore';
import { PROMPT_MODIFIERS } from '../constants/promptInspirations';
import { SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';

const PromptModifiers = () => {
    const { prompt, togglePromptModifier } = useImageStore();
    const [isExpanded, setIsExpanded] = useState(false);
    const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);

    const currentCategory = PROMPT_MODIFIERS[activeCategoryIndex] || PROMPT_MODIFIERS[0];
    const normalizedPrompt = (prompt || '').toLowerCase();

    return (
        <div className="controls-section prompt-modifiers-section">
            <button
                type="button"
                className="collapsible-section-header"
                onClick={() => setIsExpanded(!isExpanded)}
                aria-expanded={isExpanded}
            >
                <span className="controls-label">
                    <SlidersHorizontal size={13} className="label-icon" />
                    Creative Modifiers
                </span>
                <span className="collapsible-toggle-icon">
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
            </button>

            {isExpanded && (
                <div className="prompt-modifiers-content">
                    <div className="modifiers-tabs" role="tablist">
                        {PROMPT_MODIFIERS.map((cat, idx) => (
                            <button
                                key={cat.category}
                                type="button"
                                role="tab"
                                aria-selected={activeCategoryIndex === idx}
                                className={`modifier-category-tab ${activeCategoryIndex === idx ? 'active' : ''}`}
                                onClick={() => setActiveCategoryIndex(idx)}
                            >
                                {cat.category}
                            </button>
                        ))}
                    </div>

                    <div className="modifiers-chips-grid">
                        {(currentCategory?.options || []).map((opt) => {
                            const isIncluded = normalizedPrompt.includes(opt.value.toLowerCase()) ||
                                normalizedPrompt.includes(opt.label.toLowerCase());

                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    className={`modifier-chip-btn ${isIncluded ? 'active' : ''}`}
                                    onClick={() => togglePromptModifier(opt.value)}
                                    title={`Click to ${isIncluded ? 'remove from' : 'add to'} prompt`}
                                >
                                    <span className="modifier-chip-indicator">{isIncluded ? '✓' : '+'}</span>
                                    <span className="modifier-chip-text">{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(PromptModifiers);
