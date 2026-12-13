import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Type, Loader2, Plus, Sparkles, X, Trash2, FileText, Bold, Italic, Underline, MessageSquare, Heading, AlignLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { generateText } from '../services/editorApi';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const PRESETS = {
  youtube: { fontFamily: 'Impact', fontWeight: 'bold', fontSize: 72, color: '#ffffff', strokeColor: '#000000', strokeWidth: 4, shadow: true, textDecoration: 'none', fontStyle: 'normal', backgroundColor: 'transparent' },
  meme: { fontFamily: 'Impact', fontWeight: 'bold', fontSize: 64, color: '#ffffff', strokeColor: '#000000', strokeWidth: 3, letterSpacing: 2, shadow: false, textDecoration: 'none', fontStyle: 'normal', backgroundColor: 'transparent' },
  cinematic: { fontFamily: 'Georgia', fontWeight: 'normal', fontSize: 48, color: '#f5e8c7', strokeColor: '#000000', strokeWidth: 0, letterSpacing: 8, shadow: true, textDecoration: 'none', fontStyle: 'normal', backgroundColor: 'transparent', animation: 'fade' }
};

const TYPES = [
  { id: 'script', label: 'Script', icon: AlignLeft },
  { id: 'title', label: 'Title', icon: Heading },
  { id: 'caption', label: 'Caption', icon: MessageSquare },
];

const FONT_OPTIONS = [
  { id: 'Arial', label: 'Arial' },
  { id: 'Inter', label: 'Inter' },
  { id: 'Roboto', label: 'Roboto' },
  { id: 'Outfit', label: 'Outfit' },
  { id: 'Impact', label: 'Impact' },
  { id: 'Georgia', label: 'Georgia' },
  { id: 'Courier New', label: 'Courier New' }
];

const ANIMATION_OPTIONS = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade In' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'blur', label: 'Blur Reveal' },
  { id: 'karaoke', label: 'Karaoke (Sweep)' }
];

function NumberField({ label, value, onChange, step = '1' }: any) {
  return (
    <label>
      <span>{label}</span>
      <input type="number" step={step} value={Number(value) || 0} onChange={onChange} />
    </label>
  );
}

function Section({ title, defaultOpen = true, children }: any) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: '16px', border: '1px solid #f3f4f6', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#ffffff', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', background: 'transparent', border: 'none', cursor: 'pointer',
          fontSize: '13px', fontWeight: 600, color: '#111827', transition: 'background-color 0.2s'
        }}
      >
        {title}
        <div style={{ color: '#9ca3af', display: 'flex', alignItems: 'center' }}>
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>
      {isOpen && <div style={{ padding: '0 16px 16px 16px' }}>{children}</div>}
    </div>
  );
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
    const handleScroll = (e: any) => {
      if (isOpen && !e.target.closest('.ve-setting-dropdown-menu')) setIsOpen(false);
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
      {label && <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500, letterSpacing: '-0.01em' }}>{label}</span>}
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen} aria-expanded={isOpen}>
          <span className="ve-setting-dropdown-value">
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
                onClick={() => { onChange(option.id); setIsOpen(false); }}
              >
                <span className="ve-setting-dropdown-option-main">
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

