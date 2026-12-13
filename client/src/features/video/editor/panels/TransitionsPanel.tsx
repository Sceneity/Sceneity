import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, ChevronDown, Blend, Square, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, 
  MoveLeft, MoveRight, ChevronsLeft, ChevronsRight, ZoomIn, ZoomOut, 
  Wind, Sparkles, SunMedium, Zap, RotateCw, Aperture, ArrowRightLeft, Trash2 
} from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const ICON_MAP = {
  Blend, Square, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, 
  MoveLeft, MoveRight, ChevronsLeft, ChevronsRight, 
  ZoomIn, ZoomOut, Wind, Sparkles, SunMedium, Zap, 
  RotateCw, Aperture
};

const TRANSITION_CATEGORIES = [
  {
    id: 'classic',
    label: 'Classic',
    transitions: [
      { id: 'fade', label: 'Cross Dissolve', icon: 'Blend' },
      { id: 'dip_black', label: 'Dip to Black', icon: 'Square' },
      { id: 'dip_white', label: 'Dip to White', icon: 'Square' },
    ]
  },
  {
    id: 'motion',
    label: 'Motion',
    transitions: [
      { id: 'wipe_left', label: 'Wipe Left', icon: 'ArrowLeft' },
      { id: 'wipe_right', label: 'Wipe Right', icon: 'ArrowRight' },
      { id: 'wipe_up', label: 'Wipe Up', icon: 'ArrowUp' },
      { id: 'wipe_down', label: 'Wipe Down', icon: 'ArrowDown' },
      { id: 'push_left', label: 'Push Left', icon: 'MoveLeft' },
      { id: 'push_right', label: 'Push Right', icon: 'MoveRight' },
      { id: 'slide_left', label: 'Slide Left', icon: 'ChevronsLeft' },
      { id: 'slide_right', label: 'Slide Right', icon: 'ChevronsRight' },
    ]
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    transitions: [
      { id: 'zoom_in', label: 'Zoom In', icon: 'ZoomIn' },
      { id: 'zoom_out', label: 'Zoom Out', icon: 'ZoomOut' },
      { id: 'whip_pan', label: 'Whip Pan', icon: 'Wind' },
      { id: 'light_leak', label: 'Light Leak', icon: 'Sparkles' },
      { id: 'luma_fade', label: 'Luma Fade', icon: 'SunMedium' },
    ]
  },
  {
    id: 'modern',
    label: 'Modern',
    transitions: [
      { id: 'glitch', label: 'Glitch', icon: 'Zap' },
      { id: 'spin', label: 'Spin', icon: 'RotateCw' },
      { id: 'blur', label: 'Blur', icon: 'Aperture' },
    ]
  },
];

const EASING_OPTIONS = [
  { id: 'linear', label: 'Linear' },
  { id: 'ease-in', label: 'Ease In' },
  { id: 'ease-out', label: 'Ease Out' },
  { id: 'ease-in-out', label: 'Ease In-Out' },
];

