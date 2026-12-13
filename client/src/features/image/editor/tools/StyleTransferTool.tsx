import React, { useEffect } from 'react';
import { Wand2, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './StyleTransferTool.css';

const STYLE_PRESETS = [
  {
    id: 'anime',
    name: 'Anime',
    prompt: 'modern anime style, Makoto Shinkai aesthetic, vibrant luminous colors, detailed clean line art, studio anime quality'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    prompt: 'cyberpunk aesthetic, neon lighting, dark moody atmosphere, holographic reflections, futuristic city vibe, cinematic glow'
  },
  {
    id: 'pixar',
    name: '3D Pixar',
    prompt: 'Pixar 3D animation style, Disney render, expressive lighting, soft clay textures, cinema 4D octanerender, cute stylized'
  },
  {
    id: 'oil-painting',
    name: 'Oil Painting',
    prompt: 'masterpiece oil painting, classical impressionism, expressive textured brush strokes, rich impasto canvas'
  },
  {
    id: 'sketch',
    name: 'Pencil Sketch',
    prompt: 'detailed graphite pencil sketch, fine charcoal cross-hatching, architectural drawing, monochrome shading'
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    prompt: '35mm cinematic movie frame, anamorphic lens, shallow depth of field, blockbuster color grading, dramatic chiaroscuro'
  },
  {
    id: 'vintage-comic',
    name: 'Vintage Comic',
    prompt: 'retro pop art comic book style, half-tone Ben-Day dots, bold inked contours, 1960s vintage graphic novel'
  },
  {
    id: 'fantasy',
    name: 'Epic Fantasy',
    prompt: 'epic fantasy concept art, ethereal glow, magical environment, intricate details, highly detailed, trending on Artstation'
  },
  {
    id: 'custom',
    name: 'Custom',
    prompt: ''
  }
];

export default function StyleTransferTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);
  const aiAction = useEditorStore((state) => state.aiAction);
  const stylePrompt = useEditorStore((state) => state.stylePrompt);
  const styleStrength = useEditorStore((state) => state.styleStrength);
  const selectedStylePreset = useEditorStore((state) => state.selectedStylePreset);
  const setStylePrompt = useEditorStore((state) => state.setStylePrompt);
  const setStyleStrength = useEditorStore((state) => state.setStyleStrength);
  const setSelectedStylePreset = useEditorStore((state) => state.setSelectedStylePreset);

  const isStyling = loading && aiAction === 'style-transfer';

  // Initialize with preset prompt if empty
  useEffect(() => {
    if (!stylePrompt) {
      const active = STYLE_PRESETS.find(p => p.id === selectedStylePreset) || STYLE_PRESETS[0];
      if (active && active.prompt) {
        setStylePrompt(active.prompt);
      }
    }
  }, [selectedStylePreset, setStylePrompt, stylePrompt]);

  const handleSelectPreset = (preset: any) => {
    setSelectedStylePreset(preset.id);
    if (preset.id !== 'custom') {
      setStylePrompt(preset.prompt);
    }
  };

  return (
    <aside className="image-editor-side-panel" aria-label="Style transfer tool">
      <div className="panel-heading">
        <span>
          <Wand2 size={16} strokeWidth={2.2} /> Style Transfer
        </span>
        <small>Restyle your image into distinct genres while preserving composition.</small>
      </div>

      <div className="style-tool-body">
        {/* Style Preset Chips */}
        <div className="style-section">
          <label className="style-section-label">Choose Style</label>
          <div className="style-presets-simple-grid">
            {STYLE_PRESETS.map((preset) => {
              const isSelected = selectedStylePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`style-chip ${isSelected ? 'active' : ''}`}
                  onClick={() => handleSelectPreset(preset)}
                  disabled={loading}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Strength Slider */}
        <div className="style-section">
          <div className="style-slider-row">
            <span className="style-section-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <SlidersHorizontal size={12} /> Strength
            </span>
            <span className="style-slider-badge">{styleStrength}%</span>
          </div>
          <input
            type="range"
            min="10"
            max="100"
            step="5"
            value={styleStrength}
            onChange={(e) => setStyleStrength(Number(e.target.value))}
            className="style-range-slider"
            disabled={loading}
          />
        </div>

        {/* Prompt Input */}
        <div className="style-section">
          <label className="style-section-label">Prompt</label>
          <textarea
            className="style-simple-textarea"
            value={stylePrompt}
            onChange={(e) => setStylePrompt(e.target.value)}
            placeholder="Describe aesthetic or style..."
            disabled={loading}
            rows={3}
          />
        </div>

        {/* Cost info */}
        <div className="style-cost-row">
          <span>Cost</span>
          <span className="style-cost-val">
            <Sparkles size={12} color="#f59e0b" /> 10 credits
          </span>
        </div>
      </div>

      <div className="style-submit-container">
        <button
          type="button"
          className="style-apply-btn"
          onClick={onApply}
          disabled={loading || !stylePrompt.trim()}
        >
          {isStyling ? (
            'Styling Canvas...'
          ) : (
            <>
              <Wand2 size={15} /> Apply Style
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
