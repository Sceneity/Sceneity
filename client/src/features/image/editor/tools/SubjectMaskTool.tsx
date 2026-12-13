import React, { useState, useEffect } from 'react';
import {
  ScanFace,
  User,
  Scissors,
  Shirt,
  Image as ImageIcon,
  UserCheck,
  Crosshair,
  Sparkles,
  RotateCcw,
  Trash2,
  ChevronDown,
  ChevronUp,
  Paintbrush,
  Eraser,
  Sun
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './SubjectMaskTool.css';

const TARGETS = [
  { id: 'face', label: 'Face', icon: User },
  { id: 'hair', label: 'Hair', icon: Scissors },
  { id: 'clothing', label: 'Clothing', icon: Shirt },
  { id: 'background', label: 'Background', icon: ImageIcon },
  { id: 'subject', label: 'Subject', icon: UserCheck, full: true },
];

const COLORS = [
  { name: 'Pink', hex: '#ec4899' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Violet', hex: '#8b5cf6' },
];

export default function SubjectMaskTool({
  onSegment,
  onApplyInpaint,
  onApplyRelight,
}: any) {
  const image = useEditorStore((state) => state.image);
  const loading = useEditorStore((state) => state.loading);
  const aiAction = useEditorStore((state) => state.aiAction);
  const maskTarget = useEditorStore((state) => state.maskTarget || 'face');
  const setMaskTarget = useEditorStore((state) => state.setMaskTarget);
  const maskMode = useEditorStore((state) => state.maskMode || 'replace');
  const setMaskMode = useEditorStore((state) => state.setMaskMode);
  const maskColor = useEditorStore((state) => state.maskColor || '#ec4899');
  const setMaskColor = useEditorStore((state) => state.setMaskColor);
  const maskOpacity = useEditorStore((state) => state.maskOpacity ?? 0.6);
  const setMaskOpacity = useEditorStore((state) => state.setMaskOpacity);
  const maskPointMode = useEditorStore((state) => state.maskPointMode || false);
  const setMaskPointMode = useEditorStore((state) => state.setMaskPointMode);
  const brushSize = useEditorStore((state) => state.brushSize || 40);
  const setBrushSize = useEditorStore((state) => state.setBrushSize);
  const fillMode = useEditorStore((state) => state.fillMode || 'brush');
  const setFillMode = useEditorStore((state) => state.setFillMode);
  const setSelectedTool = useEditorStore((state) => state.setSelectedTool);

  const [activeSegmenting, setActiveSegmenting] = useState<any>(null);
  const [inpaintPrompt, setInpaintPrompt] = useState('');
  const [showRefine, setShowRefine] = useState(false);

  // Canvas click listener for point prompting
  useEffect(() => {
    const handlePointClick = (e: any) => {
      if (!maskPointMode) return;
      const { x, y } = e.detail || {};
      if (typeof x === 'number' && typeof y === 'number' && onSegment) {
        setActiveSegmenting('point');
        onSegment({
          target: 'point',
          points: [{ x, y, label: 1 }],
          mode: maskMode,
          color: maskColor,
        }).finally(() => {
          setActiveSegmenting(null);
        });
      }
    };

    window.addEventListener('image-editor-point-clicked', handlePointClick);
    return () => window.removeEventListener('image-editor-point-clicked', handlePointClick);
  }, [maskPointMode, maskMode, maskColor, onSegment]);

  const handleSelectTarget = async (catId: any) => {
    setMaskTarget(catId);
    if (!onSegment) return;
    setActiveSegmenting(catId);
    try {
      await onSegment({
        target: catId,
        mode: maskMode,
        color: maskColor,
      });
    } finally {
      setActiveSegmenting(null);
    }
  };

  const handleInvertMask = () => {
    window.dispatchEvent(new CustomEvent('image-editor-invert-mask', {
      detail: { color: maskColor }
    }));
  };

  const handleClearMask = () => {
    window.dispatchEvent(new CustomEvent('image-editor-clear-mask'));
  };

  const handleApplyFill = () => {
    if (!inpaintPrompt.trim() || !onApplyInpaint) return;
    onApplyInpaint(inpaintPrompt.trim());
  };

  const handleApplyErase = () => {
    if (!onApplyInpaint) return;
    onApplyInpaint('cleanly remove the selected masked subject and seamlessly blend background context');
  };

  const isSegmenting = Boolean(activeSegmenting || (loading && aiAction === 'segment'));
  const currentTargetObj = TARGETS.find((t) => t.id === maskTarget);

  return (
    <aside className="image-editor-side-panel" aria-label="Subject mask tool">
      {/* 1. Header */}
      <div className="panel-heading">
        <span>
          <ScanFace size={17} strokeWidth={2.5} /> Subject Mask
        </span>
        <small>Select face, hair, clothing, or background with one click.</small>
      </div>

      {/* 2. Mode Selector: Replace / Add / Subtract */}
      <div className="subject-mask-mode-pills">
        <button
          type="button"
          className={`subject-mask-mode-pill ${maskMode === 'replace' ? 'active' : ''}`}
          onClick={() => setMaskMode('replace')}
        >
          Replace
        </button>
        <button
          type="button"
          className={`subject-mask-mode-pill ${maskMode === 'add' ? 'active' : ''}`}
          onClick={() => setMaskMode('add')}
        >
          + Add
        </button>
        <button
          type="button"
          className={`subject-mask-mode-pill ${maskMode === 'subtract' ? 'active' : ''}`}
          onClick={() => setMaskMode('subtract')}
        >
          - Subtract
        </button>
      </div>

      {/* 3. Semantic Targets Card */}
      <div className="subject-mask-section-card">
        <div className="subject-mask-section-header">
          <label className="subject-mask-section-title">Target</label>
          {isSegmenting ? (
            <span className="subject-mask-status-badge is-busy">Segmenting...</span>
          ) : (
            <span className="subject-mask-status-badge">
              {TARGETS.find((t) => t.id === maskTarget)?.label || 'Select'}
            </span>
          )}
        </div>

        <div className="subject-mask-targets-grid">
          {TARGETS.map((t) => {
            const Icon = t.icon;
            const isSelected = maskTarget === t.id;
            const isBusy = activeSegmenting === t.id;

            return (
              <button
                key={t.id}
                type="button"
                className={`subject-target-btn ${t.full ? 'full-width' : ''} ${isSelected ? 'active' : ''}`}
                onClick={() => handleSelectTarget(t.id)}
                disabled={isSegmenting || !image}
                title={`Select ${t.label}`}
              >
                <div className="subject-target-icon-box">
                  <Icon size={13} />
                </div>
                <span className="subject-target-name">{t.label}</span>
                {isBusy && <span className="subject-target-spinner" />}
                {isSelected && !isBusy && <span className="subject-target-active-dot" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Quick Tools: Point Mode / Invert / Clear */}
      <div className="subject-mask-tools-row">
        <button
          type="button"
          className={`subject-mask-tool-btn ${maskPointMode ? 'active' : ''}`}
          onClick={() => setMaskPointMode(!maskPointMode)}
          title="Click point on canvas to segment"
        >
          <Crosshair size={12} /> Point
        </button>
        <button
          type="button"
          className="subject-mask-tool-btn"
          onClick={handleInvertMask}
          title="Invert current mask"
        >
          <RotateCcw size={12} /> Invert
        </button>
        <button
          type="button"
          className="subject-mask-tool-btn"
          onClick={handleClearMask}
          title="Clear active mask"
        >
          <Trash2 size={12} /> Clear
        </button>
      </div>

      {/* 5. Inpaint / Replace Prompt Input */}
      <div className="subject-mask-section-card">
        <label className="subject-mask-section-title">Modify Masked Area</label>
        <div className="subject-mask-input-wrap">
          <textarea
            value={inpaintPrompt}
            onChange={(e) => setInpaintPrompt(e.target.value)}
            placeholder="e.g. blonde wavy hair, leather jacket, sunset beach..."
            className="subject-mask-textarea"
            rows={2}
            disabled={loading}
          />
        </div>
      </div>

      {/* 6. Brush Refine Accordion (Optional) */}
      <div className="subject-mask-section-card" style={{ padding: '8px 14px' }}>
        <div
          className="subject-mask-refine-toggle"
          onClick={() => setShowRefine(!showRefine)}
        >
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#475569' }}>
            Refine & Overlay
          </span>
          {showRefine ? <ChevronUp size={14} color="#64748b" /> : <ChevronDown size={14} color="#64748b" />}
        </div>

        {showRefine && (
          <div className="subject-mask-refine-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Brush Mode</span>
              <div style={{ display: 'flex', gap: '3px' }}>
                <button
                  type="button"
                  onClick={() => setFillMode('brush')}
                  className={`subject-mask-mode-pill ${fillMode === 'brush' ? 'active' : ''}`}
                  style={{ padding: '3px 8px', fontSize: '10px' }}
                >
                  <Paintbrush size={10} /> Paint
                </button>
                <button
                  type="button"
                  onClick={() => setFillMode('eraser')}
                  className={`subject-mask-mode-pill ${fillMode === 'eraser' ? 'active' : ''}`}
                  style={{ padding: '3px 8px', fontSize: '10px' }}
                >
                  <Eraser size={10} /> Erase
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
                <span>Brush Size</span>
                <span style={{ fontWeight: 700, color: '#0f172a' }}>{brushSize}px</span>
              </div>
              <input
                type="range"
                min="8"
                max="160"
                value={brushSize}
                onChange={(e) => setBrushSize(e.target.value)}
                style={{ width: '100%', accentColor: maskColor }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', color: '#64748b' }}>Tint Color</span>
              <div className="subject-mask-swatches">
                {COLORS.map((col) => (
                  <button
                    key={col.hex}
                    type="button"
                    className={`subject-mask-swatch ${maskColor === col.hex ? 'active' : ''}`}
                    style={{ background: col.hex }}
                    onClick={() => setMaskColor(col.hex)}
                    title={col.name}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
                <span>Opacity</span>
                <span style={{ fontWeight: 700, color: '#0f172a' }}>{Math.round(maskOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.15"
                max="0.9"
                step="0.05"
                value={maskOpacity}
                onChange={(e) => setMaskOpacity(e.target.value)}
                style={{ width: '100%', accentColor: maskColor }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 7. Action Container: Properly positioned below */}
      <div className="subject-mask-action-container">
        {/* Primary Action Button */}
        <button
          type="button"
          className="editor-primary-btn subject-mask-proper-btn"
          onClick={inpaintPrompt.trim() ? handleApplyFill : () => handleSelectTarget(maskTarget)}
          disabled={loading || !image}
          title={inpaintPrompt.trim() ? 'Apply Generative Fill' : `Select ${currentTargetObj?.label || 'Subject'}`}
        >
          <Sparkles size={16} />
          <span>
            {loading && aiAction === 'inpaint'
              ? 'Filling...'
              : inpaintPrompt.trim()
              ? 'Apply Fill'
              : `Select ${currentTargetObj?.label || 'Subject'}`}
          </span>
        </button>

        {/* Secondary Quick Action Buttons */}
        <div className="subject-mask-secondary-row">
          <button
            type="button"
            className="subject-mask-secondary-btn danger"
            onClick={handleApplyErase}
            disabled={loading || !image}
            title="Erase masked object"
          >
            <Trash2 size={12} /> Erase
          </button>
          <button
            type="button"
            className="subject-mask-secondary-btn"
            onClick={() => setSelectedTool('relight')}
            title="Relight masked area"
          >
            <Sun size={12} color="#f59e0b" /> Relight
          </button>
        </div>
      </div>
    </aside>
  );
}
