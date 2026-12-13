import React, { useState, useMemo } from 'react';
import { X, Eraser, Sparkles, Loader2, Film, Layers, Download, Square, Check } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateInpaintingApi } from '../services/editorApi';
import { toApiAssetUrl } from '../constants';
import './Panels.css';

const EMPTY_CLIPS: any[] = [];

const PRESET_REGIONS = [
  { id: 'top-right', label: 'Top Right', bbox: { x: 1000, y: 30, w: 240, h: 80 } },
  { id: 'top-left', label: 'Top Left', bbox: { x: 40, y: 30, w: 240, h: 80 } },
  { id: 'center', label: 'Center', bbox: { x: 480, y: 260, w: 320, h: 200 } },
  { id: 'bottom-right', label: 'Bottom Right', bbox: { x: 1000, y: 620, w: 240, h: 80 } },
  { id: 'bottom-left', label: 'Bottom Left', bbox: { x: 40, y: 620, w: 240, h: 80 } },
  { id: 'custom', label: 'Custom', bbox: { x: 50, y: 50, w: 160, h: 100 } },
];

export default function InpaintingPanel({ onClose }: any) {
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
  const [activePreset, setActivePreset] = useState('top-right');
  const [bbox, setBbox] = useState({ x: 1000, y: 30, w: 240, h: 80 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedMedia, setGeneratedMedia] = useState<any>(null);
  const [error, setError] = useState('');

  const effectiveSourceId = selectedSourceId || activeClip?.id || '';
  const currentSourceClip = videoClips.find((c: any) => c.id === effectiveSourceId) || activeClip;
  const activeSourceUrl = currentSourceClip?.serverUrl || currentSourceClip?.url || '';

  const handlePresetSelect = (preset: any) => {
    setActivePreset(preset.id);
    setBbox(preset.bbox);
  };

  const handleInpaint = async () => {
    if (!currentSourceClip || !activeSourceUrl) {
      setError('Please select a video clip from your timeline.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const data = await generateInpaintingApi({
        sourceUrl: activeSourceUrl,
        projectId,
        clipId: currentSourceClip.id,
        bbox,
      });

      if (data?.media) {
        setGeneratedMedia(data.media);
        showToast?.('Watermark / object removed successfully!', 'success');
      } else {
        throw new Error('No media returned from server.');
      }
    } catch (err: any) {
      console.error('Inpainting error:', err);
      setError(err.message || 'Failed to remove object from video.');
      showToast?.(err.message || 'Inpainting failed', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddToTimeline = () => {
    if (!generatedMedia) return;

    const newClip = {
      id: createId(),
      name: 'Inpainted Video',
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
    showToast?.('Inpainted clip added to timeline!', 'success');
    if (onClose) onClose();
  };

  return (
    <aside className="ve-generate-panel">
      {/* Panel Header */}
      <div className="ve-panel-header">
        <div>
          <h2>AI Video Inpainting</h2>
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

        {/* Target Presets */}
        <label>
          <span>Target Region Preset</span>
          <div className="ve-chip-grid">
            {PRESET_REGIONS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`ve-chip-btn ${activePreset === preset.id ? 'active' : ''}`}
                onClick={() => handlePresetSelect(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </label>

        {/* Bounding Box Coordinates */}
        <div className="ve-two-col">
          <label>
            <span className="ve-vfx-range-label">
              <span>X Offset</span>
              <strong>{bbox.x}px</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="0"
              max="1280"
              value={bbox.x}
              onChange={(e) => {
                setActivePreset('custom');
                setBbox({ ...bbox, x: Number(e.target.value) });
              }}
            />
          </label>

          <label>
            <span className="ve-vfx-range-label">
              <span>Y Offset</span>
              <strong>{bbox.y}px</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="0"
              max="720"
              value={bbox.y}
              onChange={(e) => {
                setActivePreset('custom');
                setBbox({ ...bbox, y: Number(e.target.value) });
              }}
            />
          </label>
        </div>

        <div className="ve-two-col">
          <label>
            <span className="ve-vfx-range-label">
              <span>Width</span>
              <strong>{bbox.w}px</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="10"
              max="500"
              value={bbox.w}
              onChange={(e) => {
                setActivePreset('custom');
                setBbox({ ...bbox, w: Number(e.target.value) });
              }}
            />
          </label>

          <label>
            <span className="ve-vfx-range-label">
              <span>Height</span>
              <strong>{bbox.h}px</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="10"
              max="400"
              value={bbox.h}
              onChange={(e) => {
                setActivePreset('custom');
                setBbox({ ...bbox, h: Number(e.target.value) });
              }}
            />
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0' }}>
          <span style={{ fontSize: '12px', color: '#64748b' }}>Estimated Cost</span>
          <span className="ve-badge-credit">
            <Sparkles size={11} />
            30 Credits
          </span>
        </div>

        {error && <div className="ve-generate-error">{error}</div>}

        {/* Primary Action Button */}
        <button
          className="ve-generate-action"
          type="button"
          onClick={handleInpaint}
          disabled={isProcessing || !currentSourceClip}
        >
          {isProcessing ? <Loader2 className="ve-spin" size={16} /> : <Eraser size={16} />}
          {isProcessing ? 'Removing Object...' : 'Remove Object / Watermark'}
        </button>

        {/* Result Preview & Actions */}
        {generatedMedia && (
          <div className="ve-generated-result">
            <video src={toApiAssetUrl(generatedMedia.url)} controls preload="metadata" style={{ width: '100%', borderRadius: '6px' }} />
            <div className="ve-vfx-meta">Inpainted Video ready</div>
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
                download="inpainted_video.mp4"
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
