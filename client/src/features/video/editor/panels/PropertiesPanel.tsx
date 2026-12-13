import { useState, useMemo } from 'react';
import { Trash2, MousePointerClick, X, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import AudioPanel from './AudioPanel';
import './Panels.css';

export default function PropertiesPanel({ onClose }: any) {
  const [tabOverride, setTabOverride] = useState<any>(null);
  const clips = useVideoEditorStore((state) => state.project.clips);
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const deleteClip = useVideoEditorStore((state) => state.deleteClip);
  const selectedClip = clips.find((clip: any) => clip.id === selectedClipId);

  // Derive activeTab from clip kind (auto-switch)
  const derivedTab = useMemo(() => {
    if (!selectedClip) return 'Video';
    if (selectedClip.kind === 'audio') return 'Audio';
    if (selectedClip.kind === 'text') return 'Text';
    if (selectedClip.kind === 'image') return 'Image';
    return 'Video';
  }, [selectedClip]);

  const activeTab = tabOverride && selectedClip ? tabOverride : derivedTab;
  const setActiveTab = setTabOverride;

  const updateNumber = (key: any) => (event: any) => {
    updateClip(selectedClip.id, { [key]: Number(event.target.value) });
  };

  const getAvailableTabs = () => {
    if (!selectedClip) return [];
    switch (selectedClip.kind) {
      case 'audio': return ['Audio'];
      case 'video': return ['Video', 'Audio', 'AI Video'];
      case 'text': return ['Text', 'Transform'];
      case 'image': return ['Image', 'Transform'];
      default: return ['Video', 'Audio'];
    }
  };

  const currentTabs = getAvailableTabs();

  return (
    <aside className="ve-properties-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Properties</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Tab bar */}
      {selectedClip && currentTabs.length > 1 && (
        <div className="ve-prop-tabs">
          {currentTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!selectedClip && (
        <div className="ve-empty-state">
          <MousePointerClick size={32} strokeWidth={1.5} />
          <span>Select a clip to edit its properties</span>
        </div>
      )}

      {/* Properties form */}
      {selectedClip && activeTab !== 'Audio' && (
        <div className="ve-prop-form">
          {/* Clip name */}
          <label>
            <span>Name</span>
            <input value={selectedClip.name || ''} onChange={(event) => updateClip(selectedClip.id, { name: event.target.value })} />
          </label>



          {/* Position & Size */}
          <div className="ve-prop-section-label">Position & Size</div>
          <div className="ve-two-col">
            <NumberField label="X" value={selectedClip.x} onChange={updateNumber('x')} />
            <NumberField label="Y" value={selectedClip.y} onChange={updateNumber('y')} />
            <NumberField label="Width" value={selectedClip.width} onChange={updateNumber('width')} />
            <NumberField label="Height" value={selectedClip.height} onChange={updateNumber('height')} />
          </div>

          {/* Timing */}
          <div className="ve-prop-section-label">Timing</div>
          <div className="ve-two-col">
            <NumberField label="Start (s)" value={selectedClip.start} step="0.1" onChange={updateNumber('start')} />
            <NumberField label="Duration (s)" value={selectedClip.duration} step="0.1" onChange={updateNumber('duration')} />
          </div>

          {/* Opacity */}
          <label>
            <span style={{ cursor: 'pointer' }} onDoubleClick={() => updateClip(selectedClip.id, { opacity: 1 })} title="Double-click to reset">Opacity — {Math.round((selectedClip.opacity ?? 1) * 100)}%</span>
            <input type="range" min="0" max="1" step="0.05" value={selectedClip.opacity ?? 1} onChange={updateNumber('opacity')} onDoubleClick={() => updateClip(selectedClip.id, { opacity: 1 })} title="Double-click to reset" />
          </label>

          {/* Volume (audio/video only) */}
          {(selectedClip.kind === 'audio' || selectedClip.kind === 'video') && (
            <label>
              <span style={{ cursor: 'pointer' }} onDoubleClick={() => updateClip(selectedClip.id, { volume: 1 })} title="Double-click to reset">Volume — {Math.round((selectedClip.volume ?? 1) * 100)}%</span>
              <input type="range" min="0" max="1" step="0.05" value={selectedClip.volume ?? 1} onChange={updateNumber('volume')} onDoubleClick={() => updateClip(selectedClip.id, { volume: 1 })} title="Double-click to reset" />
            </label>
          )}

          {/* Delete button */}
          <button className="ve-danger" type="button" onClick={() => deleteClip(selectedClip.id)}>
            <Trash2 size={16} />
            Delete clip
          </button>
        </div>
      )}

      {selectedClip && activeTab === 'Audio' && (
        <AudioPanel clip={selectedClip} />
      )}
    </aside>
  );
}

/**
 * NumberField — Compact labeled number input.
 */
function NumberField({ label, value, onChange, step = '1' }: any) {
  return (
    <label>
      <span>{label}</span>
      <input type="number" step={step} value={Number(value) || 0} onChange={onChange} />
    </label>
  );
}
