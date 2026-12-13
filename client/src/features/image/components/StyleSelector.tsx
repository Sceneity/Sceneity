import React from 'react';
import { useImageStore } from '../hooks/useImageStore';
import { STYLE_CHIPS } from '../constants/promptInspirations';
import { 
    Sparkles, Camera, Tv, Film, Box, Zap, Palette, 
    Flame, Paintbrush, Gamepad2, LayoutGrid, Image as ImageIcon 
} from 'lucide-react';

const LUCIDE_ICONS = {
    none: <Sparkles size={14} />,
    photorealistic: <Camera size={14} />,
    anime: <Tv size={14} />,
    cinematic: <Film size={14} />,
    '3d-render': <Box size={14} />,
    cyberpunk: <Zap size={14} />,
    watercolor: <Palette size={14} />,
    fantasy: <Flame size={14} />,
    'digital-art': <Paintbrush size={14} />,
    'pixel-art': <Gamepad2 size={14} />,
    minimalist: <LayoutGrid size={14} />,
    vintage: <ImageIcon size={14} />
};

const StyleSelector = () => {
    const { selectedStyle, setSelectedStyle } = useImageStore();

    return (
        <div className="controls-section style-selector-section">
            <div className="section-label-row">
                <span className="controls-label">
                    <Sparkles size={13} className="label-icon" />
                    Style & Aesthetic
                </span>
                {selectedStyle !== 'none' && (
                    <button
                        type="button"
                        className="reset-style-btn"
                        onClick={() => setSelectedStyle('none')}
                    >
                        Reset
                    </button>
                )}
            </div>

            <div className="style-chips-scroll" role="radiogroup" aria-label="Style selection">
                {STYLE_CHIPS.map((chip) => {
                    const isSelected = selectedStyle === chip.id;
                    const chipIcon = (LUCIDE_ICONS as Record<string, any>)[chip.id] || <Sparkles size={14} />;

                    return (
                        <button
                            key={chip.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`style-chip-pill ${isSelected ? 'active' : ''}`}
                            onClick={() => setSelectedStyle(chip.id)}
                            title={chip.label}
                        >
                            <span className="chip-icon">{chipIcon}</span>
                            <span className="chip-name">{chip.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default React.memo(StyleSelector);
