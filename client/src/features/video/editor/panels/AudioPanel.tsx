import { useState } from 'react';
import { Settings, Volume2, Mic, Activity, AlignLeft, VolumeX, Loader2 } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

export default function AudioPanel({ clip }: any) {
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const project = useVideoEditorStore((state) => state.project);
  const [processing, setProcessing] = useState(false);

  // Initialize audio effects state if it doesn't exist on the clip
  const effects = clip.audioEffects || {
    fade_in: 0,
    fade_out: 0,
    noise_reduction: false,
    voice_enhance: false,
    normalize_vol: true,
    auto_ducking: false,
    eq: { bass: 0, mid: 0, treble: 0 },
    compressor: { enabled: false, threshold: -20, ratio: 2, attack: 20, release: 250 },
    remove_silence: false
  };

  const updateEffect = (key: any, value: any) => {
    const updated = { ...effects, [key]: value };
    const patch: Record<string, any> = { audioEffects: updated };

    // Sync fade_in/fade_out to audioFade so the FFmpeg export pipeline picks them up
    if (key === 'fade_in' || key === 'fade_out') {
      patch.audioFade = {
        fadeIn: key === 'fade_in' ? value : (effects.fade_in || 0),
        fadeOut: key === 'fade_out' ? value : (effects.fade_out || 0),
      };
    }

    updateClip(clip.id, patch);
  };

  const updateEQ = (key: any, value: any) => {
    updateClip(clip.id, {
      audioEffects: {
        ...effects,
        eq: { ...effects.eq, [key]: value }
      }
    });
  };

  const updateCompressor = (key: any, value: any) => {
    updateClip(clip.id, {
      audioEffects: {
        ...effects,
        compressor: { ...effects.compressor, [key]: value }
      }
    });
  };

  const handleProcessAudio = async () => {
    setProcessing(true);
    try {
      // Get the source url
      const media = project?.media?.find((item: any) => item.id === clip.mediaId);
      const sourceUrl = clip.url || media?.url || media?.serverUrl || '';
      
      if (!sourceUrl) {
        alert("No audio source found.");
        return;
      }

      // We can use apiClient from editorApi.js or just standard fetch to the correct backend route.
      // Standard Vite proxy handles /api, but the route needs to be /api/video/editor/audio/process
      const token = localStorage.getItem('token');
      
      // 1. Save effects to backend (No-op route, but good for future state sync)
      await fetch('/api/video/editor/audio/effects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          project_id: project.id || 'local',
          clip_id: clip.id,
          ...effects
        })
      });

      // 2. Process audio with FFmpeg
      const { volume: _volume, ...effectsToProcess } = effects;
      const res = await fetch('/api/video/editor/audio/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: JSON.stringify({
          audioUrl: sourceUrl,
          effects: { ...effectsToProcess, duration: clip.duration }
        })
      });

      const data = await res.json();
      if (data.success && data.url) {
        // Update the clip's URL to point to the new processed file
        updateClip(clip.id, { url: data.url });
      } else {
        throw new Error(data.error || 'Failed to process audio');
      }

    } catch (err: any) {
      console.error(err);
      alert('Error processing audio: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="ve-prop-form">
      {/* Mute Toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: '#f5f5f7', borderRadius: '8px', marginBottom: '16px' }}>
        <span style={{ fontSize: '13px', fontWeight: 500, color: '#18181b', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {clip.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          Mute Track
        </span>
        <input 
          type="checkbox" 
          checked={!!clip.muted} 
          onChange={(e) => updateClip(clip.id, { muted: e.target.checked })}
          style={{ accentColor: '#4f46e5', width: '16px', height: '16px', margin: 0, cursor: 'pointer' }}
        />
      </div>

      {/* Volume */}
      <label style={{ opacity: clip.muted ? 0.5 : 1, pointerEvents: clip.muted ? 'none' : 'auto' }}>
        <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => updateClip(clip.id, { volume: 1 })} title="Double-click to reset">
          <span><Volume2 size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle', marginTop: '-2px' }} /> Volume</span>
          <strong>{Math.round((clip.volume ?? 1) * 100)}%</strong>
        </span>
        <input className="ve-custom-slider" type="range" min="0" max="2" step="0.05" value={clip.volume ?? 1} onChange={(e) => updateClip(clip.id, { volume: Number(e.target.value) })} />
      </label>

      {/* Fades */}
      <div className="ve-prop-section-label">Fades (seconds)</div>
      <div className="ve-two-col">
        <label>
          <span>Fade In</span>
          <input type="number" step="0.1" min="0" value={effects.fade_in} onChange={(e) => updateEffect('fade_in', Number(e.target.value))} />
        </label>
        <label>
          <span>Fade Out</span>
          <input type="number" step="0.1" min="0" value={effects.fade_out} onChange={(e) => updateEffect('fade_out', Number(e.target.value))} />
        </label>
      </div>

      {/* Enhancements */}
      <div className="ve-prop-section-label">Enhancements</div>
      
      <label style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: '#374151', fontWeight: 500 }}>
          <Activity size={14} color="#6b7280" /> Noise Reduction
        </span>
        <input type="checkbox" checked={effects.noise_reduction} onChange={(e) => updateEffect('noise_reduction', e.target.checked)} style={{ accentColor: '#4f46e5', width: '16px', height: '16px' }} />
      </label>

      <label style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: '#374151', fontWeight: 500 }}>
          <Mic size={14} color="#6b7280" /> Voice Enhance
        </span>
        <input type="checkbox" checked={effects.voice_enhance} onChange={(e) => updateEffect('voice_enhance', e.target.checked)} style={{ accentColor: '#4f46e5', width: '16px', height: '16px' }} />
      </label>

      <label style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: '#374151', fontWeight: 500 }}>
          <AlignLeft size={14} color="#6b7280" /> Normalize Volume
        </span>
        <input type="checkbox" checked={effects.normalize_vol} onChange={(e) => updateEffect('normalize_vol', e.target.checked)} style={{ accentColor: '#4f46e5', width: '16px', height: '16px' }} />
      </label>

      <label style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '13px', color: '#374151', fontWeight: 500 }}>
          <VolumeX size={14} color="#6b7280" /> Auto Ducking (BGM)
        </span>
        <input type="checkbox" checked={effects.auto_ducking} onChange={(e) => updateEffect('auto_ducking', e.target.checked)} style={{ accentColor: '#4f46e5', width: '16px', height: '16px' }} />
      </label>

      {/* Equalizer */}
      <div className="ve-prop-section-label">Equalizer (dB)</div>
      <div className="ve-two-col">
        <label>
          <span>Bass</span>
          <input type="number" step="1" value={effects.eq.bass} onChange={(e) => updateEQ('bass', Number(e.target.value))} />
        </label>
        <label>
          <span>Mid</span>
          <input type="number" step="1" value={effects.eq.mid} onChange={(e) => updateEQ('mid', Number(e.target.value))} />
        </label>
        <label>
          <span>Treble</span>
          <input type="number" step="1" value={effects.eq.treble} onChange={(e) => updateEQ('treble', Number(e.target.value))} />
        </label>
      </div>

      {/* Compressor */}
      <div className="ve-prop-section-label" style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>Compressor</span>
        <input 
          type="checkbox" 
          checked={effects.compressor.enabled} 
          onChange={(e) => updateCompressor('enabled', e.target.checked)}
          style={{ accentColor: '#4f46e5', width: '14px', height: '14px', margin: 0 }} 
        />
      </div>
      {effects.compressor.enabled && (
        <div className="ve-two-col" style={{ marginTop: '8px' }}>
          <label>
            <span>Threshold (dB)</span>
            <input type="number" step="1" max="0" value={effects.compressor.threshold} onChange={(e) => updateCompressor('threshold', Number(e.target.value))} />
          </label>
          <label>
            <span>Ratio</span>
            <input type="number" step="0.1" min="1" value={effects.compressor.ratio} onChange={(e) => updateCompressor('ratio', Number(e.target.value))} />
          </label>
        </div>
      )}

      {/* Apply Button */}
      <button 
        className="ve-generate-action" 
        style={{ marginTop: 24, width: '100%', justifyContent: 'center' }} 
        onClick={handleProcessAudio}
        disabled={processing}
        type="button"
      >
        {processing ? <><Loader2 size={16} className="ve-spin" /> Processing...</> : <><Settings size={16} /> Apply Audio Effects</>}
      </button>

      <button className="ve-secondary-action" style={{ marginTop: 8, width: '100%', justifyContent: 'center', margin: 0 }} type="button">
        Generate Subtitles
      </button>
    </div>
  );
}
