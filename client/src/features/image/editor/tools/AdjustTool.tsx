import React, { useState } from 'react';
import { FiSliders } from 'react-icons/fi';
import { 
  Sun, Contrast, Droplets, Thermometer, Wand2, RotateCcw, Aperture, 
  SunDim, Moon, Palette, Circle, CircleDot, Eye, Sparkles, Triangle, 
  CloudFog, Focus, Hash, Ghost, Pipette, ChevronDown, ChevronRight 
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './AdjustTool.css';

const SECTIONS = [
  {
    title: 'Light',
    controls: [
      ['exposure', 'Exposure', -100, 100, Aperture],
      ['brightness', 'Brightness', -100, 100, Sun],
      ['contrast', 'Contrast', -100, 100, Contrast],
      ['highlights', 'Highlights', -100, 100, SunDim],
      ['shadows', 'Shadows', -100, 100, Moon],
      ['whites', 'Whites', -100, 100, Circle],
      ['blacks', 'Blacks', -100, 100, CircleDot],
    ]
  },
  {
    title: 'Color',
    controls: [
      ['saturation', 'Saturation', -100, 100, Droplets],
      ['vibrance', 'Vibrance', -100, 100, Sparkles],
      ['warmth', 'Warmth', -100, 100, Thermometer],
      ['tint', 'Tint', -100, 100, Palette],
      ['hue', 'Hue', -100, 100, Pipette],
    ]
  },
  {
    title: 'Effects & Detail',
    controls: [
      ['clarity', 'Clarity', -100, 100, Eye],
      ['sharpness', 'Sharpness', 0, 100, Triangle],
      ['dehaze', 'Dehaze', -100, 100, CloudFog],
      ['vignette', 'Vignette', 0, 100, Focus],
      ['grain', 'Grain', 0, 100, Hash],
      ['fade', 'Fade', 0, 100, Ghost],
    ]
  }
];

export default function AdjustTool({ onAutoAdjust }: any) {
  const adjustments = useEditorStore((state) => state.adjustments);
  const loading = useEditorStore((state) => state.loading);
  const setAdjustment = useEditorStore((state) => state.setAdjustment);
  const resetAdjustments = useEditorStore((state) => state.resetAdjustments);

  const [expandedSection, setExpandedSection] = useState('Light');

  const toggleSection = (title: any, e: any) => {
    setExpandedSection(prev => {
      const isOpening = prev !== title;
      if (isOpening && e && e.currentTarget) {
        const sectionEl = e.currentTarget.parentElement;
        setTimeout(() => {
          sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
      }
      return isOpening ? title : null;
    });
  };

  return (
    <aside className="image-editor-side-panel" aria-label="Adjustment tools">
      <div className="panel-heading panel-heading-with-actions">
        <div style={{ display: 'grid', gap: '6px' }}>
          <span><FiSliders size={16} /> Adjust</span>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button 
            type="button" 
            className="panel-reset-btn"
            onClick={onAutoAdjust} 
            disabled={loading}
            title="Auto Adjust (AI)"
            style={{ color: '#0ea5e9', background: '#f0f9ff', opacity: loading ? 0.5 : 1 }}
          >
            <Wand2 size={15} strokeWidth={2.5} />
          </button>
          <button 
            type="button" 
            className="panel-reset-btn"
            onClick={resetAdjustments} 
            disabled={loading}
            title="Reset adjustments"
          >
            <RotateCcw size={15} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="adjust-sections-container" style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '4px 0 0', paddingRight: '4px', paddingBottom: '24px' }}>
        {SECTIONS.map((section) => (
          <div key={section.title} className="adjust-section">
            <button 
              className="adjust-section-btn" 
              onClick={(e) => toggleSection(section.title, e)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: expandedSection === section.title ? '#f1f5f9' : 'transparent',
                border: 'none',
                padding: '8px 12px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '13px',
                color: '#1e293b',
                transition: 'all 0.2s ease'
              }}
            >
              {section.title}
              {expandedSection === section.title ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            
            {expandedSection === section.title && (
              <div className="adjust-controls-container" style={{ padding: '4px 8px 12px' }}>
                {section.controls.map(([key, label, min, max, Icon]: any) => (
                  <label 
                    key={key} 
                    className="adjust-control"
                    onDoubleClick={() => setAdjustment(key, 0)}
                    title="Double-click to reset"
                  >
                    <div className="adjust-control-header">
                      <span className="adjust-control-label" style={{ fontWeight: 500, color: '#334155', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {Icon && <Icon size={14} />}
                        {label}
                      </span>
                      <span className="adjust-control-value" style={{ fontWeight: 500, color: '#64748b', fontSize: '12px' }}>
                        {(adjustments as Record<string, any>)[key] || 0}{(key === 'warmth' || key === 'tint' || key === 'hue') ? '' : '%'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={(adjustments as Record<string, any>)[key] || 0}
                      onChange={(event) => setAdjustment(key, event.target.value)}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

    </aside>
  );
}
