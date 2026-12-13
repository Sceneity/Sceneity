import { useEffect, useMemo, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Download, Film, Loader2, Sparkles, Upload, Wand2, X, ChevronDown, Crosshair } from 'lucide-react';
import { toApiAssetUrl } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { applyVideoVfx } from '../services/editorApi';
import './Panels.css';

const EFFECT_GROUPS = [
  {
    id: 'magic',
    label: 'Magic',
    effects: [
      { id: 'fire_aura', label: 'Fire' },
      { id: 'lightning', label: 'Lightning' },
      { id: 'cinematic_glow', label: 'Glow' },
      { id: 'magic_portal', label: 'Portal' },
    ],
  },
  {
    id: 'nature',
    label: 'Nature',
    effects: [
      { id: 'rain', label: 'Rain' },
      { id: 'smoke', label: 'Fog / smoke' },
      { id: 'butterfly', label: 'Butterflies' },
    ],
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    effects: [
      { id: 'cinematic_glow', label: 'Cinematic glow' },
      { id: 'glitch', label: 'Glitch' },
      { id: 'color_grading', label: 'Color grade' },
      { id: 'anime_power_up', label: 'Anime power' },
    ],
  },
  {
    id: 'action',
    label: 'Action',
    effects: [
      { id: 'lightning', label: 'Sparks' },
      { id: 'fire_aura', label: 'Explosion heat' },
      { id: 'smoke', label: 'Debris smoke' },
    ],
  },
  {
    id: 'ai_edit',
    label: 'AI edit',
    effects: [
      { id: 'cinematic_glow', label: 'Background change' },
      { id: 'glitch', label: 'Object remove/add' },
      { id: 'color_grading', label: 'Style change' },
    ],
  },
];

const MODES = [
  { id: 'overlay', label: 'VFX overlay' },
  { id: 'background', label: 'Background change' },
  { id: 'object_edit', label: 'Object add/remove' },
  { id: 'mask', label: 'Mask-based VFX' },
  { id: 'text_to_vfx', label: 'Text prompt VFX' },
];

const MASK_MODES = [
  { id: 'none', label: 'Full frame' },
  { id: 'subject', label: 'Subject' },
  { id: 'background', label: 'Background' },
  { id: 'selected_area', label: 'Selected area' },
];

const PROMPT_EXAMPLES = [
  'Add realistic blue lightning around the character for 3 seconds. Keep face and body unchanged.',
  'Add cinematic rain and subtle glow. Match camera movement, shadows, and motion blur.',
  'Remove the object in the selected area and naturally fill the background.',
];