export default function GenerateTextPanel({ onClose }: any) {
  const addTextClip = useVideoEditorStore((state) => state.addTextClip);
  const showToast = useVideoEditorStore((state) => state.showToast);

  const generatedTexts = useVideoEditorStore((state) => state.generatedTexts || []);
  const addGeneratedText = useVideoEditorStore((state) => state.addGeneratedText);
  const deleteGeneratedText = useVideoEditorStore((state) => state.deleteGeneratedText);

  const [prompt, setPrompt] = useState('');
  const [type, setType] = useState('script');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project.clips);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const selectedClip = clips.find((clip: any) => clip.id === selectedClipId);

  const updateNumber = (key: any) => (event: any) => {
    if (selectedClip) {
      updateClip(selectedClip.id, { [key]: Number(event.target.value) });
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;
    setIsGenerating(true);
    setError('');

    try {
      const media = await generateText({ prompt: prompt.trim(), type });
      if (!media || !media.text) throw new Error('Server did not return valid text.');
      addGeneratedText(media);
      showToast('Text generated successfully');
      setPrompt('');
    } catch (err: any) {
      setError(err.message || 'Text generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToEditor = (textAsset: any) => {
    const customTextClip = {
      id: crypto.randomUUID(),
      mediaId: null,
      kind: 'text',
      trackId: 'text',
      name: textAsset.originalName || 'AI Text',
      text: textAsset.text,
      start: useVideoEditorStore.getState().currentTime,
      duration: 10,
      x: 50, y: 50, width: 800, height: 200, opacity: 1, volume: 0,
    };
    useVideoEditorStore.setState((state) => ({
      selectedClipId: customTextClip.id,
      currentTime: customTextClip.start,
      project: { ...state.project, clips: [...state.project.clips, customTextClip] },
    }));
    showToast('Text added to timeline');
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Text & Captions</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form" style={{ paddingBottom: '20px' }}>
        {selectedClip && selectedClip.kind === 'text' ? (
          <div className="ve-prop-form">
            <button
              className="ve-secondary-action"
              onClick={() => useVideoEditorStore.setState({ selectedClipId: null })}
              style={{ marginBottom: '16px', justifyContent: 'center' }}
            >
              ← Back to AI Generator
            </button>

            <Section title="Templates" defaultOpen={false}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {Object.keys(PRESETS).map((key) => (
                  <button 
                    key={key}
                    type="button" 
                    onClick={() => updateClip(selectedClip.id, (PRESETS as Record<string, any>)[key])}
                    style={{
                      padding: '8px', fontSize: '11px', fontWeight: 600,
                      background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '6px',
                      color: '#374151', cursor: 'pointer', textTransform: 'capitalize'
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Content" defaultOpen={true}>
              <textarea 
                value={selectedClip.text || ''} 
                onChange={(event) => updateClip(selectedClip.id, { text: event.target.value })} 
                placeholder="Enter text..."
                rows={4} 
                style={{
                  width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px', 
                  resize: 'vertical', fontSize: '13px', lineHeight: '1.5', outline: 'none',
                  backgroundColor: '#f9fafb', color: '#111827'
                }}
              />
            </Section>

            <Section title="Typography" defaultOpen={true}>
              <div className="ve-two-col" style={{ marginBottom: '12px' }}>
                <VeSettingDropdown
                  label="Font Family"
                  value={selectedClip.fontFamily || 'Arial'}
                  onChange={(val: any) => updateClip(selectedClip.id, { fontFamily: val })}
                  options={FONT_OPTIONS}
                />
                <NumberField label="Size (px)" value={selectedClip.fontSize || 32} onChange={(e: any) => updateClip(selectedClip.id, { fontSize: Number(e.target.value) })} />
              </div>
              
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', padding: '6px', background: '#f3f4f6', borderRadius: '8px' }}>
                <button 
                  type="button" 
                  onClick={() => updateClip(selectedClip.id, { fontWeight: selectedClip.fontWeight === 'bold' ? 'normal' : 'bold' })}
                  style={{ flex: 1, padding: '6px', border: 'none', background: selectedClip.fontWeight === 'bold' ? '#ffffff' : 'transparent', borderRadius: '6px', cursor: 'pointer', boxShadow: selectedClip.fontWeight === 'bold' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', color: selectedClip.fontWeight === 'bold' ? '#111827' : '#6b7280' }}
                >
                  <Bold size={14} style={{ margin: '0 auto' }} />
                </button>
                <button 
                  type="button" 
                  onClick={() => updateClip(selectedClip.id, { fontStyle: selectedClip.fontStyle === 'italic' ? 'normal' : 'italic' })}
                  style={{ flex: 1, padding: '6px', border: 'none', background: selectedClip.fontStyle === 'italic' ? '#ffffff' : 'transparent', borderRadius: '6px', cursor: 'pointer', boxShadow: selectedClip.fontStyle === 'italic' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', color: selectedClip.fontStyle === 'italic' ? '#111827' : '#6b7280' }}
                >
                  <Italic size={14} style={{ margin: '0 auto' }} />
                </button>
                <button 
                  type="button" 
                  onClick={() => updateClip(selectedClip.id, { textDecoration: selectedClip.textDecoration === 'underline' ? 'none' : 'underline' })}
                  style={{ flex: 1, padding: '6px', border: 'none', background: selectedClip.textDecoration === 'underline' ? '#ffffff' : 'transparent', borderRadius: '6px', cursor: 'pointer', boxShadow: selectedClip.textDecoration === 'underline' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', color: selectedClip.textDecoration === 'underline' ? '#111827' : '#6b7280' }}
                >
                  <Underline size={14} style={{ margin: '0 auto' }} />
                </button>
              </div>

              <div className="ve-two-col">
                <NumberField label="Spacing" value={selectedClip.letterSpacing || 0} onChange={updateNumber('letterSpacing')} />
                <NumberField label="Line Height" value={selectedClip.lineHeight || 1.2} step="0.1" onChange={updateNumber('lineHeight')} />
              </div>
            </Section>

            <Section title="Colors & Effects" defaultOpen={false}>
              <div className="ve-two-col" style={{ marginBottom: '12px' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#6b7280' }}>Text Color</span>
                  <div style={{ padding: '4px', border: '1px solid #e5e7eb', borderRadius: '6px', backgroundColor: '#ffffff', display: 'flex' }}>
                    <input type="color" value={selectedClip.color || '#ffffff'} onChange={(event) => updateClip(selectedClip.id, { color: event.target.value })} style={{ width: '100%', height: '24px', padding: '0', cursor: 'pointer', border: 'none', borderRadius: '4px' }} />
                  </div>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#6b7280' }}>Background</span>
                  <div style={{ padding: '4px', border: '1px solid #e5e7eb', borderRadius: '6px', backgroundColor: '#ffffff', display: 'flex' }}>
                    <input type="color" value={selectedClip.backgroundColor || 'transparent'} onChange={(event) => updateClip(selectedClip.id, { backgroundColor: event.target.value })} style={{ width: '100%', height: '24px', padding: '0', cursor: 'pointer', border: 'none', borderRadius: '4px' }} />
                  </div>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#6b7280' }}>Stroke Color</span>
                  <div style={{ padding: '4px', border: '1px solid #e5e7eb', borderRadius: '6px', backgroundColor: '#ffffff', display: 'flex' }}>
                    <input type="color" value={selectedClip.strokeColor || '#000000'} onChange={(event) => updateClip(selectedClip.id, { strokeColor: event.target.value })} style={{ width: '100%', height: '24px', padding: '0', cursor: 'pointer', border: 'none', borderRadius: '4px' }} />
                  </div>
                </label>
                <NumberField label="Stroke Width" value={selectedClip.strokeWidth || 0} onChange={updateNumber('strokeWidth')} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: '#f9fafb', padding: '12px', borderRadius: '8px', border: '1px solid #f3f4f6' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', margin: 0 }}>
                  <input type="checkbox" checked={selectedClip.shadow || false} onChange={(e) => updateClip(selectedClip.id, { shadow: e.target.checked })} style={{ accentColor: '#4f46e5', width: '16px', height: '16px', margin: 0 }} />
                  <span style={{ fontSize: '13px', fontWeight: 500, color: '#374151' }}>Drop Shadow</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', margin: 0 }}>
                  <input type="checkbox" checked={selectedClip.glow || false} onChange={(e) => updateClip(selectedClip.id, { glow: e.target.checked })} style={{ accentColor: '#4f46e5', width: '16px', height: '16px', margin: 0 }} />
                  <span style={{ fontSize: '13px', fontWeight: 500, color: '#374151' }}>Outer Glow</span>
                </label>
              </div>
            </Section>

            <Section title="Animation" defaultOpen={false}>
              <VeSettingDropdown
                label="Animation Effect"
                value={selectedClip.animation || 'none'}
                onChange={(val: any) => updateClip(selectedClip.id, { animation: val })}
                options={ANIMATION_OPTIONS}
              />
            </Section>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '24px' }}>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                className="ve-generate-action"
                type="button"
                onClick={() => addTextClip()}
                style={{ justifyContent: 'center' }}
              >
                <Plus size={16} />
                Add Basic Text
              </button>

              <button 
                className="ve-secondary-action" 
                type="button" 
                onClick={() => {
                  addTextClip();
                  const clips = useVideoEditorStore.getState().project.clips;
                  const latestClip = clips[clips.length - 1];
                  if (latestClip && latestClip.kind === 'text') {
                    useVideoEditorStore.getState().updateClip(latestClip.id, {
                      name: 'Manual Caption',
                      text: 'New subtitle here',
                      y: 600,
                      width: 1000,
                      height: 60,
                      x: 140,
                    });
                    showToast('Caption added to timeline');
                  }
                }} 
                style={{ margin: 0, justifyContent: 'center', width: '100%', padding: '12px' }}
              >
                <Plus size={16} />
                Add Manual Caption
              </button>

              <button 
                className="ve-generate-action" 
                type="button" 
                onClick={() => showToast('Auto-captions coming in Phase 2!')}
                style={{ justifyContent: 'center' }}
              >
                <Sparkles size={16} />
                Auto-Generate Captions
              </button>
            </div>

            {/* AI Writer Section */}
            <div style={{ background: '#ffffff', borderRadius: '12px', padding: '16px', border: '1px solid #f3f4f6', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <div style={{ background: '#eef2ff', padding: '6px', borderRadius: '8px' }}>
                  <Sparkles size={16} color="#4f46e5" />
                </div>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#111827', margin: 0 }}>AI Writer</h3>
              </div>
              
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
                {TYPES.map(t => {
                  const Icon = t.icon;
                  const isActive = type === t.id;
                  return (
                    <button 
                      key={t.id}
                      type="button"
                      onClick={() => setType(t.id)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', 
                        padding: '8px 4px', borderRadius: '6px', border: 'none',
                        background: isActive ? '#ffffff' : 'transparent',
                        color: isActive ? '#4f46e5' : '#6b7280',
                        fontWeight: isActive ? 600 : 500, fontSize: '12px',
                        cursor: 'pointer', transition: 'all 0.2s',
                        boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.05)' : 'none'
                      }}
                    >
                      <Icon size={14} />
                      {t.label}
                    </button>
                  )
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#4b5563' }}>
                  {type === 'script' ? 'What is this video about?' : type === 'title' ? 'What needs a title?' : 'What are you posting about?'}
                </span>
                <textarea
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder={type === 'script' ? 'E.g., A 30s commercial for a coffee shop...' : type === 'title' ? 'E.g., A vlog about traveling to Japan...' : 'E.g., Behind the scenes of my photoshoot...'}
                  rows={4}
                  style={{
                    width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px',
                    fontSize: '13px', resize: 'vertical', outline: 'none',
                    backgroundColor: '#f9fafb', color: '#111827'
                  }}
                />
              </div>

              <button
                className="ve-generate-action"
                type="button"
                disabled={!prompt.trim() || isGenerating}
                onClick={handleGenerate}
                style={{ margin: 0, width: '100%', justifyContent: 'center' }}
              >
                {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
                Generate {type === 'script' ? 'Script' : type === 'title' ? 'Titles' : 'Caption'}
              </button>
            </div>

            {error && <div className="ve-generate-error">{error}</div>}

            {generatedTexts.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#4b5563', margin: 0 }}>Recent Results</h3>
                  <span style={{ fontSize: '11px', color: '#9ca3af', background: '#f3f4f6', padding: '2px 8px', borderRadius: '12px' }}>{generatedTexts.length}</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {generatedTexts.map((textAsset: any, idx: any) => (
                    <div key={idx} className="ve-generated-result">
                      <div style={{ padding: '12px', background: '#f5f5f7', borderRadius: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                          <FileText size={14} color="#8b5cf6" />
                          <div style={{ fontSize: '12px', fontWeight: 600, color: '#8b5cf6', textTransform: 'uppercase' }}>
                            {textAsset.name || 'AI Result'}
                          </div>
                        </div>
                        <div style={{ fontSize: '13px', color: '#111827', whiteSpace: 'pre-wrap', maxHeight: '150px', overflowY: 'auto', lineHeight: '1.5' }}>
                          {textAsset.text}
                        </div>
                      </div>
                      
                      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        <button className="ve-secondary-action" type="button" onClick={() => handleAddToEditor(textAsset)} disabled={isGenerating} style={{ margin: 0, flex: 2 }}>
                          <Plus size={16} /> Add to Timeline
                        </button>
                        
                        <button className="ve-danger" type="button" onClick={() => deleteGeneratedText(textAsset.id)} style={{ margin: 0, flex: 1 }}>
                          <Trash2 size={16} /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
