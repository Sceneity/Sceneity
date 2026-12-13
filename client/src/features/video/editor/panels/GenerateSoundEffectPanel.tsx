import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Plus, X, Download, Trash2, AudioLines, ChevronDown, Search, Library, Wand2, Film, Music, Mic, Check } from 'lucide-react';
import { generateSoundEffect, searchFreesound, downloadFreesound, generatePipelineAudioApi } from '../services/editorApi';
import { toApiAssetUrl } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';

const DURATION_PRESETS = [
  { id: '1', label: '1 Second' },
  { id: '2', label: '2 Seconds' },
  { id: '5', label: '5 Seconds' },
  { id: '10', label: '10 Seconds' },
];

const CORE_SFX_CATEGORIES = [
  'Footsteps', 'Wind', 'Water', 'Rain', 'Birds',
  'Traffic', 'Explosion', 'Crowd', 'Door sounds', 'Animal sounds'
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

export default function GenerateSoundEffectPanel({ onClose }: any) {
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const showToast = useVideoEditorStore((state) => state.showToast);
  const projectId = useVideoEditorStore((state) => state.project?.id || 'local-draft');
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const videoClips = clips.filter((c: any) => c.type === 'video' || c.kind === 'video');
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const currentTime = useVideoEditorStore((state) => state.currentTime || 0);

  const selectedClip = clips.find((c: any) => c.id === selectedClipId);
  const activeTimelineVideo = (selectedClip && (selectedClip.kind === 'video' || selectedClip.type === 'video')) ? selectedClip : videoClips[0];
  const targetStartTime = activeTimelineVideo ? (activeTimelineVideo.start || 0) : currentTime;
  const targetDuration = activeTimelineVideo ? (activeTimelineVideo.duration || 5) : (videoClips[0]?.duration || 10);

  const generatedSoundEffects = useVideoEditorStore((state) => state.generatedSoundEffects || []);
  const addGeneratedSoundEffect = useVideoEditorStore((state) => state.addGeneratedSoundEffect);
  const deleteGeneratedSoundEffect = useVideoEditorStore((state) => state.deleteGeneratedSoundEffect);

  const [activeTab, setActiveTab] = useState('ai'); // 'ai', 'library'
  const [aiMode, setAiMode] = useState('pipeline'); // 'pipeline' (Auto-Pipeline), 'single' (Custom Prompt)
  
  // Pipeline State
  const [pipelineVideoUrl] = useState(videoClips[0]?.url || videoClips[0]?.serverUrl || '');
  const [selectedCategories, setSelectedCategories] = useState(['Footsteps', 'Wind', 'Birds']);
  const [generateMusic, setGenerateMusic] = useState(true);
  const [generateSfx, setGenerateSfx] = useState(true);
  const [generateVoiceover, setGenerateVoiceover] = useState(false);
  const [voiceoverScript, setVoiceoverScript] = useState('');
  const [isPipelineRunning, setIsPipelineRunning] = useState(false);
  const [pipelineError, setPipelineError] = useState('');

  // AI Generation State
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState('2');
  const [autoMatchDuration, setAutoMatchDuration] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  // Library Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [downloadingId, setDownloadingId] = useState<any>(null);

  const handleToggleCategory = (cat: any) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleRunPipeline = async () => {
    const targetUrl = activeTimelineVideo?.url || activeTimelineVideo?.serverUrl || pipelineVideoUrl || 'demo-video.mp4';
    if (isPipelineRunning) return;

    setIsPipelineRunning(true);
    setPipelineError('');

    try {
      const result = await generatePipelineAudioApi({
        videoUrl: targetUrl,
        videoDuration: targetDuration,
        selectedCategories: generateSfx ? selectedCategories : [],
        generateMusic,
        generateVoiceover,
        voiceoverScript: generateVoiceover ? voiceoverScript : '',
        projectId
      });

      if (!result || !result.success || !result.layers) {
        throw new Error('Pipeline generation did not return audio layers.');
      }

      const { music = [], sfx = [], voiceover = [] } = result.layers;
      const allTracks = [...music, ...sfx, ...voiceover];

      allTracks.forEach((track) => {
        const offset = track.startTime || 0;
        addMediaToTimeline({
          ...track,
          kind: 'audio',
          type: 'audio',
          url: track.url || track.serverUrl,
          serverUrl: track.serverUrl || track.url,
          metadata: { duration: track.duration || 5 }
        }, 'audio', targetStartTime + offset);
      });

      showToast(`Added ${allTracks.length} synchronized tracks to timeline at ${targetStartTime.toFixed(1)}s!`);
    } catch (err: any) {
      setPipelineError(err.message || 'Video-to-SFX pipeline failed');
    } finally {
      setIsPipelineRunning(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setError('');

    try {
      const finalDuration = autoMatchDuration ? String(Math.min(22, Math.max(1, Math.round(targetDuration)))) : duration;
      const media = await generateSoundEffect({
        prompt: prompt.trim(),
        duration: Number(finalDuration),
        projectId,
      });

      if (!media || !media.url) {
        throw new Error('Server did not return valid audio media.');
      }

      addGeneratedSoundEffect(media);
      addMediaToTimeline({
        ...media,
        kind: 'audio',
        type: 'audio',
        url: media.url || media.serverUrl,
        serverUrl: media.serverUrl || media.url,
        metadata: { duration: media.duration || Number(finalDuration) || targetDuration }
      }, 'audio', targetStartTime);

      showToast(`Sound effect generated & synced to timeline at ${targetStartTime.toFixed(1)}s!`);
    } catch (err: any) {
      setError(err.message || 'Sound effect generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || isSearching) return;

    setIsSearching(true);
    setSearchError('');

    try {
      const data = await searchFreesound(searchQuery.trim());
      if (data && data.success) {
        setSearchResults(data.results || []);
      } else {
        throw new Error('No results found.');
      }
    } catch (err: any) {
      setSearchError(err.message || 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const handleDownloadAndAdd = async (sound: any) => {
    if (downloadingId) return;
    setDownloadingId(sound.id);
    setSearchError('');

    try {
      const media = await downloadFreesound({
        previewUrl: sound.previewUrl,
        name: sound.name,
        projectId,
        freesoundId: sound.id,
        username: sound.username,
        license: sound.license,
        sourceUrl: sound.sourceUrl,
      });

      if (!media || !media.url) {
        throw new Error('Server did not return valid audio media.');
      }

      addMediaToTimeline(media, 'audio', targetStartTime);
      showToast(`Library sound effect added to timeline at ${targetStartTime.toFixed(1)}s`);
    } catch (err: any) {
      setSearchError(err.message || 'Download failed');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleAddToEditor = (audio: any) => {
    addMediaToTimeline(audio, 'audio', targetStartTime);
    showToast(`Sound effect added to timeline at ${targetStartTime.toFixed(1)}s`);
  };

  const handleDownloadGenerated = async (urlToDownload: any) => {
    if (!urlToDownload) return;
    try {
      const response = await fetch(toApiAssetUrl(urlToDownload));
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SFX-${Date.now()}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed', err);
      window.open(toApiAssetUrl(urlToDownload), '_blank');
    }
  };

  return (
    <aside className="ve-generate-panel ve-sfx-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Sound Effects</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-sfx-tabs">
        <button
          className={`ve-sfx-tab-btn ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
          type="button"
        >
          <Wand2 size={15} /> AI Generator
        </button>
        <button
          className={`ve-sfx-tab-btn ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => setActiveTab('library')}
          type="button"
        >
          <Library size={15} /> Library
        </button>
      </div>

      {activeTab === 'ai' && (
        <div className="ve-generate-form">
          <div className="ve-sfx-info-card">
            <span className="ve-sfx-info-head">
              <Film size={14} className="text-sky-600" /> {selectedClip && (selectedClip.kind === 'video' || selectedClip.type === 'video') ? 'Selected Timeline Video' : 'Active Timeline Video'}
            </span>
            <p className="ve-sfx-info-title">
              {activeTimelineVideo?.name || activeTimelineVideo?.originalName || 'Timeline Video Clip'}
            </p>
            <div className="ve-sfx-info-meta">
              <span>⏱️ Start: <strong>{targetStartTime.toFixed(1)}s</strong></span>
              <span>⌛ Duration: <strong>{targetDuration.toFixed(1)}s</strong></span>
            </div>
          </div>

          <div className="ve-sfx-mode-segmented">
            <button
              type="button"
              className={`ve-sfx-mode-btn ${aiMode === 'pipeline' ? 'active' : ''}`}
              onClick={() => setAiMode('pipeline')}
            >
              <Wand2 size={14} className="text-sky-600" /> Auto-Pipeline
            </button>
            <button
              type="button"
              className={`ve-sfx-mode-btn ${aiMode === 'single' ? 'active' : ''}`}
              onClick={() => setAiMode('single')}
            >
              <AudioLines size={14} className="text-sky-600" /> Single SFX Prompt
            </button>
          </div>

          {aiMode === 'pipeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <span style={{ color: '#334155', fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                  1. Scene Detection & SFX Categories
                </span>
                <div className="ve-sfx-pill-group">
                  {CORE_SFX_CATEGORIES.map((cat) => {
                    const isSelected = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleToggleCategory(cat)}
                        className={`ve-sfx-pill-btn ${isSelected ? 'active' : ''}`}
                      >
                        {isSelected && <Check size={12} />}
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span style={{ color: '#334155', fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
                  2. Audio Layering Options
                </span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e293b', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={generateMusic}
                      onChange={(e) => setGenerateMusic(e.target.checked)}
                      style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
                    />
                    <Music size={14} className="text-sky-600" /> 🎵 Background Music (Cinematic)
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e293b', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={generateSfx}
                      onChange={(e) => setGenerateSfx(e.target.checked)}
                      style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
                    />
                    <AudioLines size={14} className="text-sky-600" /> 🔊 Automatic Sound Effects ({selectedCategories.length} selected)
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e293b', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={generateVoiceover}
                      onChange={(e) => setGenerateVoiceover(e.target.checked)}
                      style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
                    />
                    <Mic size={14} className="text-sky-600" /> 🎙️ AI Voiceover Narration
                  </label>
                </div>

                {generateVoiceover && (
                  <textarea
                    value={voiceoverScript}
                    onChange={(e) => setVoiceoverScript(e.target.value)}
                    placeholder="Enter narration script here..."
                    rows={2}
                    style={{
                      width: '100%', marginTop: '8px', padding: '8px 10px', borderRadius: '6px',
                      border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', resize: 'vertical'
                    }}
                  />
                )}
              </div>

              {pipelineError && <div className="ve-generate-error">{pipelineError}</div>}

              <button
                type="button"
                className="ve-generate-action"
                onClick={handleRunPipeline}
                disabled={isPipelineRunning || (!generateMusic && !generateSfx && !generateVoiceover)}
                style={{
                  background: '#0ea5e9',
                  boxShadow: '0 2px 4px rgba(14, 165, 233, 0.25)',
                }}
              >
                {isPipelineRunning ? <Loader2 className="ve-spin" size={18} /> : <Wand2 size={18} />}
                {isPipelineRunning ? 'Running AI Pipeline...' : `Generate & Sync (${targetStartTime.toFixed(1)}s)`}
              </button>
            </div>
          )}

          {aiMode === 'single' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e293b', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoMatchDuration}
                  onChange={(e) => setAutoMatchDuration(e.target.checked)}
                  style={{ accentColor: '#0284c7', width: '16px', height: '16px' }}
                />
                Match selected timeline duration (<strong>{Math.round(targetDuration)}s</strong>)
              </label>

              <label>
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#3f3f46', display: 'block', marginBottom: '6px' }}>Prompt (ElevenLabs)</span>
                <textarea
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="E.g., A loud explosion with trailing debris..."
                  rows={4}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #e4e4e7', borderRadius: '8px', fontSize: '14px', outline: 'none', resize: 'vertical' }}
                />
              </label>

              {!autoMatchDuration && (
                <VeSettingDropdown
                  label="Duration"
                  value={duration}
                  onChange={setDuration}
                  options={DURATION_PRESETS}
                />
              )}

              <button
                className="ve-generate-action"
                type="button"
                disabled={!prompt.trim() || isGenerating}
                onClick={handleGenerate}
                style={{
                  background: '#0ea5e9',
                  boxShadow: '0 2px 4px rgba(14, 165, 233, 0.25)'
                }}
              >
                {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <AudioLines size={16} />}
                {isGenerating ? 'Generating...' : `Generate & Insert at ${targetStartTime.toFixed(1)}s`}
              </button>

              {error && <div className="ve-generate-error">{error}</div>}
            </div>
          )}

          {generatedSoundEffects.length > 0 && (
            <div style={{ marginTop: '8px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '12px' }}>
                Recent AI Generated Audio
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {generatedSoundEffects.map((audio: any, idx: any) => (
                  <div key={idx} className="ve-sfx-card">
                    <div className="ve-sfx-card-audio">
                      <div className="ve-sfx-card-title">
                        {audio.originalName || 'AI SFX'}
                      </div>
                      <audio 
                        src={toApiAssetUrl(audio.url)} 
                        controls
                        style={{ width: '100%', height: '32px' }}
                      />
                    </div>
                    
                    <div className="ve-sfx-card-actions">
                      <button className="ve-secondary-action" type="button" onClick={() => handleAddToEditor(audio)} disabled={isGenerating}>
                        <Plus size={15} />
                        Sync ({targetStartTime.toFixed(1)}s)
                      </button>
                      
                      <button className="ve-secondary-action" type="button" onClick={() => handleDownloadGenerated(audio.url)} title="Download">
                        <Download size={15} />
                      </button>
                      <button className="ve-danger" type="button" onClick={() => deleteGeneratedSoundEffect(audio.url)} title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'library' && (
        <div className="ve-generate-form">
          <label>
            <span>Search Library (Freesound)</span>
            <div className="ve-sfx-search-bar">
              <input
                type="text"
                className="ve-sfx-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="E.g., Rain, footsteps, whoosh..."
              />
              <button
                type="button"
                className="ve-sfx-search-btn"
                onClick={handleSearch}
                disabled={!searchQuery.trim() || isSearching}
              >
                {isSearching ? <Loader2 className="ve-spin" size={16} /> : <Search size={16} />}
              </button>
            </div>
          </label>

          {searchError && <div className="ve-generate-error">{searchError}</div>}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
            {searchResults.map((sound) => (
              <div key={sound.id} className="ve-sfx-card">
                <div className="ve-sfx-card-audio">
                  <div className="ve-sfx-card-title">
                    {sound.name}
                  </div>
                  <div className="ve-sfx-card-meta">
                    by {sound.username} • {Math.round(sound.duration)}s
                  </div>
                  <audio 
                    src={sound.previewUrl} 
                    controls
                    controlsList="nodownload"
                    style={{ width: '100%', height: '34px' }}
                  />
                </div>
                
                <button 
                  className="ve-secondary-action" 
                  type="button" 
                  onClick={() => handleDownloadAndAdd(sound)} 
                  disabled={downloadingId === sound.id} 
                  style={{ margin: 0, width: '100%' }}
                >
                  {downloadingId === sound.id ? <Loader2 className="ve-spin" size={16} /> : <Plus size={16} />}
                  {downloadingId === sound.id ? 'Importing...' : `Import to ${targetStartTime.toFixed(1)}s`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}


