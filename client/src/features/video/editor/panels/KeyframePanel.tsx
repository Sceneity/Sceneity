import { X, Diamond, Trash2, ChevronDown, ChevronUp, Key } from 'lucide-react';
import { useState } from 'react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const KEYFRAME_PROPERTIES = [
  { id: 'x', label: 'Position X', unit: 'px', min: -1920, max: 1920, step: 1, default: 0 },
  { id: 'y', label: 'Position Y', unit: 'px', min: -1080, max: 1080, step: 1, default: 0 },
  { id: 'scale', label: 'Scale', unit: '%', min: 10, max: 500, step: 1, default: 100 },
  { id: 'rotation', label: 'Rotation', unit: '°', min: -360, max: 360, step: 1, default: 0 },
  { id: 'opacity', label: 'Opacity', unit: '%', min: 0, max: 100, step: 1, default: 100 },
  { id: 'cropLeft', label: 'Crop Left', unit: '%', min: 0, max: 100, step: 1, default: 0 },
  { id: 'cropRight', label: 'Crop Right', unit: '%', min: 0, max: 100, step: 1, default: 0 },
  { id: 'cropTop', label: 'Crop Top', unit: '%', min: 0, max: 100, step: 1, default: 0 },
  { id: 'cropBottom', label: 'Crop Bottom', unit: '%', min: 0, max: 100, step: 1, default: 0 },
  { id: 'volume', label: 'Volume', unit: '%', min: 0, max: 200, step: 1, default: 100 },
];

const EASING_OPTIONS = [
  { id: 'linear', label: 'Linear' },
  { id: 'ease-in', label: 'Ease In' },
  { id: 'ease-out', label: 'Ease Out' },
  { id: 'ease-in-out', label: 'Ease In-Out' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'elastic', label: 'Elastic' },
];

