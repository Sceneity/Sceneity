import { useEffect, useRef, useState } from 'react';
import { Mic, Loader2, Plus, X, Download, Trash2, Play, Pause } from 'lucide-react';
import { fetchVoiceoverVoices, generateVoiceover } from '../services/editorApi';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { toApiAssetUrl } from '../constants';
import './Panels.css';

const SCRIPT_LIMIT = 500;
const FALLBACK_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', accent: 'American', gender: 'Female', label: 'Rachel (American, Female)' },
  { id: '29vD33N1CtxCmqQRPOHJ', name: 'Drew', accent: 'American', gender: 'Male', label: 'Drew (American, Male)' },
  { id: '2EiwWnXFnvU5JabPnv8n', name: 'Clyde', accent: 'American', gender: 'Male', label: 'Clyde (American, Male)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi', accent: 'American', gender: 'Female', label: 'Domi (American, Female)' },
  { id: 'CYw3kZ02Hs0563khs1Fj', name: 'Dave', accent: 'British', gender: 'Male', label: 'Dave (British, Male)' },
];

const normalizeVoice = (voice: any) => ({
  ...voice,
  label: voice.label || `${voice.name} (${[voice.accent, voice.gender].filter(Boolean).join(', ')})`,
});

export default function GenerateVoiceoverPanel({ onClose }: any) {
  const projectId = useVideoEditorStore((state) => state.project?.id);
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const showToast = useVideoEditorStore((state) => state.showToast);
  const generatedAudios = useVideoEditorStore((state) => state.generatedAudios || []);
  const addGeneratedAudio = useVideoEditorStore((state) => state.addGeneratedAudio);
  const deleteGeneratedAudio = useVideoEditorStore((state) => state.deleteGeneratedAudio);

  const [voices, setVoices] = useState(FALLBACK_VOICES.map(normalizeVoice));
  const [text, setText] = useState('');
  const [voiceId, setVoiceId] = useState(FALLBACK_VOICES[0]?.id || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);
  const [error, setError] = useState('');
  const [playingId, setPlayingId] = useState<any>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  useEffect(() => {
    let cancelled = false;

    const loadVoices = async () => {
      setIsLoadingVoices(true);
      try {
        const serverVoices = await fetchVoiceoverVoices();
        if (!cancelled && Array.isArray(serverVoices) && serverVoices.length > 0) {
          const normalized = serverVoices.map(normalizeVoice);
          setVoices(normalized);
          setVoiceId((current) => normalized.some((voice) => voice.id === current) ? current : normalized[0].id);
        }
      } catch {
        if (!cancelled) setVoices(FALLBACK_VOICES.map(normalizeVoice));
      } finally {
        if (!cancelled) setIsLoadingVoices(false);
      }
    };

    loadVoices();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedVoice = voices.find((voice) => voice.id === voiceId) || voices[0];
  const trimmedText = text.trim();

  const handleScriptChange = (event: any) => {
    setText(event.target.value.slice(0, SCRIPT_LIMIT));
  };

  const handleGenerate = async () => {
    if (!trimmedText || isGenerating) return;

    setIsGenerating(true);
    setError('');

    try {
      const media = await generateVoiceover({
        text: trimmedText,
        voiceId,
        projectId,
      });

      if (!media || !media.url) {
        throw new Error('Server did not return valid audio media.');
      }

      addGeneratedAudio(media);
      showToast('Voiceover generated');
      setText('');
    } catch (err: any) {
      setError(err.message || 'Voiceover generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToEditor = (audio: any) => {
    addMediaToTimeline({ ...audio, url: toApiAssetUrl(audio.url) }, 'audio');
    showToast('Voiceover added to timeline');
  };

  const handleDownloadGenerated = async (urlToDownload: any) => {
    if (!urlToDownload) return;
    const assetUrl = toApiAssetUrl(urlToDownload);

    try {
      const response = await fetch(assetUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `AI-Voiceover-${Date.now()}.mp3`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed', err);
      window.open(assetUrl, '_blank');
    }
  };

  const togglePlay = (id: any) => {
    if (playingId === id) {
      audioRefs.current[id]?.pause();
      setPlayingId(null);
      return;
    }

    if (playingId && audioRefs.current[playingId]) {
      audioRefs.current[playingId]!.pause();
    }

    if (audioRefs.current[id]) {
      audioRefs.current[id]!.play();
      setPlayingId(id);
    }
  };

  return (
    <aside className="ve-generate-panel ve-voiceover-panel">
      <div className="ve-panel-header">
        <div>
          <h2>AI Voiceover</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form ve-voiceover-form">
        <div className="ve-voiceover-field">
          <div className="ve-voiceover-label-row">
            <label htmlFor="voiceover-script">Script</label>
            <span>{text.length}/{SCRIPT_LIMIT}</span>
          </div>
          <textarea
            id="voiceover-script"
            value={text}
            onChange={handleScriptChange}
            placeholder="Type your script here..."
            rows={6}
            maxLength={SCRIPT_LIMIT}
            disabled={isGenerating}
          />
        </div>

        <div className="ve-voiceover-field">
          <label htmlFor="voiceover-select">Select Voice</label>
          <select
            id="voiceover-select"
            className="ve-voiceover-select"
            value={voiceId}
            onChange={(event) => setVoiceId(event.target.value)}
            disabled={isGenerating || isLoadingVoices}
          >
            {voices.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.label}
              </option>
            ))}
          </select>
          <span className="ve-voiceover-hint">
            {isLoadingVoices ? 'Loading voices...' : selectedVoice?.label || 'Rachel (American, Female)'}
          </span>
        </div>

        <button
          className="ve-generate-action"
          type="button"
          disabled={!trimmedText || isGenerating}
          onClick={handleGenerate}
        >
          {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Mic size={16} />}
          {isGenerating ? 'Generating...' : 'Generate Voiceover'}
        </button>

        {error && <div className="ve-generate-error">{error}</div>}

        <div className="ve-voiceover-results">
          {generatedAudios.map((audio: any, index: any) => {
            const currentId = audio.id || audio.url || index;
            const audioUrl = toApiAssetUrl(audio.url);
            const audioVoice = audio.voiceLabel || voices.find((voice) => voice.id === audio.voiceId)?.label || 'Custom Voice';

            return (
              <div key={currentId} className="ve-generated-result ve-voiceover-result">
                <div className="ve-voiceover-card">
                  <button
                    type="button"
                    className="ve-voiceover-play"
                    onClick={() => togglePlay(currentId)}
                    aria-label={playingId === currentId ? 'Pause voiceover' : 'Play voiceover'}
                  >
                    {playingId === currentId ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                  </button>

                  <div className="ve-voiceover-meta">
                    <strong>{audio.text ? `"${audio.text}"` : 'AI Voiceover'}</strong>
                    <span>{audioVoice}</span>
                  </div>

                  <audio
                    ref={(element) => { audioRefs.current[currentId] = element; }}
                    src={audioUrl}
                    onEnded={() => setPlayingId(null)}
                  />
                </div>

                <div className="ve-voiceover-actions">
                  <button className="ve-secondary-action" type="button" onClick={() => handleAddToEditor(audio)} disabled={isGenerating}>
                    <Plus size={16} />
                    Add to timeline
                  </button>

                  <div className="ve-voiceover-action-row">
                    <button className="ve-secondary-action" type="button" onClick={() => handleDownloadGenerated(audio.url)}>
                      <Download size={16} />
                      Save
                    </button>
                    <button className="ve-danger" type="button" onClick={() => deleteGeneratedAudio(audio.url)}>
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
