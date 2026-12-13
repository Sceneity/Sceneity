import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Image as ImageIcon, Loader2, Plus, Sparkles, X, Download, Trash2, ChevronDown } from 'lucide-react';
import api from '../services/editorApi';
import { useVideoEditorStore } from '../store/useVideoEditorStore';

const RATIO_PRESETS = [
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
  { id: '1:1', label: '1:1' },
];

const STYLE_PRESETS = [
  { id: 'none', label: 'None' },
  { id: 'photorealistic', label: 'Photorealistic' },
  { id: 'digital-art', label: 'Digital Art' },
  { id: 'anime', label: 'Anime' },
  { id: '3d-render', label: '3D Render' }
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

async function generateImage({ prompt, style, aspectRatio }: any) {
  let width = 1024, height = 1024;
  if (aspectRatio === '16:9') { width = 1280; height = 720; }
  else if (aspectRatio === '9:16') { width = 720; height = 1280; }

  const { data } = await api.post('image/design', {
    prompt,
    style,
    width,
    height,
    provider: 'fal'
  }, { timeout: 60000 });

  return data;
}

async function importGeneratedImageUrl({ url, originalName }: any) {
  const { data } = await api.post('video/editor/import-url', { url, originalName });
  return data.media;
}

export default function GenerateImagePanel({ onClose }: any) {
  const aspectRatioStore = useVideoEditorStore((state) => state.aspectRatio);
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);

  const showToast = useVideoEditorStore((state) => state.showToast);
  
  const generatedImages = useVideoEditorStore((state) => state.generatedImages || []);
  const addGeneratedImage = useVideoEditorStore((state) => state.addGeneratedImage);
  const deleteGeneratedImage = useVideoEditorStore((state) => state.deleteGeneratedImage);

  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('none');
  const [ratio, setRatio] = useState(aspectRatioStore || '16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError('');

    try {
      const result = await generateImage({
        prompt: prompt.trim(),
        style,
        aspectRatio: ratio,
      });

      if (!result.image) {
        throw new Error('Server did not return an image URL.');
      }

      addGeneratedImage(result);
      showToast('Image generated successfully');
    } catch (err: any) {
      setError(err.response?.data?.details || err.response?.data?.error || err.message || 'Image generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToEditor = async (gen: any) => {
    if (!gen?.image) return;

    setIsGenerating(true);
    setError('');

    try {
      const media = await importGeneratedImageUrl({
        url: gen.image,
        originalName: `AI - ${prompt.slice(0, 42) || 'Generated image'}.jpg`,
      });

      addMediaToTimeline(media, 'image');
      showToast('Image added to timeline');
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Could not import the generated image');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadGenerated = async (urlToDownload: any) => {
    if (!urlToDownload) return;
    try {
      const response = await fetch(urlToDownload);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI-Generated-${Date.now()}.jpg`;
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
          <h2>AI Image</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form">
        <label>
          <span>Prompt</span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="A cinematic futuristic city at sunset..."
            rows={6}
          />
        </label>

        <div className="ve-two-col">
          <VeSettingDropdown
            label="Style"
            value={style}
            onChange={setStyle}
            options={STYLE_PRESETS}
          />

          <VeSettingDropdown
            label="Format"
            value={ratio}
            onChange={setRatio}
            options={RATIO_PRESETS}
            showRatio
          />
        </div>

        <button
          className="ve-generate-action"
          type="button"
          disabled={!prompt.trim() || isGenerating}
          onClick={handleGenerate}
        >
          {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
          Generate Image
        </button>

        {error && <div className="ve-generate-error">{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {generatedImages.map((gen: any, idx: any) => (
            <div key={idx} className="ve-generated-result">
              <div style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', background: '#000' }}>
                <img 
                  src={gen.image} 
                  alt={gen.prompt || "Generated"}
                  style={{ width: '100%', display: 'block', objectFit: 'contain' }}
                />
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button className="ve-secondary-action" type="button" onClick={() => handleAddToEditor(gen)} disabled={isGenerating} style={{ margin: 0, width: '100%' }}>
                  <Plus size={16} />
                  Add to timeline
                </button>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="ve-secondary-action" type="button" onClick={() => handleDownloadGenerated(gen.image)} style={{ margin: 0, flex: 1 }}>
                    <Download size={16} />
                    Save
                  </button>
                  <button className="ve-danger" type="button" onClick={() => deleteGeneratedImage(gen.image)} style={{ margin: 0, flex: 1 }}>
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
