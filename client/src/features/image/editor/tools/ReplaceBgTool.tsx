import React from 'react';
import { Wand, Sparkles, Image as ImageIcon, Palette, Focus, Check } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './ReplaceBgTool.css';

const SCENE_PRESETS = [
  { label: 'Studio Minimal', prompt: 'clean minimalist photo studio backdrop, soft diffused lighting, subtle shadow' },
  { label: 'Cyberpunk Neon', prompt: 'futuristic cyberpunk city street at night, neon reflections, moody atmospheric fog' },
  { label: 'Cozy Cafe', prompt: 'warm aesthetic coffee shop background, blurred wooden furniture, morning golden sunlight' },
  { label: 'Lush Garden', prompt: 'vibrant botanical garden, tropical green leaves, beautiful soft sunlight bokeh' },
  { label: 'Luxury Loft', prompt: 'modern luxury penthouse interior, concrete wall, floor-to-ceiling windows, city skyline' }
];

const COLOR_SWATCHES = [
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Light Gray', hex: '#E2E8F0' },
  { name: 'Dark Slate', hex: '#0F172A' },
  { name: 'Warm Cream', hex: '#FAF5EF' },
  { name: 'Soft Blue', hex: '#E0F2FE' },
  { name: 'Pastel Sage', hex: '#DCFCE7' },
  { name: 'Muted Rose', hex: '#FFE4E6' },
  { name: 'Deep Navy', hex: '#1E293B' },
  { name: 'Vibrant Amber', hex: '#F59E0B' },
  { name: 'Studio Black', hex: '#000000' }
];

export default function ReplaceBgTool({ onRemoveBg, onReplaceBg, onColorBg, onBlurBg }: any) {
  const loading = useEditorStore((state) => state.loading);
  const bgSubMode = useEditorStore((state) => state.bgSubMode);
  const bgPrompt = useEditorStore((state) => state.bgPrompt);
  const bgColor = useEditorStore((state) => state.bgColor);
  const bgBlur = useEditorStore((state) => state.bgBlur);
  const setBgSubMode = useEditorStore((state) => state.setBgSubMode);
  const setBgPrompt = useEditorStore((state) => state.setBgPrompt);
  const setBgColor = useEditorStore((state) => state.setBgColor);
  const setBgBlur = useEditorStore((state) => state.setBgBlur);

  return (
    <aside className="image-editor-side-panel" aria-label="Background studio tools">
      <div className="panel-heading">
        <span>
          <Wand size={17} strokeWidth={2.5} /> Background Studio
        </span>
        <small>Remove, generate AI environments, apply solid backdrops, or add bokeh blur.</small>
      </div>

      <div className="bg-studio-tabs">
        <button
          type="button"
          className={`bg-studio-tab-btn ${bgSubMode === 'remove' ? 'active' : ''}`}
          onClick={() => setBgSubMode('remove')}
        >
          <Wand size={14} /> Remove
        </button>
        <button
          type="button"
          className={`bg-studio-tab-btn ${bgSubMode === 'replace' ? 'active' : ''}`}
          onClick={() => setBgSubMode('replace')}
        >
          <Sparkles size={14} /> AI Scene
        </button>
        <button
          type="button"
          className={`bg-studio-tab-btn ${bgSubMode === 'color' ? 'active' : ''}`}
          onClick={() => setBgSubMode('color')}
        >
          <Palette size={14} /> Color
        </button>
        <button
          type="button"
          className={`bg-studio-tab-btn ${bgSubMode === 'blur' ? 'active' : ''}`}
          onClick={() => setBgSubMode('blur')}
        >
          <Focus size={14} /> Bokeh
        </button>
      </div>

      {bgSubMode === 'remove' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Feature</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#0284c7', background: '#e0f2fe', padding: '2px 8px', borderRadius: '6px' }}>
                Transparent PNG Cutout
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Cost</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Sparkles size={13} color="#f59e0b" /> 8 Credits
              </span>
            </div>
          </div>
          <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: 1.45 }}>
            Isolate the main subject with hair-level precision and feathering, producing a transparent alpha background.
          </p>
        </div>
      )}

      {bgSubMode === 'replace' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '4px' }}>
              AI Environment Prompt
            </label>
            <textarea
              className="style-prompt-input"
              value={bgPrompt}
              onChange={(e) => setBgPrompt(e.target.value)}
              placeholder="Describe the new background environment..."
              disabled={loading}
              rows={3}
            />
          </div>

          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Quick Scene Presets
            </label>
            <div className="bg-scene-chips">
              {SCENE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="bg-scene-chip"
                  onClick={() => setBgPrompt(preset.prompt)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Cost</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={13} color="#f59e0b" /> 10 Credits
            </span>
          </div>
        </div>
      )}

      {bgSubMode === 'color' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Studio Color Presets
            </label>
            <div className="bg-color-palette">
              {COLOR_SWATCHES.map((swatch) => {
                const isSelected = bgColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    className={`bg-color-swatch ${isSelected ? 'active' : ''}`}
                    style={{ background: swatch.hex }}
                    onClick={() => setBgColor(swatch.hex)}
                    title={swatch.name}
                  >
                    {isSelected && (
                      <Check
                        size={14}
                        color={['#FFFFFF', '#FAF5EF', '#E0F2FE', '#DCFCE7', '#FFE4E6', '#E2E8F0'].includes(swatch.hex) ? '#0f172a' : '#ffffff'}
                        style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              style={{ width: '28px', height: '28px', border: 'none', borderRadius: '4px', cursor: 'pointer', padding: 0 }}
            />
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>Custom Hex:</span>
            <input
              type="text"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              style={{ fontSize: '12px', padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: '4px', width: '80px', textTransform: 'uppercase' }}
            />
          </div>
        </div>
      )}

      {bgSubMode === 'blur' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="style-strength-container">
            <div className="style-strength-header">
              <span>Bokeh Blur Strength</span>
              <span className="style-strength-value">{bgBlur}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={bgBlur}
              onChange={(e) => setBgBlur(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#0284c7' }}
              disabled={loading}
            />
          </div>
          <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: 1.45 }}>
            Adds realistic depth-of-field lens blur to background elements, creating a professional DSLR portrait effect.
          </p>
        </div>
      )}

      <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
        <button
          type="button"
          className="editor-primary-btn"
          onClick={() => {
            if (bgSubMode === 'remove') onRemoveBg();
            else if (bgSubMode === 'replace') onReplaceBg();
            else if (bgSubMode === 'color') onColorBg();
            else if (bgSubMode === 'blur') onBlurBg();
          }}
          disabled={loading || (bgSubMode === 'replace' && !bgPrompt.trim())}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            color: 'white',
            fontWeight: 600,
            fontSize: '14px',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)',
            transition: 'all 0.2s ease'
          }}
        >
          {loading ? (
            'Processing Background...'
          ) : (
            <>
              <Wand size={16} />
              {bgSubMode === 'remove' && 'Remove Background'}
              {bgSubMode === 'replace' && 'Generate & Replace BG'}
              {bgSubMode === 'color' && 'Apply Color Backdrop'}
              {bgSubMode === 'blur' && 'Apply Bokeh Blur'}
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
