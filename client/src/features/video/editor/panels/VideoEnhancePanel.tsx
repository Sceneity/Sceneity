import React, { useState, useMemo } from 'react';
import { X, Sparkles, Zap, Loader2, Film, ArrowUpRight, Download, Layers, Play } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateInterpolationApi } from '../services/editorApi';
import { toApiAssetUrl } from '../constants';
import './Panels.css';

const EMPTY_CLIPS: any[] = [];

export default function VideoEnhancePanel({ onClose }: any) {
  const showToast = useVideoEditorStore((state) => state.showToast);
  const addClip = useVideoEditorStore((state) => state.addClip);
  const clips = useVideoEditorStore((state) => state.project?.clips) || EMPTY_CLIPS;
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const currentTime = useVideoEditorStore((state) => state.currentTime) || 0;
  const projectId = useVideoEditorStore((state) => state.project?.id) || 'local-draft';

  const videoClips = useMemo(() => {
    return clips.filter((c: any) => c.kind === 'video' && (c.serverUrl || c.url));
  }, [clips]);

  const activeClip = videoClips.find((c: any) => c.id === selectedClipId) || videoClips[0];
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [enhanceMode, setEnhanceMode] = useState('60fps'); // '60fps' | 'upscale'
  const [targetFps, setTargetFps] = useState(60);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedMedia, setGeneratedMedia] = useState<any>(null);
  const [error, setError] = useState('');

  const effectiveSourceId = selectedSourceId || activeClip?.id || '';
  const currentSourceClip = videoClips.find((c: any) => c.id === effectiveSourceId) || activeClip;
  const activeSourceUrl = currentSourceClip?.serverUrl || currentSourceClip?.url || '';

  const handleEnhance = async () => {
    if (!currentSourceClip || !activeSourceUrl) {
      setError('Please select a video clip from your timeline.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const data = await generateInterpolationApi({
        sourceUrl: activeSourceUrl,
        projectId,
        clipId: currentSourceClip.id,
        targetFps: Number(targetFps) || 60,
      });

      if (data?.media) {
        setGeneratedMedia(data.media);
        showToast?.('Video enhanced to 60 FPS successfully!', 'success');
      } else {
        throw new Error('No media returned from server.');
      }
    } catch (err: any) {
      console.error('Enhancement error:', err);
      setError(err.message || 'Failed to enhance video.');
      showToast?.(err.message || 'Enhancement failed', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddToTimeline = () => {
    if (!generatedMedia) return;

    const newClip = {
      id: createId(),
      name: enhanceMode === '60fps' ? '60 FPS Smooth Video' : '4K Upscaled Video',
      kind: 'video',
      url: generatedMedia.url,
      serverUrl: generatedMedia.serverUrl || generatedMedia.url,
      start: currentTime,
      duration: currentSourceClip?.duration || 5,
      mediaOffset: 0,
      track: 1,
      volume: 1,
      muted: false,
    };

    addClip(newClip);
    showToast?.('Enhanced video clip added to timeline!', 'success');
    if (onClose) onClose();
  };

  return (
    <aside className="ve-generate-panel">
      {/* Panel Header */}
      <div className="ve-panel-header">
        <div>
          <h2>AI Video Enhancer</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form">
        {/* Source Video Selection Card */}
        <div className="ve-vfx-source-card">
          <div className="ve-vfx-source-head">
            <Film size={16} />
            <span>
              {currentSourceClip ? currentSourceClip.name || `Clip #${currentSourceClip.id.slice(0, 6)}` : 'No timeline video selected'}
            </span>
          </div>

          {activeSourceUrl ? (
            <video src={toApiAssetUrl(activeSourceUrl)} controls preload="metadata" style={{ width: '100%', maxHeight: '140px', borderRadius: '6px', background: '#000' }} />
          ) : (
            <div className="ve-generate-empty">
              <Film size={28} strokeWidth={1.5} />
              <span>Add or select a video on the timeline.</span>
            </div>
          )}

          {videoClips.length > 1 && (
            <div style={{ marginTop: '8px' }}>
              <select
                className="ve-voiceover-select"
                value={effectiveSourceId}
                onChange={(e) => setSelectedSourceId(e.target.value)}
              >
                {videoClips.map((clip: any) => (
                  <option key={clip.id} value={clip.id}>
                    {clip.name || `Clip #${clip.id.slice(0, 6)}`} ({(clip.duration || 5).toFixed(1)}s)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Mode Selector */}
        <label>
          <span>Enhancement Type</span>
          <div className="ve-chip-grid-2">
            <button
              type="button"
              className={`ve-chip-card ${enhanceMode === '60fps' ? 'active' : ''}`}
              onClick={() => setEnhanceMode('60fps')}
            >
              <div className="ve-chip-card-head">
                <Film size={14} color={enhanceMode === '60fps' ? '#2563eb' : '#64748b'} />
                <span>60 FPS Interpolate</span>
              </div>
              <div className="ve-chip-card-desc">AI motion estimation smoothing.</div>
            </button>

            <button
              type="button"
              className={`ve-chip-card ${enhanceMode === 'upscale' ? 'active' : ''}`}
              onClick={() => setEnhanceMode('upscale')}
            >
              <div className="ve-chip-card-head">
                <ArrowUpRight size={14} color={enhanceMode === 'upscale' ? '#2563eb' : '#64748b'} />
                <span>4K Super-Res</span>
              </div>
              <div className="ve-chip-card-desc">Neural resolution & texture upscale.</div>
            </button>
          </div>
        </label>

        {/* Frame Rate / Quality Slider */}
        {enhanceMode === '60fps' && (
          <label>
            <span className="ve-vfx-range-label">
              <span>Target Framerate</span>
              <strong>{targetFps} FPS</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="30"
              max="120"
              step="30"
              value={targetFps}
              onChange={(e) => setTargetFps(Number(e.target.value))}
            />
          </label>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
          <span style={{ fontSize: '12px', color: '#64748b' }}>Estimated Cost</span>
          <span className="ve-badge-credit">
            <Zap size={11} />
            {enhanceMode === '60fps' ? '25 Credits' : '40 Credits'}
          </span>
        </div>

        {error && <div className="ve-generate-error">{error}</div>}

        {/* Primary Action Button */}
        <button
          className="ve-generate-action"
          type="button"
          onClick={handleEnhance}
          disabled={isProcessing || !currentSourceClip}
        >
          {isProcessing ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
          {isProcessing ? 'Synthesizing Frames...' : 'Enhance Video'}
        </button>

        {/* Result Preview & Actions */}
        {generatedMedia && (
          <div className="ve-generated-result">
            <video src={toApiAssetUrl(generatedMedia.url)} controls preload="metadata" style={{ width: '100%', borderRadius: '6px' }} />
            <div className="ve-vfx-meta">Enhanced Video (60 FPS) ready</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                className="ve-secondary-action"
                type="button"
                onClick={handleAddToTimeline}
                style={{ margin: 0 }}
              >
                <Layers size={16} />
                Add to timeline
              </button>
              <a
                className="ve-secondary-action"
                href={toApiAssetUrl(generatedMedia.url)}
                download="enhanced_60fps.mp4"
                style={{
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                }}
              >
                <Download size={16} />
                Export video
              </a>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
