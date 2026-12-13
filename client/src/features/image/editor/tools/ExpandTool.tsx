import React from 'react';
import { Expand, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Maximize } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './AdjustTool.css';
import './ExpandTool.css';

export default function ExpandTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);
  const expandPrompt = useEditorStore((state) => state.expandPrompt);
  const expandPadding = useEditorStore((state) => state.expandPadding);
  const setExpandPrompt = useEditorStore((state) => state.setExpandPrompt);
  const setExpandPadding = useEditorStore((state) => state.setExpandPadding);

  const PADDING_MAX = 512;

  const presets = [
    { label: 'Left', icon: ArrowLeft, pad: { left: 256, right: 0, top: 0, bottom: 0 } },
    { label: 'Right', icon: ArrowRight, pad: { left: 0, right: 256, top: 0, bottom: 0 } },
    { label: 'Top', icon: ArrowUp, pad: { left: 0, right: 0, top: 256, bottom: 0 } },
    { label: 'Bottom', icon: ArrowDown, pad: { left: 0, right: 0, top: 0, bottom: 256 } },
    { label: 'All Sides', icon: Maximize, pad: { left: 256, right: 256, top: 256, bottom: 256 } }
  ];

  const applyPreset = (pad: any) => {
    setExpandPadding('left', pad.left);
    setExpandPadding('right', pad.right);
    setExpandPadding('top', pad.top);
    setExpandPadding('bottom', pad.bottom);
  };

  const isPresetActive = (pad: any) => {
    return (
      expandPadding.left === pad.left &&
      expandPadding.right === pad.right &&
      expandPadding.top === pad.top &&
      expandPadding.bottom === pad.bottom
    );
  };

  const isApplyDisabled = 
    expandPadding.left === 0 && 
    expandPadding.right === 0 && 
    expandPadding.top === 0 && 
    expandPadding.bottom === 0;

  return (
    <aside className="image-editor-side-panel" aria-label="Expand tools">
      <div className="panel-heading">
        <span><Expand size={16} strokeWidth={2.5} /> Expand (Outpaint)</span>
        <small>Intelligently extend the canvas in any direction.</small>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '12px' }}>
        <div>
          <label className="expand-label">Presets</label>
          <div className="expand-presets">
            {presets.map((preset) => {
              const Icon = preset.icon;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.pad)}
                  className={isPresetActive(preset.pad) ? 'active' : ''}
                >
                  <Icon size={16} /> {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="expand-label">Custom Padding (px)</label>
          <div className="adjust-controls-container" style={{ margin: 0 }}>
            {(['left', 'right', 'top', 'bottom'] as const).map((side) => {
              const value = expandPadding[side];
              return (
                <label key={side} className="adjust-control" style={{ padding: '4px' }}>
                  <div className="adjust-control-header">
                    <span className="adjust-control-label" style={{ textTransform: 'capitalize' }}>
                      {side === 'top' && <ArrowUp size={14} />}
                      {side === 'bottom' && <ArrowDown size={14} />}
                      {side === 'left' && <ArrowLeft size={14} />}
                      {side === 'right' && <ArrowRight size={14} />}
                      {side}
                    </span>
                    <span className="adjust-control-value">{value}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={PADDING_MAX}
                    value={value}
                    onChange={(e) => setExpandPadding(side, parseInt(e.target.value, 10))}
                  />
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="expand-label">Prompt (Optional)</label>
          <textarea
            className="expand-prompt-textarea"
            value={expandPrompt}
            onChange={(e) => setExpandPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!loading && !isApplyDisabled) {
                  onApply();
                }
              }
            }}
            placeholder="Describe the expanded area..."
            disabled={loading}
          />
        </div>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
        <button 
          type="button" 
          className="editor-primary-btn" 
          onClick={onApply} 
          disabled={loading || isApplyDisabled}
        >
          {loading ? 'Expanding...' : 'Apply Expansion'}
        </button>
      </div>
    </aside>
  );
}
