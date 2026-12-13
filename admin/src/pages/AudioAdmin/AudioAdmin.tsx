import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  Download,
  Headphones,
  Mic2,
  Music2,
  RefreshCw,
  Search,
  Sparkles,
  Volume2,
  Waves
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, API_URL } from '../../utils/adminApi';
import './AudioAdmin.css';

const EMPTY_STATS = {
  total: 0,
  generatedToday: 0,
  music: 0,
  voice: 0,
  soundEffects: 0,
  providers: 0,
  downloads: 0,
  averageGenerationMs: 0
};

const FALLBACK_OPTIONS = {
  voiceProviders: [{ id: 'openai', label: 'OpenAI' }, { id: 'elevenlabs', label: 'ElevenLabs' }],
  voiceModels: {
    openai: [{ id: 'tts-1', label: 'TTS-1 Standard' }, { id: 'tts-1-hd', label: 'TTS-1 HD' }],
    elevenlabs: [
      { id: 'eleven_multilingual_v2', label: 'Multilingual v2' },
      { id: 'eleven_turbo_v2_5', label: 'Turbo v2.5' },
      { id: 'eleven_flash_v2_5', label: 'Flash v2.5' }
    ]
  },
  musicProviders: [{ id: 'suno', label: 'Suno' }, { id: 'elevenlabs', label: 'ElevenLabs' }],
  musicModels: [{ id: 'music_v1', label: 'Music v1' }],
  outputFormats: [{ id: 'mp3_44100_128', label: 'MP3 standard' }],
  genres: ['Any', 'Pop', 'Electronic', 'Ambient', 'Cinematic'],
  moods: ['Any', 'Happy', 'Energetic', 'Dreamy', 'Epic', 'Calm'],
  soundCategories: ['Cinematic', 'Nature', 'Foley', 'Technology', 'Ambient', 'Other']
};

const MODES = [
  { id: 'voice', label: 'Speech', icon: Mic2 },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'sound', label: 'Sound FX', icon: Waves }
];

const apiOrigin = API_URL.replace(/\/api\/?$/, '');

const toAssetUrl = (value?: string | null) => {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return `${apiOrigin}/${String(value).replace(/^\/+/, '')}`;
};

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const parseStoredDuration = (value: unknown) => {
  if (Number.isFinite(Number(value)) && Number(value) >= 0) return Number(value);
  const parts = String(value || '').split(':').map(Number);
  if (parts.length < 2 || parts.some((part) => !Number.isFinite(part))) return 0;
  return parts.reduce((total, part) => (total * 60) + part, 0);
};

const formatPlaybackTime = (value: unknown) => {
  const seconds = Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
};

const AdminAudioPlayer = ({ src, storedDuration }: { src: string; storedDuration?: unknown }) => {
  const fallbackDuration = parseStoredDuration(storedDuration);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDuration);

  const updateDuration = (event: React.SyntheticEvent<HTMLAudioElement>) => {
    const mediaDuration = Number(event.currentTarget.duration);
    if (Number.isFinite(mediaDuration) && mediaDuration > 0) setDuration(mediaDuration);
  };

  return (
    <div className="audio-player-with-time">
      <audio
        controls
        preload="metadata"
        src={src}
        onLoadedMetadata={updateDuration}
        onDurationChange={updateDuration}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime || 0)}
        onEnded={() => setCurrentTime(0)}
      >
        Your browser does not support audio playback.
      </audio>
      <span className="audio-player-timing">
        {formatPlaybackTime(currentTime)} / {formatPlaybackTime(duration || fallbackDuration)}
      </span>
    </div>
  );
};

const typeLabel = (value?: string) => {
  const type = String(value || 'music').toLowerCase();
  if (type.includes('voice')) return 'Speech';
  if (type.includes('sound')) return 'Sound FX';
  return 'Music';
};

