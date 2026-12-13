import React from 'react';
import { useImageStore } from '../hooks/useImageStore';
import { Settings, ChevronDown, ChevronUp } from 'lucide-react';

const AdvancedSettings = () => {
    const {
        promptStrength, setPromptStrength,
        isAdvancedOpen, setIsAdvancedOpen
    } = useImageStore();

    return (
        <div className="controls-section advanced-settings-section">
            <button
                type="button"
                className="collapsible-section-header"
                onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                aria-expanded={isAdvancedOpen}
            >
                <span className="controls-label">
                    <Settings size={13} className="label-icon" />
                    Advanced Controls
                </span>
                <span className="collapsible-toggle-icon">
                    {isAdvancedOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
            </button>

            {isAdvancedOpen && (
                <div className="advanced-settings-content">
                    {/* Prompt Adherence / Strength */}
                    <div className="setting-row">
                        <div className="setting-header">
                            <span className="setting-name">Prompt Adherence</span>
                            <span className="setting-value">{promptStrength}%</span>
                        </div>
                        <input
                            type="range"
                            min="10"
                            max="100"
                            step="5"
                            value={promptStrength}
                            onChange={(e) => setPromptStrength(Number(e.target.value))}
                            className="advanced-slider"
                            aria-label="Prompt adherence strength"
                        />
                        <div className="setting-hints">
                            <span>Creative (10%)</span>
                            <span>Strict (100%)</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(AdvancedSettings);
