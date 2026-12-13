import { useState, useEffect } from 'react';
import { X, Wand2, Music, Type, Sun, Loader2, PlaySquare } from 'lucide-react';
import { DEFAULT_AI_DIRECTOR_SETTINGS } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { applyAiDirector } from '../services/editorApi';
import './Panels.css';

const STYLE_PRESETS = [
  { id: 'Cinematic', label: 'Cinematic', description: 'Film color, smooth rhythm' },
  { id: 'Moody', label: 'Moody', description: 'Darker contrast, slower tone' },
  { id: 'Vlog', label: 'Vlog', description: 'Bright, quick, social pace' },
  { id: 'Documentary', label: 'Documentary', description: 'Natural, grounded edit' },
];

const PROCESSING_OPTIONS = [
  { key: 'autoTransitions', label: 'Auto Transitions', icon: PlaySquare },
  { key: 'autoBgm', label: 'Auto BGM', icon: Music },
  { key: 'autoCaptions', label: 'Auto Captions', icon: Type },
  { key: 'autoColorGrade', label: 'Auto Color Grade', icon: Sun },
];

export default function AiDirectorPanel({ onClose }: any) {
  const showToast = useVideoEditorStore((state) => state.showToast);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const setTimelineClips = useVideoEditorStore((state) => state.setTimelineClips);
  const setAiDirectorSettings = useVideoEditorStore((state) => state.setAiDirectorSettings);
  const aiDirector = useVideoEditorStore((state) => state.project?.aiDirector || DEFAULT_AI_DIRECTOR_SETTINGS);
  const projectId = useVideoEditorStore((state) => state.project?.id);

  const [prompt, setPrompt] = useState(aiDirector.directorInstructions || '');
  const [stylePreset, setStylePreset] = useState(aiDirector.stylePreset || DEFAULT_AI_DIRECTOR_SETTINGS.stylePreset);
  const [options, setOptions] = useState({
    autoTransitions: aiDirector.autoProcessing?.autoTransitions ?? true,
    autoBgm: aiDirector.autoProcessing?.autoBgm ?? true,
    autoCaptions: aiDirector.autoProcessing?.autoCaptions ?? true,
    autoColorGrade: aiDirector.autoProcessing?.autoColorGrade ?? true,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setPrompt(aiDirector.directorInstructions || '');
    setStylePreset(aiDirector.stylePreset || DEFAULT_AI_DIRECTOR_SETTINGS.stylePreset);
    setOptions({
      autoTransitions: aiDirector.autoProcessing?.autoTransitions ?? true,
      autoBgm: aiDirector.autoProcessing?.autoBgm ?? true,
      autoCaptions: aiDirector.autoProcessing?.autoCaptions ?? true,
      autoColorGrade: aiDirector.autoProcessing?.autoColorGrade ?? true,
    });
  }, [aiDirector]);

  const toggleOption = (key: string) => setOptions((prev) => ({ ...prev, [key]: !(prev as Record<string, any>)[key] }));

  const handleGenerate = async () => {
    if (clips.length === 0) {
      setError('Timeline is empty. Add media clips first.');
      return;
    }

    setIsGenerating(true);
    setError('');

    try {
      const directorSettings = {
        directorInstructions: prompt,
        stylePreset,
        autoProcessing: options,
      };
      setAiDirectorSettings(directorSettings);

      const result = await applyAiDirector({
        projectId,
        prompt,
        stylePreset,
        timeline: clips,
        directorSettings,
        options: {
          transitions: options.autoTransitions,
          music: options.autoBgm,
          captions: options.autoCaptions,
          colorGrade: options.autoColorGrade,
        },
      });
      const newTimeline = result?.timeline || result;
      const appliedSettings = result?.directorSettings || directorSettings;

      if (!newTimeline) throw new Error('AI Director failed to process timeline.');

      setTimelineClips(newTimeline, { aiDirector: appliedSettings });
      showToast('AI Director applied');

      if (onClose) onClose();
    } catch (err: any) {
      setError(err.message || 'AI processing failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <aside className="ve-generate-panel ve-ai-director-panel">
      <div className="ve-panel-header">
        <div>
          <h2>AI Director</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form ve-ai-director-form">
        <div className="ve-setting-group ve-ai-director-field">
          <label htmlFor="ai-director-instructions">Director Instructions</label>
          <textarea
            id="ai-director-instructions"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="e.g. Make this emotional and slow-paced..."
            className="ve-textarea"
            rows={4}
            disabled={isGenerating}
          />
        </div>

        <div className="ve-setting-group ve-ai-director-field">
          <label htmlFor="ai-director-style">Style Preset</label>
          <select
            id="ai-director-style"
            className="ve-ai-director-select"
            value={stylePreset}
            onChange={(event) => setStylePreset(event.target.value)}
            disabled={isGenerating}
          >
            {STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <span className="ve-ai-director-hint">
            {STYLE_PRESETS.find((preset) => preset.id === stylePreset)?.description}
          </span>
        </div>

        <div className="ve-setting-group ve-ai-director-field">
          <label>Auto Processing Toggles</label>
            {PROCESSING_OPTIONS.map(({ key, label, icon }) => {
              const OptionIcon = icon;
              return (
                <label className="ve-ai-director-toggle" key={key}>
                  <input
                    type="checkbox"
                    checked={(options as Record<string, any>)[key]}
                    onChange={() => toggleOption(key)}
                    disabled={isGenerating}
                  />
                  <span className="ve-ai-director-toggle-icon">
                    <OptionIcon size={16} strokeWidth={1.8} />
                  </span>
                  <span>{label}</span>
                </label>
              );
            })}
        </div>

        {error && <div className="ve-generate-error">{error}</div>}

        <button
          className="ve-generate-action"
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Wand2 size={16} />}
          {isGenerating ? 'Directing...' : 'Generate Final Edit'}
        </button>
      </div>
    </aside>
  );
}
