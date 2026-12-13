import React, { useState } from 'react';
import {
  Scaling,
  Sparkles,
  User,
  Building2,
  Trees,
  Gamepad2,
  Palette,
  Sliders,
  ChevronDown,
  ChevronUp,
  Wand2
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './UpscaleTool.css';

const ENGINES = [
  { id: 'automatic', label: 'Universal', icon: Wand2, desc: 'Balanced for all images' },
  { id: 'portrait', label: 'Portraits & Skin', icon: User, desc: 'Pores, fine hair, realistic skin' },
  { id: 'architecture', label: 'Architecture', icon: Building2, desc: 'Crisp geometry, glass, interior' },
  { id: 'nature', label: 'Nature & Sky', icon: Trees, desc: 'Foliage, water ripples, landscapes' },
  { id: 'cgi_3d', label: '3D & CGI', icon: Gamepad2, desc: 'Hard surfaces, speculars, renders' },
  { id: 'anime', label: 'Anime & Art', icon: Palette, desc: 'Clean vector lines, illustrations' },
];

const PROMPT_SUGGESTIONS = [
  'cinematic 8k photo, fine skin pores, hyper-detailed',
  'intricate fabric weave, wool texture, natural lighting',
  'sharp architectural materials, marble and reflections',
  'lush foliage, ultra-sharp leaves, soft morning sun',
];

const getCreativityLabel = (val: any) => {
  if (val <= 20) return { text: 'Subtle', desc: 'Noise removal & crisp sharpening' };
  if (val <= 45) return { text: 'Balanced', desc: 'Natural texture synthesis' };
  if (val <= 75) return { text: 'Creative', desc: 'Deep generative details' };
  return { text: 'High Hallucination', desc: 'Extreme micro-detail synthesis' };
};

const getResemblanceLabel = (val: any) => {
  if (val >= 80) return 'Strict 1:1 Preservation';
  if (val >= 50) return 'High Fidelity';
  return 'Flexible (Artistic Freedom)';
};

export default function UpscaleTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);
  const upscaleScale = useEditorStore((state) => state.upscaleScale);
  const setUpscaleScale = useEditorStore((state) => state.setUpscaleScale);
  const creativity = useEditorStore((state) => state.creativity);
  const setCreativity = useEditorStore((state) => state.setCreativity);
  const resemblance = useEditorStore((state) => state.resemblance);
  const setResemblance = useEditorStore((state) => state.setResemblance);
  const upscalePrompt = useEditorStore((state) => state.upscalePrompt);
  const setUpscalePrompt = useEditorStore((state) => state.setUpscalePrompt);
  const upscaleEngine = useEditorStore((state) => state.upscaleEngine);
  const setUpscaleEngine = useEditorStore((state) => state.setUpscaleEngine);
  const hdrStrength = useEditorStore((state) => state.hdrStrength);
  const setHdrStrength = useEditorStore((state) => state.setHdrStrength);
  const fractality = useEditorStore((state) => state.fractality);
  const setFractality = useEditorStore((state) => state.setFractality);

  const [showAdvanced, setShowAdvanced] = useState(false);

  const creativityInfo = getCreativityLabel(creativity);

  return (
    <aside className="image-editor-side-panel magnifica-upscale-panel" aria-label="Magnific AI Upscaler">
      <div className="panel-heading">
        <span>
          <Scaling size={17} strokeWidth={2.5} /> Magnific Upscale & Detailer
        </span>
        <small>Hallucinate hyper-realistic micro-details and textures up to 8K.</small>
      </div>

      {/* Scale Factor Selector */}
      <div className="magnifica-section">
        <div className="magnifica-label-row">
          <label className="magnifica-label">Target Resolution Scale</label>
          <span className="magnifica-value-badge">{upscaleScale}x</span>
        </div>
        <div className="scale-options">
          {[2, 4, 8].map((scale) => (
            <button
              key={scale}
              type="button"
              className={upscaleScale === scale ? 'active' : ''}
              onClick={() => setUpscaleScale(scale)}
            >
              {scale}x
            </button>
          ))}
        </div>
      </div>

      {/* Engine Selection */}
      <div className="magnifica-section">
        <label className="magnifica-label">Engine Preset</label>
        <div className="magnifica-engine-grid">
          {ENGINES.map((eng) => {
            const Icon = eng.icon;
            const isSelected = upscaleEngine === eng.id;
            return (
              <button
                key={eng.id}
                type="button"
                className={`magnifica-engine-card ${isSelected ? 'active' : ''}`}
                onClick={() => setUpscaleEngine(eng.id)}
                title={eng.desc}
              >
                <Icon size={15} strokeWidth={2} />
                <span className="engine-name">{eng.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Creativity / Hallucination Slider */}
      <div className="magnifica-section">
        <div className="magnifica-label-row">
          <label className="magnifica-label">Creativity (Hallucination)</label>
          <span className="magnifica-pill-badge">{creativityInfo.text} ({creativity}%)</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={creativity}
          onChange={(e) => setCreativity(e.target.value)}
          className="magnifica-slider"
        />
        <div className="slider-hint">{creativityInfo.desc}</div>
      </div>

      {/* Resemblance / Fidelity Slider */}
      <div className="magnifica-section">
        <div className="magnifica-label-row">
          <label className="magnifica-label">Resemblance (Fidelity)</label>
          <span className="magnifica-val-text">{resemblance}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={resemblance}
          onChange={(e) => setResemblance(e.target.value)}
          className="magnifica-slider"
        />
        <div className="slider-hint">{getResemblanceLabel(resemblance)}</div>
      </div>

      {/* Prompt Guidance Textarea */}
      <div className="magnifica-section">
        <label className="magnifica-label">Prompt Guidance (Optional)</label>
        <textarea
          rows={2}
          value={upscalePrompt}
          onChange={(e) => setUpscalePrompt(e.target.value)}
          placeholder="e.g. wool texture, fine pores, sunset rim light..."
          className="magnifica-textarea"
        />
        <div className="prompt-suggestions">
          {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
            <button
              key={idx}
              type="button"
              className="suggestion-tag"
              onClick={() => setUpscalePrompt(suggestion)}
            >
              + {suggestion.slice(0, 22)}...
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Collapsible */}
      <div className="magnifica-section advanced-toggle-section">
        <button
          type="button"
          className="advanced-toggle-btn"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          <Sliders size={13} />
          <span>Advanced (HDR & Fractality)</span>
          {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {showAdvanced && (
          <div className="advanced-options-drawer">
            <div className="drawer-item">
              <div className="magnifica-label-row">
                <span className="drawer-label">HDR / Micro-Contrast</span>
                <span className="drawer-val">{hdrStrength > 0 ? `+${hdrStrength}` : hdrStrength}</span>
              </div>
              <input
                type="range"
                min="-50"
                max="50"
                step="5"
                value={hdrStrength}
                onChange={(e) => setHdrStrength(e.target.value)}
                className="magnifica-slider"
              />
            </div>

            <div className="drawer-item">
              <div className="magnifica-label-row">
                <span className="drawer-label">Fractality (Detail Density)</span>
                <span className="drawer-val">{fractality}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={fractality}
                onChange={(e) => setFractality(e.target.value)}
                className="magnifica-slider"
              />
            </div>
          </div>
        )}
      </div>

      {/* Apply Button */}
      <button
        type="button"
        className="editor-primary-btn magnifica-action-btn"
        onClick={onApply}
        disabled={loading}
      >
        <Sparkles size={16} />
        {loading ? `Enhancing (${upscaleScale}x)...` : `Magnific Upscale (${upscaleScale}x)`}
      </button>
    </aside>
  );
}