const AudioAdmin = () => {
  const { token } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [providers, setProviders] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [generationOptions, setGenerationOptions] = useState(FALLBACK_OPTIONS);
  const [pagination, setPagination] = useState({ page: 1, limit: 18, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [providerFilter, setProviderFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [activeMode, setActiveMode] = useState('voice');
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<any>(null);
  const [voices, setVoices] = useState<any[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [voiceForm, setVoiceForm] = useState({
    text: '',
    provider: 'elevenlabs',
    voice: 'rachel',
    modelId: 'eleven_multilingual_v2',
    stability: 0.5,
    similarity: 0.75,
    outputFormat: 'mp3_44100_128'
  });
  const [musicForm, setMusicForm] = useState({
    title: '',
    prompt: '',
    provider: 'elevenlabs',
    modelId: 'music_v1',
    genre: 'Any',
    mood: 'Any',
    durationSeconds: 30,
    instrumental: false,
    outputFormat: 'mp3_44100_128'
  });
  const [soundForm, setSoundForm] = useState({
    text: '',
    durationSeconds: 5,
    category: 'Cinematic',
    loop: false,
    promptInfluence: 0.3,
    outputFormat: 'mp3_44100_128'
  });

  const fetchAudio = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setError('');
      setRefreshError('');

      const params = new URLSearchParams({ page: String(page), limit: '18' });
      if (deferredSearch.trim()) params.set('search', deferredSearch.trim());
      if (providerFilter) params.set('provider', providerFilter);
      if (typeFilter) params.set('type', typeFilter);

      const data = await adminApi(`/admin/audio?${params.toString()}`, { token, cache: 'no-store' });
      setItems(data.items || []);
      setStats(data.stats || EMPTY_STATS);
      setProviders(data.providers || []);
      setTypes(data.types || []);
      setGenerationOptions({ ...FALLBACK_OPTIONS, ...(data.generationOptions || {}) });
      setPagination(data.pagination || { page, limit: 18, total: 0, totalPages: 1 });
      setLastUpdated(data.meta?.generatedAt || '');
      setError('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load audio generations';
      if (silent) setRefreshError(message);
      else setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [deferredSearch, page, providerFilter, token, typeFilter]);

  useEffect(() => {
    if (!token) return undefined;
    const initialRequest = window.setTimeout(() => fetchAudio(), 0);
    const refreshTimer = window.setInterval(() => fetchAudio(true), 60_000);
    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(refreshTimer);
    };
  }, [fetchAudio, token]);

  const fetchVoices = useCallback(async () => {
    try {
      setLoadingVoices(true);
      const data = await adminApi(`/admin/audio/voices?provider=${encodeURIComponent(voiceForm.provider)}&limit=60`, {
        token,
        cache: 'no-store'
      });
      const nextVoices = data.voices || [];
      setVoices(nextVoices);
      if (nextVoices.length > 0) {
        setVoiceForm((current) => ({
          ...current,
          voice: nextVoices.some((voice: any) => voice.id === current.voice) ? current.voice : nextVoices[0].id
        }));
      }
    } catch (err: unknown) {
      setVoices([]);
      setRefreshError(err instanceof Error ? err.message : 'Failed to load provider voices');
    } finally {
      setLoadingVoices(false);
    }
  }, [token, voiceForm.provider]);

  useEffect(() => {
    if (!token) return undefined;
    const timer = window.setTimeout(fetchVoices, 0);
    return () => window.clearTimeout(timer);
  }, [fetchVoices, token]);

  const voiceModels = useMemo(
    () => (generationOptions.voiceModels as Record<string, { id: string; label: string }[]>)?.[voiceForm.provider] || [],
    [generationOptions.voiceModels, voiceForm.provider]
  );

  const updateVoiceProvider = (provider: string) => {
    const models = (generationOptions.voiceModels as Record<string, { id: string; label: string }[]>)?.[provider] || [];
    setVoiceForm((current) => ({ ...current, provider, modelId: models[0]?.id || '' }));
  };

  const generatedAudioUrl = toAssetUrl(generated?.audioUrl || generated?.audio_url);

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (generating) return;

    let endpoint;
    let payload;
    if (activeMode === 'voice') {
      if (!voiceForm.text.trim()) return;
      endpoint = '/admin/audio/generate/voice';
      payload = { ...voiceForm, text: voiceForm.text.trim(), speakerBoost: true, voiceStyle: 0 };
    } else if (activeMode === 'music') {
      if (!musicForm.prompt.trim()) return;
      endpoint = '/admin/audio/generate/music';
      payload = {
        mode: 'advanced',
        prompt: musicForm.prompt.trim(),
        title: musicForm.title.trim(),
        provider: musicForm.provider,
        modelId: musicForm.modelId,
        genre: musicForm.genre,
        mood: musicForm.mood,
        durationSeconds: Number(musicForm.durationSeconds),
        forceInstrumental: musicForm.instrumental,
        outputFormat: musicForm.outputFormat
      };
    } else {
      if (!soundForm.text.trim()) return;
      endpoint = '/admin/audio/generate/sound-effect';
      payload = {
        ...soundForm,
        text: soundForm.text.trim(),
        durationSeconds: Number(soundForm.durationSeconds),
        promptInfluence: Number(soundForm.promptInfluence),
        modelId: 'eleven_text_to_sound_v2'
      };
    }

    try {
      setGenerating(true);
      setError('');
      const result = await adminApi(endpoint, { token, method: 'POST', data: payload });
      setGenerated(result);
      if (result.warning) toast.warn(result.warning);
      else toast.success(`${MODES.find((mode) => mode.id === activeMode)?.label || 'Audio'} generated`);
      await fetchAudio(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Audio generation failed';
      setError(message);
      toast.error(message);
    } finally {
      setGenerating(false);
    }
  };

  const isPromptReady = activeMode === 'voice'
    ? voiceForm.text.trim()
    : activeMode === 'music'
      ? musicForm.prompt.trim()
      : soundForm.text.trim();

  if (loading) {
    return <div className="audio-admin-state"><RefreshCw className="animate-spin" size={24} /><span>Loading voice and audio data...</span></div>;
  }

  if (error && items.length === 0) {
    return (
      <div className="audio-admin-state audio-admin-state-error">
        <AlertTriangle size={28} />
        <strong>Voice and audio data unavailable</strong>
        <span>{error}</span>
        <button className="btn btn-primary" onClick={() => fetchAudio()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="audio-admin-page">
      <div className="page-header audio-admin-header">
        <div>
          <h1 className="page-title">Voice &amp; Audio</h1>
          <p className="audio-admin-updated">
            {lastUpdated ? `Updated ${new Date(lastUpdated).toLocaleString()}` : 'Live audio-generation data'}
          </p>
        </div>
        <button className="btn btn-secondary audio-refresh" onClick={() => fetchAudio(true)} disabled={refreshing}>
          <RefreshCw className={refreshing ? 'animate-spin' : ''} size={15} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {(error || refreshError) && (
        <div className="audio-admin-error"><AlertTriangle size={16} />{error || `Refresh failed: ${refreshError}`}</div>
      )}

      <div className="audio-stats-grid">
        <div className="audio-stat"><span>Total audio</span><strong>{Number(stats.total || 0).toLocaleString()}</strong><AudioLines size={18} /></div>
        <div className="audio-stat"><span>Generated today</span><strong>{Number(stats.generatedToday || 0).toLocaleString()}</strong><Sparkles size={18} /></div>
        <div className="audio-stat"><span>Speech</span><strong>{Number(stats.voice || 0).toLocaleString()}</strong><Mic2 size={18} /></div>
        <div className="audio-stat"><span>Music</span><strong>{Number(stats.music || 0).toLocaleString()}</strong><Music2 size={18} /></div>
        <div className="audio-stat"><span>Sound effects</span><strong>{Number(stats.soundEffects || 0).toLocaleString()}</strong><Waves size={18} /></div>
        <div className="audio-stat"><span>Average generation</span><strong>{(Number(stats.averageGenerationMs || 0) / 1000).toFixed(1)}s</strong><Volume2 size={18} /></div>
      </div>

      <section className="audio-generator-panel">
        <div className="audio-generator-main">
          <div className="audio-generator-heading">
            <div><Headphones size={19} /><div><h2>Admin Audio Studio</h2><span>Generate with the same providers and controls exposed in the client.</span></div></div>
            <div className="audio-mode-tabs">
              {MODES.map(({ id, label, icon: Icon }) => (
                <button key={id} type="button" className={activeMode === id ? 'active' : ''} onClick={() => setActiveMode(id)}>
                  <Icon size={14} />{label}
                </button>
              ))}
            </div>
          </div>

          <form className="audio-generator-form" onSubmit={handleGenerate}>
            {activeMode === 'voice' && (
              <>
                <textarea maxLength={5000} value={voiceForm.text} onChange={(event) => setVoiceForm((current) => ({ ...current, text: event.target.value }))} placeholder="Enter the script for your voiceover..." required />
                <div className="audio-form-grid audio-form-grid-four">
                  <label><span>Provider</span><select value={voiceForm.provider} onChange={(event) => updateVoiceProvider(event.target.value)}>{generationOptions.voiceProviders.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <label><span>Voice</span><select value={voiceForm.voice} disabled={loadingVoices} onChange={(event) => setVoiceForm((current) => ({ ...current, voice: event.target.value }))}>{voices.length === 0 && <option value={voiceForm.voice}>{loadingVoices ? 'Loading voices...' : voiceForm.voice}</option>}{voices.map((voice) => <option key={voice.id} value={voice.id}>{voice.name || voice.id}</option>)}</select></label>
                  <label><span>Model</span><select value={voiceForm.modelId} onChange={(event) => setVoiceForm((current) => ({ ...current, modelId: event.target.value }))}>{voiceModels.map((model: { id: string; label: string }) => <option key={model.id} value={model.id}>{model.label}</option>)}</select></label>
                  <label><span>Format</span><select value={voiceForm.outputFormat} onChange={(event) => setVoiceForm((current) => ({ ...current, outputFormat: event.target.value }))}>{generationOptions.outputFormats.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                </div>
                <div className="audio-range-grid">
                  <label><span>Stability <b>{Number(voiceForm.stability).toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" value={voiceForm.stability} onChange={(event) => setVoiceForm((current) => ({ ...current, stability: Number(event.target.value) }))} /></label>
                  <label><span>Similarity <b>{Number(voiceForm.similarity).toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" value={voiceForm.similarity} onChange={(event) => setVoiceForm((current) => ({ ...current, similarity: Number(event.target.value) }))} /></label>
                </div>
              </>
            )}

            {activeMode === 'music' && (
              <>
                <textarea value={musicForm.prompt} onChange={(event) => setMusicForm((current) => ({ ...current, prompt: event.target.value }))} placeholder="Describe the song, arrangement, instruments, and atmosphere..." required />
                <input value={musicForm.title} onChange={(event) => setMusicForm((current) => ({ ...current, title: event.target.value }))} placeholder="Track title, optional" />
                <div className="audio-form-grid audio-form-grid-four">
                  <label><span>Provider</span><select value={musicForm.provider} onChange={(event) => setMusicForm((current) => ({ ...current, provider: event.target.value }))}>{generationOptions.musicProviders.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <label><span>Model</span><select value={musicForm.modelId} onChange={(event) => setMusicForm((current) => ({ ...current, modelId: event.target.value }))}>{generationOptions.musicModels.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <label><span>Genre</span><select value={musicForm.genre} onChange={(event) => setMusicForm((current) => ({ ...current, genre: event.target.value }))}>{generationOptions.genres.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label><span>Mood</span><select value={musicForm.mood} onChange={(event) => setMusicForm((current) => ({ ...current, mood: event.target.value }))}>{generationOptions.moods.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                </div>
                <div className="audio-inline-options">
                  <label><span>Duration</span><input type="number" min="5" max="180" value={musicForm.durationSeconds} onChange={(event) => setMusicForm((current) => ({ ...current, durationSeconds: Number(event.target.value) || 0 }))} /></label>
                  <label><span>Format</span><select value={musicForm.outputFormat} onChange={(event) => setMusicForm((current) => ({ ...current, outputFormat: event.target.value }))}>{generationOptions.outputFormats.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <label className="audio-checkbox"><input type="checkbox" checked={musicForm.instrumental} onChange={(event) => setMusicForm((current) => ({ ...current, instrumental: event.target.checked }))} /><span>Instrumental only</span></label>
                </div>
              </>
            )}

            {activeMode === 'sound' && (
              <>
                <textarea value={soundForm.text} onChange={(event) => setSoundForm((current) => ({ ...current, text: event.target.value }))} placeholder="Describe the sound effect, timing, texture, and environment..." required />
                <div className="audio-form-grid audio-form-grid-three">
                  <label><span>Category</span><select value={soundForm.category} onChange={(event) => setSoundForm((current) => ({ ...current, category: event.target.value }))}>{generationOptions.soundCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                  <label><span>Duration (1-22s)</span><input type="number" min="1" max="22" step="1" value={soundForm.durationSeconds} onChange={(event) => setSoundForm((current) => ({ ...current, durationSeconds: Number(event.target.value) || 0 }))} /></label>
                  <label><span>Format</span><select value={soundForm.outputFormat} onChange={(event) => setSoundForm((current) => ({ ...current, outputFormat: event.target.value }))}>{generationOptions.outputFormats.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                </div>
                <div className="audio-inline-options">
                  <label className="audio-influence"><span>Prompt influence <b>{Number(soundForm.promptInfluence).toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" value={soundForm.promptInfluence} onChange={(event) => setSoundForm((current) => ({ ...current, promptInfluence: Number(event.target.value) }))} /></label>
                  <label className="audio-checkbox"><input type="checkbox" checked={soundForm.loop} onChange={(event) => setSoundForm((current) => ({ ...current, loop: event.target.checked }))} /><span>Create seamless loop</span></label>
                </div>
              </>
            )}

            <button className="btn btn-primary audio-generate-btn" type="submit" disabled={generating || !isPromptReady}>
              {generating ? <RefreshCw className="animate-spin" size={15} /> : <Sparkles size={15} />}
              {generating ? 'Generating...' : `Generate ${MODES.find((mode) => mode.id === activeMode)?.label}`}
            </button>
          </form>
        </div>

        <div className="audio-generator-preview">
          {generating ? (
            <div className="audio-preview-empty"><RefreshCw className="animate-spin" size={26} /><span>Generating audio...</span></div>
          ) : generatedAudioUrl ? (
            <div className="audio-preview-result">
              <div className="audio-preview-art"><Volume2 size={38} /></div>
              <div><span className="audio-type-pill">{typeLabel(generated.audioType || generated.audio_type)}</span><h3>{generated.title || 'Generated audio'}</h3><p>{generated.provider || 'Provider result'}</p></div>
              <AdminAudioPlayer key={generatedAudioUrl} src={generatedAudioUrl} storedDuration={generated.duration} />
              <a className="btn btn-secondary" href={generatedAudioUrl} download><Download size={14} /> Download</a>
            </div>
          ) : (
            <div className="audio-preview-empty"><Volume2 size={34} /><strong>Audio preview</strong><span>Your generated track will be playable here.</span></div>
          )}
        </div>
      </section>

      <div className="audio-toolbar">
        <div className="audio-search"><Search size={15} /><input value={searchQuery} onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }} placeholder="Search title, prompt, user, provider, or voice" /></div>
        <select value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}><option value="">All types</option>{types.map((item) => <option key={item.type} value={item.type}>{typeLabel(item.type)} ({Number(item.count || 0).toLocaleString()})</option>)}</select>
        <select value={providerFilter} onChange={(event) => { setProviderFilter(event.target.value); setPage(1); }}><option value="">All providers</option>{providers.map((item) => <option key={item.provider} value={item.provider}>{item.provider} ({Number(item.count || 0).toLocaleString()})</option>)}</select>
        <span>{Number(pagination.total || 0).toLocaleString()} result{pagination.total === 1 ? '' : 's'}</span>
      </div>

      <div className="audio-library-grid">
        {items.map((item) => (
          <article className="audio-job-card" key={item.id}>
            <div className="audio-job-top">
              <div className={`audio-job-icon audio-job-icon-${typeLabel(item.audioType).toLowerCase().replace(' ', '-')}`}>
                {typeLabel(item.audioType) === 'Speech' ? <Mic2 size={20} /> : typeLabel(item.audioType) === 'Sound FX' ? <Waves size={20} /> : <Music2 size={20} />}
              </div>
              <div><span className="audio-type-pill">{typeLabel(item.audioType)}</span><h3>{item.title || 'Untitled audio'}</h3></div>
              {item.audioUrl && <a className="audio-download" href={item.audioUrl} download aria-label={`Download ${item.title || 'audio'}`}><Download size={15} /></a>}
            </div>
            <p className="audio-job-prompt">{item.prompt || 'No prompt stored'}</p>
            {item.audioUrl ? <AdminAudioPlayer src={item.audioUrl} storedDuration={item.duration} /> : <div className="audio-missing">Audio file unavailable</div>}
            <div className="audio-job-tags"><span>{item.provider || 'unknown'}</span>{item.genre && <span>{item.genre}</span>}{item.duration && <span>{item.duration}</span>}</div>
            <div className="audio-job-footer"><span>{item.email || item.name || 'Unknown user'}</span><span>{formatDate(item.createdAt)}</span></div>
          </article>
        ))}
        {items.length === 0 && <div className="audio-empty"><AudioLines size={26} /><strong>No audio generations found</strong><span>Try changing the search or filters.</span></div>}
      </div>

      {pagination.totalPages > 1 && (
        <div className="audio-pagination">
          <button className="btn btn-secondary" disabled={page <= 1 || refreshing} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= pagination.totalPages || refreshing} onClick={() => setPage((current) => current + 1)}>Next</button>
        </div>
      )}
    </div>
  );
};

export default AudioAdmin;
