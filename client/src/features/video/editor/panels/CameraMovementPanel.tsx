import { X, Sparkles, Video, RotateCcw, Move, ZoomIn, ZoomOut, MoveHorizontal, MoveVertical, Orbit } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const CAMERA_PRESETS = [
  {
    name: 'Zoom',
    movements: [
      { id: 'slow_zoom_in', label: 'Slow Zoom In', description: 'Dramatic focus pull' },
      { id: 'slow_zoom_out', label: 'Slow Zoom Out', description: 'Reveal shot' },
      { id: 'zoom_to_center', label: 'Zoom to Center', description: 'Push into center' },
      { id: 'zoom_from_center', label: 'Zoom from Center', description: 'Pull from center' },
    ]
  },
  {
    name: 'Pan',
    movements: [
      { id: 'pan_left', label: 'Pan Left', description: 'Horizontal sweep left' },
      { id: 'pan_right', label: 'Pan Right', description: 'Horizontal sweep right' },
      { id: 'tilt_up', label: 'Tilt Up', description: 'Vertical sweep up' },
      { id: 'tilt_down', label: 'Tilt Down', description: 'Vertical sweep down' },
    ]
  },
  {
    name: 'Cinematic',
    movements: [
      { id: 'ken_burns', label: 'Ken Burns', description: 'Slow pan + zoom (classic)' },
      { id: 'push_in', label: 'Push In', description: 'Dolly zoom effect' },
      { id: 'pull_out', label: 'Pull Out', description: 'Reverse dolly' },
      { id: 'drift_right', label: 'Drift Right', description: 'Slow horizontal drift' },
      { id: 'drift_left', label: 'Drift Left', description: 'Slow horizontal drift left' },
    ]
  },
  {
    name: 'Dynamic',
    movements: [
      { id: 'orbit_cw', label: 'Orbit CW', description: 'Clockwise rotation' },
      { id: 'orbit_ccw', label: 'Orbit CCW', description: 'Counter-clockwise' },
      { id: 'shake', label: 'Handheld Shake', description: 'Handheld camera feel' },
      { id: 'parallax', label: 'Parallax', description: 'Depth movement effect' },
    ]
  },
];

export default function CameraMovementPanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const showToast = useVideoEditorStore((state) => state.showToast);
  
  const selectedClip = clips.find( (c: any) => c.id === selectedClipId);
  
  // Provide fallback structure if the clip doesn't have it
  const cameraMovement = selectedClip?.cameraMovement || { type: null, intensity: 0.5, speed: 1.0 };

  const setPreset = (type: any) => {
    if (!selectedClip) return;
    const newMovement = { ...cameraMovement };
    // Toggle off if already active
    newMovement.type = newMovement.type === type ? null : type;
    updateClip(selectedClip.id, { cameraMovement: newMovement });
  };

  const setIntensity = (intensity: any) => {
    if (!selectedClip) return;
    const newMovement = { ...cameraMovement, intensity };
    updateClip(selectedClip.id, { cameraMovement: newMovement });
  };

  const setSpeed = (speed: any) => {
    if (!selectedClip) return;
    const newMovement = { ...cameraMovement, speed };
    updateClip(selectedClip.id, { cameraMovement: newMovement });
  };

  const clearMovement = () => {
    if (!selectedClip) return;
    updateClip(selectedClip.id, { cameraMovement: { type: null, intensity: 0.5, speed: 1.0 } });
    if (showToast) {
      showToast('Camera movement removed');
    }
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Camera Movements</h2>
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
            <Move size={34} strokeWidth={1.5} />
            <span>Select a video or image clip to apply camera movements.</span>
          </div>
        </div>
      ) : (
        <div className="ve-generate-form ve-filter-panel" style={{ paddingBottom: '40px' }}>
          
          <label>
            <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => setIntensity(0.5)} title="Double-click to reset">
              <span>Intensity</span>
              <strong>{(cameraMovement.intensity ?? 0.5).toFixed(2)}</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={cameraMovement.intensity ?? 0.5}
              onChange={(e) => setIntensity(parseFloat(e.target.value))}
              onDoubleClick={() => setIntensity(0.5)}
              title="Double-click to reset"
            />
          </label>

          <label style={{ marginTop: '16px', display: 'block' }}>
            <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => setSpeed(1.0)} title="Double-click to reset">
              <span>Speed</span>
              <strong>{(cameraMovement.speed ?? 1.0).toFixed(2)}x</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="0.25"
              max="3.0"
              step="0.05"
              value={cameraMovement.speed ?? 1.0}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              onDoubleClick={() => setSpeed(1.0)}
              title="Double-click to reset"
            />
          </label>

          {cameraMovement.type && (
            <button 
              type="button" 
              onClick={clearMovement}
              style={{
                marginTop: '16px',
                padding: '8px',
                backgroundColor: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                width: '100%',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontWeight: 500
              }}
            >
              <RotateCcw size={16} />
              Remove Camera Movement
            </button>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid #f3f4f6', margin: '20px 0' }} />

          {CAMERA_PRESETS.map((category) => (
            <section key={category.name} className="ve-filter-section" style={{ marginBottom: '24px' }}>
              <div className="ve-filter-heading" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280' }}>
                <span>{category.name}</span>
              </div>
              <div className="ve-filter-presets">
                {category.movements.map((movement) => {
                  const isActive = cameraMovement.type === movement.id;
                  return (
                    <button
                      key={movement.id}
                      onClick={() => setPreset(movement.id)}
                      className={isActive ? 'active' : ''}
                      title={movement.description}
                      type="button"
                    >
                      {movement.label}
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
