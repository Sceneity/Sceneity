import { useMemo, useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Film, Palette, RotateCcw, SlidersHorizontal, Sparkles, X, ChevronDown } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { saveClipFilters, suggestColorGrade } from '../services/editorApi';
import './Panels.css';

const DEFAULT_FILTERS = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  vibrance: 0,
  temperature: 0,
  tint: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  sharpen: 0,
  vignette: 0,
  fade: 0,
  grain: 0,
  curve: 0,
  redHue: 0,
  redSat: 0,
  greenHue: 0,
  greenSat: 0,
  blueHue: 0,
  blueSat: 0,
  skinProtection: 70,
  gradientTone: 'none',
  lut: '',
};

const DEFAULT_COLOR_GRADE = {
  aiPrompt: '',
  sceneDetection: true,
  skinToneProtection: 70,
  matchClips: false,
};

const FILTER_PRESETS = [
  { key: 'cinematic', name: 'Cinematic', mood: 'Movie contrast', filters: { brightness: -4, contrast: 24, saturation: -4, vibrance: 8, temperature: -8, tint: 2, exposure: 0, highlights: -18, shadows: -12, sharpen: 8, vignette: 22, fade: 0, grain: 3, curve: 14, gradientTone: 'teal_orange' } },
  { key: 'hollywood', name: 'Hollywood', mood: 'Teal & orange', filters: { brightness: -2, contrast: 32, saturation: 8, vibrance: 16, temperature: 10, tint: -6, exposure: 2, highlights: -14, shadows: -22, sharpen: 14, vignette: 18, fade: 0, grain: 4, curve: 20, gradientTone: 'teal_orange' } },
  { key: 'travel', name: 'Travel', mood: 'Vibrant daylight', filters: { brightness: 10, contrast: 16, saturation: 28, vibrance: 34, temperature: 8, tint: 0, exposure: 8, highlights: -8, shadows: 12, sharpen: 14, vignette: 4, fade: 0, grain: 0, curve: 8, gradientTone: 'soft' } },
  { key: 'luxury', name: 'Luxury', mood: 'Gold and black', filters: { brightness: 0, contrast: 30, saturation: 4, vibrance: 10, temperature: 24, tint: 4, exposure: 0, highlights: -8, shadows: -26, sharpen: 14, vignette: 26, fade: 0, grain: 2, curve: 22, gradientTone: 'gold' } },
  { key: 'anime', name: 'Anime', mood: 'Bright color', filters: { brightness: 8, contrast: 16, saturation: 34, vibrance: 40, temperature: 4, tint: 6, exposure: 6, highlights: 4, shadows: 8, sharpen: 24, vignette: 0, fade: 0, grain: 0, curve: 10, gradientTone: 'soft' } },
  { key: 'vintage', name: 'Vintage', mood: 'Faded film', filters: { brightness: 5, contrast: -8, saturation: -24, vibrance: -8, temperature: 24, tint: 12, exposure: 4, highlights: -16, shadows: 18, sharpen: 0, vignette: 28, fade: 22, grain: 16, curve: -8, gradientTone: 'warm' } },
  { key: 'moody', name: 'Moody', mood: 'Deep blues', filters: { brightness: -14, contrast: 26, saturation: -22, vibrance: -10, temperature: -24, tint: -14, exposure: -12, highlights: -24, shadows: -30, sharpen: 6, vignette: 38, fade: 0, grain: 7, curve: 18, gradientTone: 'cool' } },
  { key: 'cyberpunk', name: 'Cyberpunk', mood: 'Neon night', filters: { brightness: 2, contrast: 30, saturation: 32, vibrance: 38, temperature: -18, tint: 38, exposure: 2, highlights: 10, shadows: -18, sharpen: 16, vignette: 22, fade: 0, grain: 3, curve: 18, gradientTone: 'neon' } },
  { key: 'golden_hour', name: 'Golden Hour', mood: 'Warm sunset', filters: { brightness: 6, contrast: 10, saturation: 12, vibrance: 20, temperature: 36, tint: 8, exposure: 5, highlights: -12, shadows: 10, sharpen: 4, vignette: 10, fade: 2, grain: 0, curve: 6, gradientTone: 'warm' } },
];