export default function KeyframePanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const currentTime = useVideoEditorStore((state) => state.currentTime || 0);

  const [openSections, setOpenSections] = useState<Record<string, any>>({});

  const selectedClip = clips.find((c: any) => c.id === selectedClipId);
  const isVisualOrAudioClip = selectedClip && ['video', 'image', 'text', 'audio'].includes(selectedClip.kind);

  const toggleSection = (id: any) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!selectedClip || !isVisualOrAudioClip) {
    return (
      <aside className="ve-generate-panel">
        <div className="ve-panel-header">
          <div><h2>Keyframes</h2></div>
          {onClose && (
            <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
              <X size={18} />
            </button>
          )}
        </div>
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <Key size={34} strokeWidth={1.5} />
            <span>Select a visual or audio clip to apply keyframes.</span>
          </div>
        </div>
      </aside>
    );
  }

  const keyframes = selectedClip.keyframes || [];
  const relativeTime = Math.max(0, currentTime - selectedClip.start);

  const addOrUpdateKeyframe = (propertyId: any, value: any) => {
    const existingIndex = keyframes.findIndex((k: any) => Math.abs(k.time - relativeTime) < 0.01 && k.property === propertyId);
    const newKeyframes = [...keyframes];

    if (existingIndex >= 0) {
      newKeyframes[existingIndex] = { ...newKeyframes[existingIndex], value };
    } else {
      newKeyframes.push({ time: relativeTime, property: propertyId, value, easing: 'linear' });
    }

    updateClip(selectedClip.id, { keyframes: newKeyframes });
  };

  const updateKeyframe = (index: any, updates: any) => {
    const newKeyframes = [...keyframes];
    newKeyframes[index] = { ...newKeyframes[index], ...updates };
    updateClip(selectedClip.id, { keyframes: newKeyframes });
  };

  const deleteKeyframe = (index: any) => {
    const newKeyframes = [...keyframes];
    newKeyframes.splice(index, 1);
    updateClip(selectedClip.id, { keyframes: newKeyframes });
  };

  const clearAllKeyframes = () => {
    updateClip(selectedClip.id, { keyframes: [] });
  };

  const getPropertyValueAtCurrentTime = (propertyId: any) => {
    const kfs = keyframes.filter((k: any) => k.property === propertyId).sort((a: any, b: any) => a.time - b.time);
    if (kfs.length === 0) {
      return KEYFRAME_PROPERTIES.find((p) => p.id === propertyId)?.default || 0;
    }
    const exactMatch = kfs.find((k: any) => Math.abs(k.time - relativeTime) < 0.01);
    if (exactMatch) return exactMatch.value;
    
    const prev = [...kfs].reverse().find(k => k.time <= relativeTime);
    if (prev) return prev.value;

    return kfs[0].value;
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div><h2>Keyframes</h2></div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form ve-filter-panel" style={{ paddingBottom: '40px' }}>
        <div style={{ marginBottom: '16px', fontSize: '13px', color: '#6b7280', display: 'flex', justifyContent: 'space-between' }}>
          <span>Current Time: <strong>{relativeTime.toFixed(2)}s</strong></span>
        </div>

        {KEYFRAME_PROPERTIES.map((prop) => {
          if (selectedClip.kind === 'audio' && prop.id !== 'volume') return null;
          if (selectedClip.kind !== 'audio' && prop.id === 'volume') return null;
          
          const propKeyframes = keyframes
            .map((k: any, idx: any) => ({ ...k, originalIndex: idx }))
            .filter((k: any) => k.property === prop.id)
            .sort((a: any, b: any) => a.time - b.time);

          const isExpanded = openSections[prop.id];
          const currentValue = getPropertyValueAtCurrentTime(prop.id);
          const hasKeyframeAtCurrent = propKeyframes.some( (k: any) => Math.abs(k.time - relativeTime) < 0.01);

          return (
            <section key={prop.id} className="ve-filter-section" style={{ marginBottom: '12px', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <button type="button" onClick={() => toggleSection(prop.id)} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, fontSize: '13px', color: '#374151' }}>
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  {prop.label}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button 
                    type="button" 
                    onClick={() => addOrUpdateKeyframe(prop.id, currentValue)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: hasKeyframeAtCurrent ? '#3b82f6' : '#9ca3af', display: 'flex', alignItems: 'center' }}
                    title="Add/Update Keyframe"
                  >
                    <Diamond size={16} fill={hasKeyframeAtCurrent ? 'currentColor' : 'none'} />
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input 
                      type="number"
                      value={currentValue}
                      min={prop.min}
                      max={prop.max}
                      step={prop.step}
                      onChange={(e) => addOrUpdateKeyframe(prop.id, parseFloat(e.target.value) || 0)}
                      style={{ width: '60px', padding: '2px 4px', fontSize: '12px', border: '1px solid #d1d5db', borderRadius: '4px' }}
                    />
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>{prop.unit}</span>
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {propKeyframes.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#9ca3af', textAlign: 'center', padding: '8px 0' }}>No keyframes added</div>
                  ) : (
                    propKeyframes.map((kf: any) => (
                      <div key={`${kf.time}-${kf.property}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', background: '#f9fafb', padding: '6px', borderRadius: '4px' }}>
                        <span style={{ background: '#e5e7eb', padding: '2px 6px', borderRadius: '12px', fontWeight: 500, minWidth: '40px', textAlign: 'center' }}>{kf.time.toFixed(2)}s</span>
                        <input 
                          type="number" 
                          value={kf.value}
                          min={prop.min}
                          max={prop.max}
                          step={prop.step}
                          onChange={(e) => updateKeyframe(kf.originalIndex, { value: parseFloat(e.target.value) || 0 })}
                          style={{ width: '50px', padding: '2px', border: '1px solid #d1d5db', borderRadius: '2px' }}
                        />
                        <select 
                          value={kf.easing}
                          onChange={(e) => updateKeyframe(kf.originalIndex, { easing: e.target.value })}
                          style={{ padding: '2px', border: '1px solid #d1d5db', borderRadius: '2px' }}
                        >
                          {EASING_OPTIONS.map(opt => (
                            <option key={opt.id} value={opt.id}>{opt.label}</option>
                          ))}
                        </select>
                        <button type="button" onClick={() => deleteKeyframe(kf.originalIndex)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          );
        })}

        {keyframes.length > 0 && (
          <button 
            type="button" 
            onClick={clearAllKeyframes}
            style={{ width: '100%', padding: '8px', marginTop: '16px', background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, fontSize: '13px' }}
          >
            Clear All Keyframes
          </button>
        )}
      </div>
    </aside>
  );
}
