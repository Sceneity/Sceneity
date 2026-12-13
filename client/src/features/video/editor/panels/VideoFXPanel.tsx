import { Sparkles, Wand2, RefreshCw, X, Play, Image as ImageIcon } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const FX_CATEGORIES = [
  {
    name: 'Essential',
    effects: ['Motion Blur', 'Camera Shake', 'Glow', 'Blur', 'Sharpen', 'Vignette', 'Grain']
  },
  {
    name: 'Speed',
    effects: ['Speed Ramp', 'Slow Motion', 'Fast Motion', 'Reverse', 'Freeze Frame']
  },
  {
    name: 'Modern Social',
    effects: ['Glitch', 'RGB Split', 'VHS', 'CRT TV', 'Neon Glow', 'Film Burn', 'Light Leak']
  }
];

export default function VideoFXPanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  
  const selectedClip = clips.find( (c: any) => c.id === selectedClipId);
  const activeFx = selectedClip?.fx || [];

  const toggleFx = (effectName: any) => {
    if (!selectedClip) return;
    let newFx = [...activeFx];
    if (newFx.includes(effectName)) {
      newFx = newFx.filter(fx => fx !== effectName);
    } else {
      newFx.push(effectName);
    }
    updateClip(selectedClip.id, { fx: newFx });
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Video Effects (FX)</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {!selectedClip || (selectedClip.kind !== 'video' && selectedClip.kind !== 'image') ? (
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <Wand2 size={34} strokeWidth={1.5} />
            <span>Select a video or image clip to apply effects.</span>
          </div>
        </div>
      ) : (
        <div className="ve-generate-form ve-filter-panel">
          <p style={{ fontSize: '13px', color: '#6b7280', margin: '0 0 4px 0', lineHeight: 1.5 }}>
            Modify the base video clip with powerful transformations.
          </p>

          {FX_CATEGORIES.map((category) => (
            <section key={category.name} className="ve-filter-section">
              <div className="ve-filter-heading">
                <Sparkles size={15} />
                <span>{category.name}</span>
              </div>
              <div className="ve-filter-presets">
                {category.effects.map((effect) => {
                  const isActive = activeFx.includes(effect);
                  return (
                    <button
                      key={effect}
                      onClick={() => toggleFx(effect)}
                      className={isActive ? 'active' : ''}
                      type="button"
                    >
                      {effect}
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