const PRESET_OPTIONS = [
  { id: 'custom', label: 'Custom' },
  ...FILTER_PRESETS.map((p) => ({ id: p.key, label: p.name })),
];

const BASIC_SLIDERS = [
  { key: 'exposure', label: 'Exposure', min: -100, max: 100 },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'vibrance', label: 'Vibrance', min: -100, max: 100 },
  { key: 'temperature', label: 'Temperature', min: -100, max: 100 },
  { key: 'tint', label: 'Tint', min: -100, max: 100 },
  { key: 'shadows', label: 'Shadows', min: -100, max: 100 },
  { key: 'highlights', label: 'Highlights', min: -100, max: 100 },
];

const ADVANCED_SLIDERS = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100 },
  { key: 'curve', label: 'Curves', min: -100, max: 100 },
  { key: 'sharpen', label: 'Sharpness', min: 0, max: 100 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100 },
  { key: 'fade', label: 'Fade', min: 0, max: 100 },
  { key: 'grain', label: 'Film Grain', min: 0, max: 100 },
  { key: 'skinProtection', label: 'Skin Protect', min: 0, max: 100 },
];

const HSL_SLIDERS = [
  { key: 'redHue', label: 'Red Hue', min: -100, max: 100 },
  { key: 'redSat', label: 'Red Sat', min: -100, max: 100 },
  { key: 'greenHue', label: 'Green Hue', min: -100, max: 100 },
  { key: 'greenSat', label: 'Green Sat', min: -100, max: 100 },
  { key: 'blueHue', label: 'Blue Hue', min: -100, max: 100 },
  { key: 'blueSat', label: 'Blue Sat', min: -100, max: 100 },
];

const GRADIENT_OPTIONS = [
  { id: 'none', label: 'No gradient' },
  { id: 'teal_orange', label: 'Teal & Orange' },
  { id: 'warm', label: 'Warm Sunset' },
  { id: 'cool', label: 'Cool Blue' },
  { id: 'gold', label: 'Gold Luxury' },
  { id: 'neon', label: 'Neon Cyberpunk' },
  { id: 'soft', label: 'Soft Film' },
];

