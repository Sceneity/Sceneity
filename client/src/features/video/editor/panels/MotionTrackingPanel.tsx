import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Target, Film, Loader2, Crosshair, Sparkles, ChevronDown } from 'lucide-react';
import { toApiAssetUrl } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateMotionTrack } from '../services/editorApi';
import './Panels.css';

const TRACKING_TYPES = [
  { id: 'face', label: 'Face' },
  { id: 'person', label: 'Person' },
  { id: 'object', label: 'Object' },
  { id: 'custom', label: 'Custom Area' },
];

const EFFECT_TYPES = [
  { id: 'text', label: 'Text' },
  { id: 'sticker', label: 'Sticker/Image' },
  { id: 'blur', label: 'Blur/Pixelate' },
  { id: 'vfx', label: 'VFX' },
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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOpen = () => {
    if (!isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    setIsOpen(!isOpen);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
      <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500 }}>{label}</span>
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen}>
          <span className="ve-setting-dropdown-value">{selectedOption?.label || value}</span>
          <ChevronDown size={16} />
        </button>
        {isOpen && createPortal(
          <div className="ve-setting-dropdown-menu" style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 99999 }}>
            {options.map((option: any) => (
              <button
                key={option.id}
                type="button"
                className={`ve-setting-dropdown-option ${option.id === value ? 'active' : ''}`}
                onClick={() => { onChange(option.id); setIsOpen(false); }}
              >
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

export default function MotionTrackingPanel({ onClose }: any) {
  const showToast = useVideoEditorStore((state) => state.showToast);
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const selectedClip = useVideoEditorStore((state) => state.project?.clips?.find( (c: any) => c.id === selectedClipId));
  
  const [targetType, setTargetType] = useState('face');
  const [effectType, setEffectType] = useState('text');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const isVideoSelected = selectedClip?.kind === 'video';

  const handleGenerateAndApply = async () => {
    if (!isVideoSelected) {
      setError('Please select a video clip to track first.');
      return;
    }

    setIsGenerating(true);
    setError('');

    try {
      // 1. Call Backend to generate tracking data
      const trackResponse = await generateMotionTrack({
        clipId: selectedClip.id,
        targetType,
        effectType,
        startTime: 0,
        endTime: selectedClip.duration,
        box: { x: 400, y: 200, w: 100, h: 100 } // MVP Mock Bounding Box
      });

      if (!trackResponse || !trackResponse.tracking_data) {
        throw new Error('Failed to generate tracking data');
      }

      // 2. Create the attached effect clip based on type
      let newMedia = {
        kind: 'text',
        originalName: 'Tracked Text',
        metadata: { duration: selectedClip.duration },
        content: 'Tracked Object',
        style: { fontSize: 48, color: '#FFFFFF', backgroundColor: '#FF0000', padding: 8, borderRadius: 8 } as Record<string, any>,
        trackingData: trackResponse.tracking_data,
        trackingTargetId: selectedClip.id
      };

      if (effectType === 'blur') {
        newMedia = {
          ...newMedia,
          kind: 'text',
          originalName: 'Face Blur',
          style: { backdropFilter: 'blur(16px)', backgroundColor: 'transparent', width: 100, height: 100 },
          content: '',
        };
      }

      addMediaToTimeline(newMedia, 'text', selectedClip.start);
      showToast(`${targetType} tracked successfully!`);
      if (onClose) onClose();

    } catch (err: any) {
      setError(err.message || 'Tracking failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>AI Motion Tracking</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form">
        <div className="ve-vfx-source-card">
          <div className="ve-vfx-source-head">
            <Film size={16} />
            <span>{isVideoSelected ? selectedClip.name || selectedClip.originalName : 'No video clip selected'}</span>
          </div>
          {isVideoSelected ? (
             <video src={toApiAssetUrl(selectedClip.url || selectedClip.serverUrl)} controls preload="metadata" />
          ) : (
            <div className="ve-generate-empty">
              <Target size={28} strokeWidth={1.5} />
              <span>Select a video clip in the timeline to track.</span>
            </div>
          )}
        </div>

        <VeSettingDropdown label="Target Type" value={targetType} onChange={setTargetType} options={TRACKING_TYPES} />
        
        <div className="ve-vfx-meta" style={{ marginBottom: '16px' }}>
          <Crosshair size={13} />
          In this MVP, a mock bounding box is used. (Canvas mask drawing integration planned).
        </div>

        <VeSettingDropdown label="Attach Effect" value={effectType} onChange={setEffectType} options={EFFECT_TYPES} />

        {error && <div className="ve-generate-error">{error}</div>}

        <button 
          className="ve-generate-action" 
          type="button" 
          onClick={handleGenerateAndApply} 
          disabled={isGenerating || !isVideoSelected}
        >
          {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
          {isGenerating ? 'Tracking Object...' : 'Track & Attach'}
        </button>
      </div>
    </aside>
  );
}
