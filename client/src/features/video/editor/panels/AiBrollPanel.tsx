import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Film, Loader2, Sparkles, ChevronDown, ListPlus, AlignLeft } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateBroll, generateBrollFromScript } from '../services/editorApi';
import './Panels.css';

const DURATION_PRESETS = [
  { id: 5, label: '5s' },
  { id: 8, label: '8s' },
  { id: 10, label: '10s' },
];

const STYLE_PRESETS = [
  { id: 'Cinematic', label: 'Cinematic' },
  { id: 'Documentary', label: 'Documentary' },
  { id: 'Travel', label: 'Travel' },
  { id: 'Luxury', label: 'Luxury' },
  { id: 'Nature', label: 'Nature' },
  { id: 'Cyberpunk', label: 'Cyberpunk' },
];

const CAMERA_ANGLES = [
  { id: 'Drone', label: 'Drone / Aerial' },
  { id: 'Close-up', label: 'Close-up' },
  { id: 'Wide Shot', label: 'Wide Shot' },
  { id: 'Tracking Shot', label: 'Tracking Shot' },
  { id: 'Handheld', label: 'Handheld / Shaky' },
  { id: 'Low Angle', label: 'Low Angle' },
];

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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOpen = () => {
    if (!isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      setCoords({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    setIsOpen(!isOpen);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
      <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500 }}>{label}</span>
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen}>
          <span className="ve-setting-dropdown-value">{selectedOption?.label || value}</span>
          <ChevronDown size={16} />
        </button>
        {isOpen && createPortal(
          <div className="ve-setting-dropdown-menu" style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 99999 }}>
            {options.map((option: any) => (
              <button
                key={option.id}
                type="button"
                className={`ve-setting-dropdown-option ${option.id === value ? 'active' : ''}`}
                onClick={() => { onChange(option.id); setIsOpen(false); }}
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

export default function AiBrollPanel({ onClose }: any) {
  const showToast = useVideoEditorStore((state) => state.showToast);
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const currentTime = useVideoEditorStore((state) => state.currentTime);
  const projectId = useVideoEditorStore((state) => state.project?.id);

  const [mode, setMode] = useState('single'); // 'single' | 'script'
  
  const [prompt, setPrompt] = useState('');
  const [script, setScript] = useState('');
  
  const [duration, setDuration] = useState(5);
  const [style, setStyle] = useState('Cinematic');
  const [cameraAngle, setCameraAngle] = useState('Drone');

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateSingle = async () => {
    if (!prompt) return setError('Prompt is required.');
    
    setIsGenerating(true);
    setError('');

    try {
      const media = await generateBroll({
        projectId,
        prompt,
        duration,
        style,
        cameraAngle,
        provider: 'Wan 2.1'
      });

      if (!media) throw new Error('Failed to generate B-Roll.');

      // Auto Insert into Timeline at playhead
      addMediaToTimeline(media, 'video', currentTime);
      showToast('B-Roll generated and added to timeline!');
      
      if (onClose) onClose();
    } catch (err: any) {
      setError(err.message || 'Generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateScript = async () => {
    if (!script) return setError('Script is required.');
    
    setIsGenerating(true);
    setError('');

    try {
      const clips = await generateBrollFromScript({
        projectId,
        script,
        provider: 'Wan 2.1'
      });

      if (!clips || clips.length === 0) throw new Error('Failed to parse script or generate B-Roll scenes.');

      // Auto insert clips sequentially starting at playhead
      let nextStart = currentTime;
      for (const clip of clips) {
        // 1. Add the B-Roll Video with a default fade transition
        const brollMedia = { ...clip, transition: 'fade' };
        addMediaToTimeline(brollMedia, 'video', nextStart);
        
        // 2. Add the Auto-Caption (Text) for the scene
        const captionMedia = {
          id: `caption_${clip.id}`,
          kind: 'text',
          name: `Caption: ${clip.sceneText.substring(0, 15)}...`,
          content: clip.sceneText,
          metadata: { duration: clip.duration },
          style: { fontSize: 32, color: '#ffffff', backgroundColor: 'rgba(0,0,0,0.5)', padding: 8, borderRadius: 8 },
          x: 50,
          y: 85, // Position near bottom
          animation: 'Typewriter Effect'
        };
        addMediaToTimeline(captionMedia, 'text', nextStart);

        nextStart += clip.duration;
      }
      
      showToast(`${clips.length} scenes and captions generated!`);
      if (onClose) onClose();
    } catch (err: any) {
      setError(err.message || 'Script generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>AI B-Roll</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-tabs" style={{ display: 'flex', gap: '8px', padding: '0 20px', marginBottom: '16px' }}>
        <button
          className={`ve-generate-tab-btn ${mode === 'single' ? 'active' : ''}`}
          onClick={() => setMode('single')}
          type="button"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', borderRadius: '8px', background: mode === 'single' ? '#f4f4f5' : 'transparent', border: '1px solid', borderColor: mode === 'single' ? '#e4e4e7' : 'transparent', fontWeight: 500 }}
        >
          <Film size={14} /> Single Clip
        </button>
        <button
          className={`ve-generate-tab-btn ${mode === 'script' ? 'active' : ''}`}
          onClick={() => setMode('script')}
          type="button"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', borderRadius: '8px', background: mode === 'script' ? '#f4f4f5' : 'transparent', border: '1px solid', borderColor: mode === 'script' ? '#e4e4e7' : 'transparent', fontWeight: 500 }}
        >
          <AlignLeft size={14} /> From Script
        </button>
      </div>

      <div className="ve-generate-form">
        {mode === 'single' ? (
          <>
            <div className="ve-setting-group">
              <label>Scene Prompt</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A cinematic drone shot flying over New York City skyline during golden hour..."
                className="ve-textarea"
                rows={4}
                disabled={isGenerating}
              />
            </div>
            
            <VeSettingDropdown label="Duration" value={duration} onChange={setDuration} options={DURATION_PRESETS} />
            <VeSettingDropdown label="Style" value={style} onChange={setStyle} options={STYLE_PRESETS} />
            <VeSettingDropdown label="Camera Angle" value={cameraAngle} onChange={setCameraAngle} options={CAMERA_ANGLES} />
            
            {error && <div className="ve-generate-error">{error}</div>}

            <button 
              className="ve-generate-action" 
              type="button" 
              onClick={handleGenerateSingle} 
              disabled={isGenerating || !prompt}
            >
              {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
              {isGenerating ? 'Generating B-Roll...' : 'Generate & Insert'}
            </button>
          </>
        ) : (
          <>
            <div className="ve-vfx-meta" style={{ marginBottom: '16px' }}>
              <ListPlus size={16} />
              Paste your voiceover script. AI will automatically split it into scenes, generate B-Roll for each, and sequence them on your timeline.
            </div>

            <div className="ve-setting-group">
              <label>Full Script</label>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Welcome to New York. The city that never sleeps. We'll start in Times Square, then fly over Central Park..."
                className="ve-textarea"
                rows={10}
                disabled={isGenerating}
              />
            </div>
            
            {error && <div className="ve-generate-error">{error}</div>}

            <button 
              className="ve-generate-action" 
              type="button" 
              onClick={handleGenerateScript} 
              disabled={isGenerating || !script}
            >
              {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
              {isGenerating ? 'Generating Scenes...' : 'Auto-Generate All Scenes'}
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