const PROMPT_EXAMPLES = [
  'Make this look like a Netflix thriller.',
  'Hollywood action movie with teal and orange contrast.',
  'Warm romantic sunset with natural skin tones.',
  'Luxury car commercial with gold highlights.',
  'Anime movie scene with vibrant colors.',
  'Cyberpunk night city with neon colors.',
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
      {label && <span style={{ color: '#52525b', fontSize: '13px', fontWeight: 500 }}>{label}</span>}
      <div className="ve-setting-dropdown-container" ref={dropdownRef}>
        <button className="ve-setting-dropdown-btn" type="button" onClick={toggleOpen} aria-expanded={isOpen}>
          <span className="ve-setting-dropdown-value">{selectedOption?.label || value}</span>
          <ChevronDown size={16} className={`ve-setting-dropdown-chevron ${isOpen ? 'open' : ''}`} />
        </button>
        {isOpen && createPortal(
          <div className="ve-setting-dropdown-menu" style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width, zIndex: 99999 }}>
            {options.map((option: any) => (
              <button key={option.id} type="button" className={`ve-setting-dropdown-option ${option.id === value ? 'active' : ''}`} onClick={() => { onChange(option.id); setIsOpen(false); }}>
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

function Slider({ label, value, min, max, onChange, onReset }: any) {
  return (
    <label className="ve-filter-slider">
      <span onDoubleClick={onReset} title="Double-click to reset">
        {label}
        <strong>{value > 0 ? '+' : ''}{value}</strong>
      </span>
      <input type="range" className="ve-custom-slider" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} onDoubleClick={onReset} />
    </label>
  );
}

function Toggle({ label, checked, onChange }: any) {
  return (
    <label className="ve-filter-toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function mergeFilters(next: any) {
  return { ...DEFAULT_FILTERS, ...next };
}

export default function FiltersPanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const project = useVideoEditorStore((state) => state.project);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const showToast = useVideoEditorStore((state) => state.showToast);

  const selectedClip = project?.clips?.find((clip: any) => clip.id === selectedClipId);
  const isVisualClip = selectedClip && (selectedClip.kind === 'video' || selectedClip.kind === 'image');
  const activePreset = selectedClip?.filterPreset || 'custom';
  const filters = useMemo(() => mergeFilters(selectedClip?.filters || {}), [selectedClip?.filters]);
  const colorGrade = useMemo(() => ({ ...DEFAULT_COLOR_GRADE, ...(selectedClip?.colorGrade || {}) }), [selectedClip?.colorGrade]);

  const [aiPrompt, setAiPrompt] = useState(colorGrade.aiPrompt || PROMPT_EXAMPLES[0]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAiPrompt(colorGrade.aiPrompt || PROMPT_EXAMPLES[0]);
  }, [selectedClipId, colorGrade.aiPrompt]);

  const persist = (nextFilters: any, preset: any, nextColorGrade = colorGrade) => {
    saveClipFilters({
      projectId: project.id || 'local-draft',
      clipId: selectedClip.id,
      filters: nextFilters,
      preset,
      colorGrade: nextColorGrade,
      aiPrompt: nextColorGrade.aiPrompt || '',
    }).catch((persistError) => console.error('Failed to persist clip filters:', persistError));
  };

  const applyFilters = (nextFilters: any, preset = 'custom', nextColorGrade = colorGrade) => {
    if (!selectedClip) return;
    const normalized = mergeFilters(nextFilters);
    updateClip(selectedClip.id, {
      filters: normalized,
      filterPreset: preset,
      colorGrade: nextColorGrade,
    });
    persist(normalized, preset, nextColorGrade);
  };

  const updateFilter = (key: any, value: any) => applyFilters({ ...filters, [key]: value }, 'custom');
  const updateGradeMeta = (patch: any) => {
    const nextColorGrade = { ...colorGrade, ...patch };
    updateClip(selectedClip.id, { colorGrade: nextColorGrade });
    persist(filters, activePreset, nextColorGrade);
  };

  const handleAiGrade = async () => {
    if (!aiPrompt.trim() || !selectedClip) return;
    setIsSuggesting(true);
    setError('');
    try {
      const suggestion = await suggestColorGrade({ prompt: aiPrompt.trim() });
      const nextColorGrade = { ...DEFAULT_COLOR_GRADE, ...(suggestion.colorGrade || {}), aiPrompt: aiPrompt.trim() };
      applyFilters(suggestion.filters, suggestion.preset || 'ai_prompt', nextColorGrade);
      showToast(`Applied ${suggestion.label || 'AI color grade'}`);
    } catch (gradeError: any) {
      setError(gradeError.message || 'Could not generate color grade.');
    } finally {
      setIsSuggesting(false);
    }
  };

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div><h2>AI Color Grading</h2></div>
        {onClose && <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button"><X size={18} /></button>}
      </div>

      <div className="ve-generate-form ve-filter-panel">
        {!isVisualClip ? (
          <div className="ve-generate-empty">
            <Palette size={34} strokeWidth={1.5} />
            <span>Select a video or image clip to apply color grading.</span>
          </div>
        ) : (
          <>
            <section className="ve-filter-section">
              <div className="ve-filter-heading"><Sparkles size={15} /><span>AI Prompt Grade</span></div>
              <textarea className="ve-filter-prompt" rows={3} value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="Make this look like a Netflix thriller" />
              <div className="ve-vfx-examples">
                {PROMPT_EXAMPLES.slice(0, 3).map((example) => <button key={example} type="button" onClick={() => setAiPrompt(example)}><Film size={12} />{example}</button>)}
              </div>
              {error && <div className="ve-generate-error">{error}</div>}
              <button className="ve-generate-action" type="button" onClick={handleAiGrade} disabled={isSuggesting || !aiPrompt.trim()}>
                {isSuggesting ? 'Analyzing...' : 'Apply AI grade'}
              </button>
            </section>

            <section className="ve-filter-section">
              <div className="ve-filter-heading"><SlidersHorizontal size={15} /><span>One-Click Styles</span></div>
              <VeSettingDropdown value={activePreset} onChange={(presetKey: any) => {
                if (presetKey === 'custom') applyFilters(filters, 'custom');
                else {
                  const preset = FILTER_PRESETS.find((item) => item.key === presetKey);
                  if (preset) applyFilters(preset.filters, preset.key, { ...colorGrade, aiPrompt: '' });
                }
              }} options={PRESET_OPTIONS} />
              <div className="ve-color-preset-grid">
                {FILTER_PRESETS.map((preset) => (
                  <button key={preset.key} type="button" className={activePreset === preset.key ? 'active' : ''} onClick={() => applyFilters(preset.filters, preset.key, { ...colorGrade, aiPrompt: '' })}>
                    <strong>{preset.name}</strong>
                    <span>{preset.mood}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="ve-filter-section">
              <div className="ve-filter-heading"><Palette size={15} /><span>Advanced Controls</span></div>
              {BASIC_SLIDERS.map(({ key: sliderKey, ...sliderProps }) => <Slider key={sliderKey} {...sliderProps} value={filters[sliderKey] || 0} onChange={(value: any) => updateFilter(sliderKey, value)} onReset={() => updateFilter(sliderKey, 0)} />)}
              {ADVANCED_SLIDERS.map(({ key: sliderKey, ...sliderProps }) => <Slider key={sliderKey} {...sliderProps} value={filters[sliderKey] || 0} onChange={(value: any) => updateFilter(sliderKey, value)} onReset={() => updateFilter(sliderKey, sliderKey === 'skinProtection' ? 70 : 0)} />)}
            </section>

            <section className="ve-filter-section">
              <div className="ve-filter-heading"><Palette size={15} /><span>HSL / LUT / Gradient</span></div>
              {HSL_SLIDERS.map(({ key: sliderKey, ...sliderProps }) => <Slider key={sliderKey} {...sliderProps} value={filters[sliderKey] || 0} onChange={(value: any) => updateFilter(sliderKey, value)} onReset={() => updateFilter(sliderKey, 0)} />)}
              <VeSettingDropdown label="Color gradient" value={filters.gradientTone || 'none'} onChange={(value: any) => updateFilter('gradientTone', value)} options={GRADIENT_OPTIONS} />
              <label className="ve-filter-lut-field">
                <span>LUT file name</span>
                <input value={filters.lut || ''} onChange={(event) => updateFilter('lut', event.target.value)} placeholder="cinematic.cube" />
              </label>
            </section>

            <section className="ve-filter-section">
              <div className="ve-filter-heading"><Sparkles size={15} /><span>AI Assist</span></div>
              <Toggle label="Scene detection" checked={!!colorGrade.sceneDetection} onChange={(checked: any) => updateGradeMeta({ sceneDetection: checked })} />
              <Toggle label="Protect skin tones" checked={(colorGrade.skinToneProtection ?? filters.skinProtection) > 0} onChange={(checked: any) => updateGradeMeta({ skinToneProtection: checked ? (filters.skinProtection || 70) : 0 })} />
              <Toggle label="Match multiple clips" checked={!!colorGrade.matchClips} onChange={(checked: any) => updateGradeMeta({ matchClips: checked })} />
            </section>

            <button type="button" className="ve-filter-reset" onClick={() => applyFilters(DEFAULT_FILTERS, 'custom', DEFAULT_COLOR_GRADE)}>
              <RotateCcw size={14} />
              Reset All
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
