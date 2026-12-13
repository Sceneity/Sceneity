import React, { useState, useMemo } from 'react';
import { X, Scissors, Sparkles, Loader2, Film, Layers, Download, Palette, Check } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateBgRemovalApi } from '../services/editorApi';
import { toApiAssetUrl } from '../constants';
import './Panels.css';

const EMPTY_CLIPS: any[] = [];

const KEY_COLOR_PRESETS = [
  { id: 'green', label: 'Green Screen', color: '#22c55e', hex: '0x00FF00' },
  { id: 'blue', label: 'Blue Screen', color: '#3b82f6', hex: '0x0000FF' },
  { id: 'custom', label: 'Custom', color: '#ec4899', hex: 'custom' },
];

export default function BackgroundRemovalPanel({ onClose }: any) {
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
  const [outputFormat, setOutputFormat] = useState('webm'); // 'webm' (alpha) | 'mp4'
  const [keyColorPreset, setKeyColorPreset] = useState('green');
  const [customKeyColor, setCustomKeyColor] = useState('#00FF00');
  const [backgroundColor, setBackgroundColor] = useState('#000000');
  const [similarity, setSimilarity] = useState(0.3);
  const [blend, setBlend] = useState(0.1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedMedia, setGeneratedMedia] = useState<any>(null);
  const [error, setError] = useState('');

  const effectiveSourceId = selectedSourceId || activeClip?.id || '';
  const currentSourceClip = videoClips.find((c: any) => c.id === effectiveSourceId) || activeClip;
  const activeSourceUrl = currentSourceClip?.serverUrl || currentSourceClip?.url || '';

  const getKeyColorHex = () => {
    if (keyColorPreset === 'green') return '0x00FF00';
    if (keyColorPreset === 'blue') return '0x0000FF';
    return customKeyColor.replace('#', '0x');
  };

  const handleRemoveBg = async () => {
    if (!currentSourceClip || !activeSourceUrl) {
      setError('Please select a video clip from your timeline.');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const data = await generateBgRemovalApi({
        sourceUrl: activeSourceUrl,
        projectId,
        clipId: currentSourceClip.id,
        format: outputFormat,
        keyColor: getKeyColorHex(),
        similarity: Number(similarity) || 0.3,
        blend: Number(blend) || 0.1,
        backgroundColor: backgroundColor.replace('#', '0x'),
      });

      if (data?.media) {
        setGeneratedMedia(data.media);
        showToast?.('Background removed successfully!', 'success');
      } else {
        throw new Error('No media returned from server.');
      }
    } catch (err: any) {
      console.error('Background removal error:', err);
      setError(err.message || 'Failed to remove video background.');
      showToast?.(err.message || 'Background removal failed', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddToTimeline = () => {
    if (!generatedMedia) return;

    const newClip = {
      id: createId(),
      name: outputFormat === 'webm' ? 'Transparent Alpha Clip' : 'Background Removed Clip',
      kind: 'video',
      url: generatedMedia.url,
      serverUrl: generatedMedia.serverUrl || generatedMedia.url,
      start: currentTime,
      duration: currentSourceClip?.duration || 5,
      mediaOffset: 0,
      track: 2, // Upper overlay track
      volume: 1,
      muted: false,
    };

    addClip(newClip);
    showToast?.('Background-removed clip added to Track 2!', 'success');
    if (onClose) onClose();
  };

  return (
    <aside className="ve-generate-panel">
      {/* Panel Header */}
      <div className="ve-panel-header">
        <div>
          <h2>Neural Green Screen</h2>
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

        {/* Output Mode Selector */}
        <label>
          <span>Output Format</span>
          <div className="ve-chip-grid-2">
            <button
              type="button"
              className={`ve-chip-card ${outputFormat === 'webm' ? 'active' : ''}`}
              onClick={() => setOutputFormat('webm')}
            >
              <div className="ve-chip-card-head">
                <Scissors size={14} color={outputFormat === 'webm' ? '#2563eb' : '#64748b'} />
                <span>Transparent Alpha</span>
              </div>
              <div className="ve-chip-card-desc">WebM VP9 transparent overlay track.</div>
            </button>

            <button
              type="button"
              className={`ve-chip-card ${outputFormat === 'mp4' ? 'active' : ''}`}
              onClick={() => setOutputFormat('mp4')}
            >
              <div className="ve-chip-card-head">
                <Palette size={14} color={outputFormat === 'mp4' ? '#2563eb' : '#64748b'} />
                <span>Solid Replace</span>
              </div>
              <div className="ve-chip-card-desc">Replace background with solid color.</div>
            </button>
          </div>
        </label>

        {/* Key Color Presets */}
        <label>
          <span>Key / Chroma Color</span>
          <div className="ve-chip-grid">
            {KEY_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`ve-chip-btn ${keyColorPreset === preset.id ? 'active' : ''}`}
                onClick={() => setKeyColorPreset(preset.id)}
              >
                <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: preset.color, marginBottom: '3px' }} />
                {preset.label}
              </button>
            ))}
          </div>

          {keyColorPreset === 'custom' && (
            <div className="ve-color-picker-row">
              <input
                type="color"
                className="ve-color-picker-input"
                value={customKeyColor}
                onChange={(e) => setCustomKeyColor(e.target.value)}
              />
              <input
                type="text"
                className="ve-color-hex-input"
                value={customKeyColor}
                onChange={(e) => setCustomKeyColor(e.target.value)}
              />
            </div>
          )}
        </label>

        {/* Sliders */}
        <label>
          <span className="ve-vfx-range-label">
            <span>Color Similarity Threshold</span>
            <strong>{(similarity * 100).toFixed(0)}%</strong>
          </span>
          <input
            className="ve-custom-slider"
            type="range"
            min="0.05"
            max="0.8"
            step="0.01"
            value={similarity}
            onChange={(e) => setSimilarity(Number(e.target.value))}
          />
        </label>

        <label>
          <span className="ve-vfx-range-label">
            <span>Edge Softness / Blend</span>
            <strong>{(blend * 100).toFixed(0)}%</strong>
          </span>
          <input
            className="ve-custom-slider"
            type="range"
            min="0.01"
            max="0.5"
            step="0.01"
            value={blend}
            onChange={(e) => setBlend(Number(e.target.value))}
          />
        </label>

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
          onClick={handleRemoveBg}
          disabled={isProcessing || !currentSourceClip}
        >
          {isProcessing ? <Loader2 className="ve-spin" size={16} /> : <Scissors size={16} />}
          {isProcessing ? 'Removing Background...' : 'Remove Background'}
        </button>

        {/* Result Preview & Actions */}
        {generatedMedia && (
          <div className="ve-generated-result">
            <div style={{ background: 'repeating-conic-gradient(#808080 0% 25%, #ffffff 0% 50%) 50% / 16px 16px', borderRadius: '6px', overflow: 'hidden' }}>
              <video src={toApiAssetUrl(generatedMedia.url)} controls preload="metadata" style={{ width: '100%', display: 'block' }} />
            </div>
            <div className="ve-vfx-meta">Background removed clip ready</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                className="ve-secondary-action"
                type="button"
                onClick={handleAddToTimeline}
                style={{ margin: 0 }}
              >
                <Layers size={16} />
                Add overlay to timeline (Track 2)
              </button>
              <a
                className="ve-secondary-action"
                href={toApiAssetUrl(generatedMedia.url)}
                download="bg_removed_video.webm"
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
