import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Music, Loader2, Plus, X, Download, Trash2, ChevronDown } from 'lucide-react';
import { generateSong } from '../services/editorApi';
import { useVideoEditorStore } from '../store/useVideoEditorStore';

const DURATION_PRESETS = [
  { id: '8', label: '8 Seconds' },
  { id: '15', label: '15 Seconds' },
  { id: '30', label: '30 Seconds' }
];

const VeSettingDropdown = ({ label, value, options, onChange, showRatio = false }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<any>(null);
  const selectedOption = options.find((option: any) => option.id === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      const isInsideThisContainer = dropdownRef.current && dropdownRef.current.contains(event.target);
      const isInsideAnyMenu = event.target.closest('.ve-setting-dropdown-menu');
      
      if (!isInsideThisContainer && !isInsideAnyMenu) {
        setIsOpen(false);
      }
    };
    
    const handleScroll = (e: any) => {
      if (isOpen && !e.target.closest('.ve-setting-dropdown-menu')) {
        setIsOpen(false);
      }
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
      <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500, letterSpacing: '-0.01em' }}>{label}</span>
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button
          className="ve-setting-dropdown-btn"
          type="button"
          onClick={toggleOpen}
          aria-expanded={isOpen}
        >
          <span className="ve-setting-dropdown-value">
            {showRatio && (
              <span className="ve-ratio-preview-wrap">
                <span className={`ve-ratio-preview ve-ratio-${String(selectedOption.id).replace(':', '-')}`} />
              </span>
            )}
            <span>{selectedOption?.label || value}</span>
          </span>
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
                <span className="ve-setting-dropdown-option-main">
                  {showRatio && (
                    <span className="ve-ratio-preview-wrap">
                      <span className={`ve-ratio-preview ve-ratio-${String(option.id).replace(':', '-')}`} />
                    </span>
                  )}
                  <span>{option.label}</span>
                </span>
              </button>
            ))}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
};

export default function GenerateSongPanel({ onClose }: any) {
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const showToast = useVideoEditorStore((state) => state.showToast);

  const generatedSongs = useVideoEditorStore((state) => state.generatedSongs || []);
  const addGeneratedSong = useVideoEditorStore((state) => state.addGeneratedSong);
  const deleteGeneratedSong = useVideoEditorStore((state) => state.deleteGeneratedSong);

  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState('8');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError('');

    try {
      const media = await generateSong({
        prompt: prompt.trim(),
        duration: Number(duration),
      });

      if (!media || !media.url) {
        throw new Error('Server did not return valid audio media.');
      }

      addGeneratedSong(media);
      showToast('Song generated successfully');
    } catch (err: any) {
      setError(err.message || 'Song generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToEditor = (audio: any) => {
    addMediaToTimeline(audio, 'audio');
    showToast('Song added to timeline');
  };

  const handleDownloadGenerated = async (urlToDownload: any) => {
    if (!urlToDownload) return;
    try {
      const response = await fetch(urlToDownload);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI-Song-${Date.now()}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed', err);
      window.open(urlToDownload, '_blank');
    }
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>AI Song</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form">
        <label>
          <span>Musical Prompt</span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="E.g., A cinematic orchestral track with building tension..."
            rows={6}
          />
        </label>

        <VeSettingDropdown
          label="Duration"
          value={duration}
          onChange={setDuration}
          options={DURATION_PRESETS}
        />

        <button
          className="ve-generate-action"
          type="button"
          disabled={!prompt.trim() || isGenerating}
          onClick={handleGenerate}
        >
          {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Music size={16} />}
          Generate Song
        </button>

        {error && <div className="ve-generate-error">{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {generatedSongs.map((audio: any, idx: any) => (
            <div key={idx} className="ve-generated-result">
              <div style={{ padding: '12px', background: '#f5f5f7', borderRadius: '8px' }}>
                <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '8px', color: '#18181b' }}>
                  {audio.originalName || 'AI Song'}
                </div>
                <audio 
                  src={audio.url} 
                  controls
                  style={{ width: '100%', height: '36px' }}
                />
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button className="ve-secondary-action" type="button" onClick={() => handleAddToEditor(audio)} disabled={isGenerating} style={{ margin: 0, width: '100%' }}>
                  <Plus size={16} />
                  Add to timeline
                </button>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="ve-secondary-action" type="button" onClick={() => handleDownloadGenerated(audio.url)} style={{ margin: 0, flex: 1 }}>
                    <Download size={16} />
                    Save
                  </button>
                  <button className="ve-danger" type="button" onClick={() => deleteGeneratedSong(audio.url)} style={{ margin: 0, flex: 1 }}>
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
