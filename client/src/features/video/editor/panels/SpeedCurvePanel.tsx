import { X, Gauge, Rewind, FastForward, Pause, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const SPEED_PRESETS = [
  { id: 'normal', label: 'Normal', value: 1.0 },
  { id: 'slow_25', label: '0.25x Ultra Slow', value: 0.25 },
  { id: 'slow_50', label: '0.5x Slow Motion', value: 0.5 },
  { id: 'slow_75', label: '0.75x Slow', value: 0.75 },
  { id: 'fast_150', label: '1.5x Fast', value: 1.5 },
  { id: 'fast_200', label: '2x Speed', value: 2.0 },
  { id: 'fast_300', label: '3x Fast', value: 3.0 },
  { id: 'fast_400', label: '4x Speed', value: 4.0 },
];

const RAMP_PRESETS = [
  { id: 'action_ramp', label: 'Action Ramp', description: 'Slow → Fast → Slow', points: [{ t: 0, s: 0.3 }, { t: 0.3, s: 0.3 }, { t: 0.4, s: 2.0 }, { t: 0.6, s: 2.0 }, { t: 0.7, s: 0.3 }, { t: 1, s: 0.3 }] },
  { id: 'bullet_time', label: 'Bullet Time', description: 'Normal → Ultra Slow → Normal', points: [{ t: 0, s: 1 }, { t: 0.3, s: 1 }, { t: 0.4, s: 0.15 }, { t: 0.6, s: 0.15 }, { t: 0.7, s: 1 }, { t: 1, s: 1 }] },
  { id: 'dramatic_reveal', label: 'Dramatic Reveal', description: 'Slow build → Normal', points: [{ t: 0, s: 0.25 }, { t: 0.7, s: 0.25 }, { t: 1, s: 1 }] },
  { id: 'impact_hit', label: 'Impact Hit', description: 'Normal → Freeze → Fast', points: [{ t: 0, s: 1 }, { t: 0.45, s: 1 }, { t: 0.5, s: 0.05 }, { t: 0.55, s: 0.05 }, { t: 0.6, s: 2.5 }, { t: 1, s: 1 }] },
  { id: 'smooth_slow', label: 'Smooth Slow-Mo', description: 'Gradual slowdown', points: [{ t: 0, s: 1 }, { t: 0.5, s: 0.3 }, { t: 1, s: 0.3 }] },
  { id: 'speed_boost', label: 'Speed Boost', description: 'Gradual speed up', points: [{ t: 0, s: 0.5 }, { t: 0.5, s: 2 }, { t: 1, s: 2 }] },
  { id: 'ping_pong', label: 'Ping-Pong', description: 'Forward → Reverse → Forward', points: [{ t: 0, s: 1 }, { t: 0.33, s: 1 }, { t: 0.34, s: -1 }, { t: 0.66, s: -1 }, { t: 0.67, s: 1 }, { t: 1, s: 1 }] },
];

export default function SpeedCurvePanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);

  const selectedClip = clips.find( (c: any) => c.id === selectedClipId);
  
  const defaultSpeedCurve = {
    mode: 'constant',
    speed: 1.0,
    points: [],
    freeze: false,
    reverse: false,
  };

  const speedCurve = selectedClip?.speedCurve || defaultSpeedCurve;

  const updateSpeedCurve = (updates: any) => {
    if (!selectedClip) return;
    updateClip(selectedClip.id, {
      speedCurve: { ...speedCurve, ...updates }
    });
  };

  const handleModeChange = (mode: any) => {
    updateSpeedCurve({ mode });
  };

  const handleSpeedPreset = (value: any) => {
    updateSpeedCurve({ speed: value, mode: 'constant' });
  };

  const handleSpeedSlider = (e: any) => {
    updateSpeedCurve({ speed: parseFloat(e.target.value) });
  };

  const toggleReverse = () => {
    updateSpeedCurve({ reverse: !speedCurve.reverse });
  };

  const toggleFreeze = () => {
    updateSpeedCurve({ freeze: !speedCurve.freeze });
  };

  const applyRampPreset = (preset: any) => {
    updateSpeedCurve({ points: preset.points, mode: 'ramp' });
  };

  const resetRamp = () => {
    updateSpeedCurve({ points: [], mode: 'ramp' });
  };

  // Canvas details
  const svgWidth = 280;
  const svgHeight = 120;
  
  const mapSpeedToY = (speed: any) => {
    const minS = 0;
    const maxS = 4;
    const range = maxS - minS;
    return svgHeight - ((speed - minS) / range) * svgHeight;
  };

  const mapTimeToX = (time: any) => {
    return time * svgWidth;
  };

  const generatePath = () => {
    if (!speedCurve.points || speedCurve.points.length === 0) {
      const y = mapSpeedToY(1);
      return `M 0 ${y} L ${svgWidth} ${y}`;
    }
    return speedCurve.points.map((p: any, i: any) => {
      const x = mapTimeToX(p.t);
      const y = mapSpeedToY(p.s);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Speed & Time</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {!selectedClip || selectedClip.kind !== 'video' ? (
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <Gauge size={34} strokeWidth={1.5} />
            <span>Select a video clip to adjust speed.</span>
          </div>
        </div>
      ) : (
        <div className="ve-generate-form ve-filter-panel" style={{ paddingBottom: '40px' }}>
          
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
            <button
              onClick={() => handleModeChange('constant')}
              style={{
                flex: 1,
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                background: speedCurve.mode === 'constant' ? '#fff' : 'transparent',
                boxShadow: speedCurve.mode === 'constant' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                fontWeight: speedCurve.mode === 'constant' ? 600 : 400,
                color: speedCurve.mode === 'constant' ? '#111827' : '#6b7280',
                cursor: 'pointer'
              }}
              type="button"
            >
              Constant
            </button>
            <button
              onClick={() => handleModeChange('ramp')}
              style={{
                flex: 1,
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                background: speedCurve.mode === 'ramp' ? '#fff' : 'transparent',
                boxShadow: speedCurve.mode === 'ramp' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                fontWeight: speedCurve.mode === 'ramp' ? 600 : 400,
                color: speedCurve.mode === 'ramp' ? '#111827' : '#6b7280',
                cursor: 'pointer'
              }}
              type="button"
            >
              Speed Ramp
            </button>
          </div>

          {speedCurve.mode === 'constant' ? (
            <>
              <section className="ve-filter-section">
                <div className="ve-filter-heading">
                  <Gauge size={15} />
                  <span>Speed Presets</span>
                </div>
                <div className="ve-filter-presets">
                  {SPEED_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSpeedPreset(preset.value)}
                      className={speedCurve.speed === preset.value && !speedCurve.reverse && !speedCurve.freeze ? 'active' : ''}
                      type="button"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              <label style={{ marginTop: '20px' }}>
                <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => updateSpeedCurve({ speed: 1.0 })} title="Double-click to reset">
                  <span>Custom Speed</span>
                  <strong>{speedCurve.speed.toFixed(2)}x</strong>
                </span>
                <input
                  className="ve-custom-slider"
                  type="range"
                  min="0.1"
                  max="4"
                  step="0.05"
                  value={speedCurve.speed}
                  onChange={handleSpeedSlider}
                  onDoubleClick={() => updateSpeedCurve({ speed: 1.0 })}
                  title="Double-click to reset"
                />
              </label>

              <section className="ve-filter-section" style={{ marginTop: '24px' }}>
                <div className="ve-filter-heading">
                  <RotateCcw size={15} />
                  <span>Playback Options</span>
                </div>
                <div className="ve-filter-presets">
                  <button
                    onClick={toggleReverse}
                    className={speedCurve.reverse ? 'active' : ''}
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Rewind size={14} /> Reverse
                  </button>
                  <button
                    onClick={toggleFreeze}
                    className={speedCurve.freeze ? 'active' : ''}
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Pause size={14} /> Freeze Frame
                  </button>
                </div>
              </section>
            </>
          ) : (
            <>
              <section className="ve-filter-section">
                <div className="ve-filter-heading">
                  <FastForward size={15} />
                  <span>Speed Curve</span>
                </div>
                
                <div style={{
                  width: '100%', 
                  height: `${svgHeight}px`, 
                  background: '#f9fafb', 
                  border: '1px solid #e5e7eb', 
                  borderRadius: '8px', 
                  position: 'relative',
                  overflow: 'visible',
                  marginBottom: '16px'
                }}>
                  <svg width="100%" height="100%" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                    {/* Grid lines */}
                    <line x1="0" y1={mapSpeedToY(0)} x2={svgWidth} y2={mapSpeedToY(0)} stroke="#e5e7eb" strokeWidth="1" />
                    <line x1="0" y1={mapSpeedToY(1)} x2={svgWidth} y2={mapSpeedToY(1)} stroke="#d1d5db" strokeWidth="1" strokeDasharray="4 4" />
                    <line x1="0" y1={mapSpeedToY(2)} x2={svgWidth} y2={mapSpeedToY(2)} stroke="#e5e7eb" strokeWidth="1" />
                    <line x1="0" y1={mapSpeedToY(3)} x2={svgWidth} y2={mapSpeedToY(3)} stroke="#e5e7eb" strokeWidth="1" />
                    <line x1="0" y1={mapSpeedToY(4)} x2={svgWidth} y2={mapSpeedToY(4)} stroke="#e5e7eb" strokeWidth="1" />
                    
                    {/* Y-axis labels */}
                    <text x="4" y={mapSpeedToY(1) - 4} fontSize="10" fill="#9ca3af">1x</text>
                    <text x="4" y={mapSpeedToY(2) - 4} fontSize="10" fill="#9ca3af">2x</text>
                    
                    {/* The Curve */}
                    <path
                      d={generatePath()}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="2"
                    />
                    
                    {/* Control points */}
                    {speedCurve.points && speedCurve.points.map((p: any, i: any) => (
                      <circle
                        key={i}
                        cx={mapTimeToX(p.t)}
                        cy={mapSpeedToY(p.s)}
                        r="4"
                        fill="#fff"
                        stroke="#3b82f6"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                </div>

                <div className="ve-filter-heading">
                  <Gauge size={15} />
                  <span>Ramp Presets</span>
                </div>
                <div className="ve-filter-presets">
                  {RAMP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => applyRampPreset(preset)}
                      title={preset.description}
                      type="button"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button onClick={resetRamp} style={{ borderStyle: 'dashed' }} type="button">
                    Reset
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