function getVideoDuration(file: any) {
  return new Promise((resolve) => {
    if (!file) return resolve(0);
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      URL.revokeObjectURL(objectUrl);
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(0);
    };
    video.src = objectUrl;
  });
}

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
    const handleScroll = (event: any) => {
      if (isOpen && !event.target.closest('.ve-setting-dropdown-menu')) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    if (!isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    setIsOpen(!isOpen);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500 }}>{label}</span>
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen} aria-expanded={isOpen}>
          <span className="ve-setting-dropdown-value">{selectedOption?.label || value}</span>
          <ChevronDown size={16} className={`ve-setting-dropdown-chevron ${isOpen ? 'open' : ''}`} />
        </button>
        {isOpen && createPortal(
          <div className="ve-setting-dropdown-menu" style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 99999 }}>
            {options.map((option: any) => (
              <button
                key={option.id}
                type="button"
                className={`ve-setting-dropdown-option ${option.id === value ? 'active' : ''}`}
                onClick={() => {
                  onChange(option.id);
                  setIsOpen(false);
                }}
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

export default function GenerateVFXPanel({ onClose }: any) {
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const showToast = useVideoEditorStore((state) => state.showToast);
  const currentTime = useVideoEditorStore((state) => state.currentTime);
  const project = useVideoEditorStore((state) => state.project);
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const selectedClip = useVideoEditorStore((state) => state.project?.clips?.find((clip: any) => clip.id === state.selectedClipId));

  const selectedVideoClip = selectedClip?.kind === 'video' ? selectedClip : null;
  const selectedClipUrl = selectedVideoClip?.serverUrl || selectedVideoClip?.url || '';
  const selectedClipDuration = Number(selectedVideoClip?.duration || selectedVideoClip?.metadata?.duration || 0);

  const [videoFile, setVideoFile] = useState<any>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [uploadedDuration, setUploadedDuration] = useState(0);
  const [category, setCategory] = useState('magic');
  const [effectType, setEffectType] = useState('lightning');
  const [vfxMode, setVfxMode] = useState('overlay');
  const [maskMode, setMaskMode] = useState('none');
  const [prompt, setPrompt] = useState(PROMPT_EXAMPLES[0]);
  const [startTime, setStartTime] = useState(Math.max(0, Number(currentTime.toFixed(1)) || 0));
  const [endTime, setEndTime] = useState(Math.max(3, Number((currentTime + 3).toFixed(1)) || 3));
  const [strength, setStrength] = useState(0.8);
  const [resultMedia, setResultMedia] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [note, setNote] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState('');

  const activeSourceUrl = videoFile ? localPreviewUrl : selectedClipUrl;
  const sourceDuration = videoFile ? uploadedDuration : selectedClipDuration;
  const resultPreviewUrl = useMemo(() => (resultMedia?.url ? toApiAssetUrl(resultMedia.url) : ''), [resultMedia]);
  const effectOptions = EFFECT_GROUPS.find((group) => group.id === category)?.effects || EFFECT_GROUPS[0]?.effects || [];

  useEffect(() => {
    if (!effectOptions.some((effect) => effect.id === effectType)) {
      setEffectType(effectOptions[0]?.id || 'cinematic_glow');
    }
  }, [category, effectOptions, effectType]);

  useEffect(() => () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
  }, [localPreviewUrl]);

  useEffect(() => {
    const baseStart = selectedVideoClip ? selectedVideoClip.start : currentTime;
    const nextStart = Math.max(0, Number(baseStart.toFixed(1)) || 0);
    const maxEnd = selectedVideoClip ? selectedVideoClip.start + selectedVideoClip.duration : nextStart + 3;
    setStartTime(nextStart);
    setEndTime(Number(Math.min(maxEnd, nextStart + 3).toFixed(1)));
  }, [selectedClipId, currentTime, selectedVideoClip]);

  const handleFileChange = async (file: any) => {
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      setError('Upload a video file.');
      return;
    }
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    const nextDuration = Number(await getVideoDuration(file)) || 0;
    setVideoFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
    setUploadedDuration(nextDuration);
    setResultMedia(null);
    setJob(null);
    setError('');
    setStartTime(0);
    setEndTime(Number(Math.min(nextDuration || 3, 3).toFixed(1)));
  };

  const handleUseSelectedClip = () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setVideoFile(null);
    setLocalPreviewUrl('');
    setUploadedDuration(0);
    setResultMedia(null);
    setJob(null);
    setError('');
  };

  const handleApply = async () => {
    if (!videoFile && !selectedVideoClip) {
      setError('Select a video clip on the timeline or upload a source video.');
      return;
    }
    if (startTime >= endTime) {
      setError('End time must be greater than start time.');
      return;
    }
    if (sourceDuration && videoFile && endTime > sourceDuration) {
      setError(`End time cannot exceed ${sourceDuration.toFixed(1)}s.`);
      return;
    }

    setIsApplying(true);
    setError('');
    setNote('');

    try {
      const clipRelativeStart = selectedVideoClip && !videoFile ? Math.max(0, startTime - selectedVideoClip.start) : startTime;
      const clipRelativeEnd = selectedVideoClip && !videoFile ? Math.max(clipRelativeStart + 0.25, endTime - selectedVideoClip.start) : endTime;
      const data = await applyVideoVfx({
        videoFile,
        sourceUrl: videoFile ? '' : selectedClipUrl,
        projectId: project?.id || 'local-draft',
        clipId: selectedVideoClip?.id || 'uploaded-source',
        effectType,
        prompt,
        startTime: clipRelativeStart,
        endTime: clipRelativeEnd,
        strength,
        vfxMode,
        maskMode,
      });

      setResultMedia(data.media);
      setJob(data.job);
      setNote(data.note || '');
      showToast('VFX processed');
    } catch (err: any) {
      setError(err.message || 'Failed to apply VFX.');
    } finally {
      setIsApplying(false);
    }
  };

  const handleAddToTimeline = () => {
    if (!resultMedia) return;
    const media = {
      ...resultMedia,
      url: toApiAssetUrl(resultMedia.url),
      serverUrl: resultMedia.serverUrl || resultMedia.url,
    };
    const dropTime = selectedVideoClip && !videoFile ? selectedVideoClip.start : currentTime;
    addMediaToTimeline(media, 'video', dropTime);
    showToast('VFX video added to timeline');
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div><h2>AI Video VFX</h2></div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button"><X size={18} /></button>
        )}
      </div>

      <div className="ve-generate-form">
        <div className="ve-vfx-source-card">
          <div className="ve-vfx-source-head">
            <Film size={16} />
            <span>{videoFile ? videoFile.name : selectedVideoClip ? selectedVideoClip.name || selectedVideoClip.originalName || 'Selected timeline clip' : 'No timeline video selected'}</span>
          </div>
          {activeSourceUrl ? (
            <video src={toApiAssetUrl(activeSourceUrl)} controls preload="metadata" />
          ) : (
            <div className="ve-generate-empty"><Film size={28} strokeWidth={1.5} /><span>Select a video clip in the timeline.</span></div>
          )}
          <div className="ve-vfx-source-actions">
            <label className="ve-vfx-upload-inline">
              <input type="file" accept="video/*" onChange={(event) => handleFileChange(event.target.files?.[0])} />
              <Upload size={14} />
              Upload
            </label>
            {videoFile && selectedVideoClip && (
              <button type="button" className="ve-vfx-lite-btn" onClick={handleUseSelectedClip}>Use selected clip</button>
            )}
          </div>
        </div>

        <VeSettingDropdown label="VFX mode" value={vfxMode} onChange={setVfxMode} options={MODES} />
        <VeSettingDropdown label="Category" value={category} onChange={setCategory} options={EFFECT_GROUPS.map(({ id, label }) => ({ id, label }))} />
        <VeSettingDropdown label="Effect" value={effectType} onChange={setEffectType} options={effectOptions} />

        <label>
          <span>AI prompt</span>
          <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Add magical fire around the hand" rows={4} />
        </label>

        <div className="ve-vfx-examples">
          {PROMPT_EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => setPrompt(example)}>
              <Wand2 size={12} />
              {example}
            </button>
          ))}
        </div>

        <VeSettingDropdown label="Mask / area" value={maskMode} onChange={setMaskMode} options={MASK_MODES} />
        {maskMode === 'selected_area' && (
          <div className="ve-vfx-meta"><Crosshair size={13} /> Area selection is saved as a job setting in this MVP. Canvas mask drawing can plug into the same field.</div>
        )}

        <div className="ve-two-col">
          <label>
            <span>Start</span>
            <input type="number" min="0" step="0.1" value={startTime} onChange={(event) => setStartTime(Math.max(0, Number(event.target.value) || 0))} />
          </label>
          <label>
            <span>End</span>
            <input type="number" min="0.1" step="0.1" value={endTime} onChange={(event) => setEndTime(Math.max(0.1, Number(event.target.value) || 0.1))} />
          </label>
        </div>

        <label>
          <span className="ve-vfx-range-label" onDoubleClick={() => setStrength(0.8)} title="Double-click to reset">
            <span>Intensity</span>
            <strong>{strength.toFixed(1)}</strong>
          </span>
          <input className="ve-custom-slider" type="range" min="0" max="1" step="0.1" value={strength} onChange={(event) => setStrength(Number(event.target.value))} />
        </label>

        {sourceDuration > 0 && <div className="ve-vfx-meta">Source duration: {sourceDuration.toFixed(1)}s</div>}
        {error && <div className="ve-generate-error">{error}</div>}

        <button className="ve-generate-action" type="button" onClick={handleApply} disabled={isApplying}>
          {isApplying ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
          {isApplying ? 'Generating VFX...' : 'Generate VFX'}
        </button>

        {resultMedia && (
          <div className="ve-generated-result">
            <video src={resultPreviewUrl} controls preload="metadata" />
            {job && <div className="ve-vfx-meta">Job {job.status}: {job.effectType} / {job.vfxMode}</div>}
            {note && <div className="ve-vfx-note">{note}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button className="ve-secondary-action" type="button" onClick={handleAddToTimeline} style={{ margin: 0 }}>
                <Film size={16} />
                Add to timeline
              </button>
              <a className="ve-secondary-action" href={resultPreviewUrl} download style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', textDecoration: 'none' }}>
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