const VeSettingDropdown = ({ label, value, options, onChange }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<any>(null);
  const selectedOption = options.find((option: any) => option.id === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      const isInsideThisContainer = dropdownRef.current && dropdownRef.current.contains(event.target);
      const isInsideAnyMenu = event.target.closest('.ve-setting-dropdown-menu');
      if (!isInsideThisContainer && !isInsideAnyMenu) setIsOpen(false);
    };
    const handleScroll = (event: any) => {
      if (isOpen && !event.target.closest('.ve-setting-dropdown-menu')) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    if (!isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    setIsOpen(!isOpen);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {label && <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500 }}>{label}</span>}
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen} aria-expanded={isOpen}>
          <span className="ve-setting-dropdown-value">{selectedOption?.label || value}</span>
          <ChevronDown size={16} className={`ve-setting-dropdown-chevron ${isOpen ? 'open' : ''}`} />
        </button>
        {isOpen && createPortal(
          <div className="ve-setting-dropdown-menu" style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 99999 }}>
            {options.map((option: any) => (
              <button key={option.id} type="button" className={`ve-setting-dropdown-option ${option.id === value ? 'active' : ''}`} onClick={() => { onChange(option.id); setIsOpen(false); }}>
                <span className="ve-setting-dropdown-option-main">{option.label}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
};

export default function TransitionsPanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const showToast = useVideoEditorStore((state) => state.showToast);

  const selectedClip = clips.find( (c: any) => c.id === selectedClipId);
  const isVisual = selectedClip && (selectedClip.kind === 'video' || selectedClip.kind === 'image');

  const trackClips = useMemo(() => {
    if (!selectedClip) return [];
    return clips
      .filter( (c: any) => c.trackId === selectedClip.trackId && (c.kind === 'video' || c.kind === 'image'))
      .sort((a: any, b: any) => a.startTime - b.startTime);
  }, [clips, selectedClip]);

  const selectedIdx = trackClips.findIndex( (c: any) => c.id === selectedClipId);
  const prevClip = selectedIdx > 0 ? trackClips[selectedIdx - 1] : null;
  const nextClip = selectedIdx !== -1 && selectedIdx < trackClips.length - 1 ? trackClips[selectedIdx + 1] : null;

  const [boundary, setBoundary] = useState('prev');

  useEffect(() => {
    if (boundary === 'prev' && !prevClip && nextClip) setBoundary('next');
    if (boundary === 'next' && !nextClip && prevClip) setBoundary('prev');
  }, [boundary, prevClip, nextClip]);

  const boundaryOptions = [];
  if (prevClip) boundaryOptions.push({ id: 'prev', label: 'Previous Clip → Current Clip' });
  if (nextClip) boundaryOptions.push({ id: 'next', label: 'Current Clip → Next Clip' });

  const targetClip = boundary === 'prev' ? selectedClip : nextClip;
  const currentTransition = targetClip?.transition || null;
  const activeTransitionType = currentTransition?.type || null;

  const handleSetTransition = (type: any) => {
    if (!targetClip) return;
    updateClip(targetClip.id, {
      transition: {
        type,
        duration: currentTransition?.duration ?? 0.5,
        easing: currentTransition?.easing ?? 'ease-in-out'
      }
    });
  };

  const handleSetDuration = (duration: any) => {
    if (!targetClip || !currentTransition) return;
    updateClip(targetClip.id, {
      transition: { ...currentTransition, duration }
    });
  };

  const handleSetEasing = (easing: any) => {
    if (!targetClip || !currentTransition) return;
    updateClip(targetClip.id, {
      transition: { ...currentTransition, easing }
    });
  };

  const handleRemove = () => {
    if (!targetClip) return;
    updateClip(targetClip.id, { transition: null });
    showToast('Transition removed');
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Transitions</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {!isVisual ? (
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <ArrowRightLeft size={34} strokeWidth={1.5} />
            <span>Select a visual clip to apply transitions.</span>
          </div>
        </div>
      ) : boundaryOptions.length === 0 ? (
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <ArrowRightLeft size={34} strokeWidth={1.5} />
            <span>No adjacent clips to transition between.</span>
          </div>
        </div>
      ) : (
        <div className="ve-generate-form ve-filter-panel" style={{ paddingBottom: '40px' }}>
          
          <section className="ve-filter-section" style={{ marginBottom: '16px' }}>
            <VeSettingDropdown
              label="Transition Boundary"
              value={boundary}
              options={boundaryOptions}
              onChange={setBoundary}
            />
          </section>

          {currentTransition && (
            <section className="ve-filter-section" style={{ marginBottom: '16px', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Settings</span>
                <button 
                  type="button" 
                  onClick={handleRemove} 
                  style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>

              <label>
                <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => handleSetDuration(0.5)} title="Double-click to reset">
                  <span>Duration</span>
                  <strong>{(currentTransition.duration || 0.5).toFixed(2)}s</strong>
                </span>
                <input
                  className="ve-custom-slider"
                  type="range"
                  min="0.25"
                  max="2"
                  step="0.05"
                  value={currentTransition.duration || 0.5}
                  onChange={(e) => handleSetDuration(parseFloat(e.target.value))}
                  onDoubleClick={() => handleSetDuration(0.5)}
                  title="Double-click to reset"
                />
              </label>

              <div style={{ marginTop: '12px' }}>
                <VeSettingDropdown
                  label="Easing"
                  value={currentTransition.easing || 'ease-in-out'}
                  options={EASING_OPTIONS}
                  onChange={handleSetEasing}
                />
              </div>
            </section>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid #f3f4f6', margin: '20px 0' }} />

          {TRANSITION_CATEGORIES.map(cat => (
            <section key={cat.id} className="ve-filter-section" style={{ marginBottom: '24px' }}>
              <div className="ve-filter-heading" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280' }}>
                <span>{cat.label}</span>
              </div>
              <div className="ve-filter-presets">
                {cat.transitions.map(t => {
                  const Icon = (ICON_MAP as Record<string, any>)[t.icon] || Square;
                  const isActive = activeTransitionType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={isActive ? 'active' : ''}
                      onClick={() => handleSetTransition(t.id)}
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '12px 8px' }}
                    >
                      <Icon size={18} strokeWidth={1.5} />
                      <span style={{ fontSize: '11px', textAlign: 'center' }}>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </aside>
  );
}
