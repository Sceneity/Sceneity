import { Music2, Wand2 } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import { GENRES, LANGUAGES, MOODS, MUSIC_MODELS, MUSIC_PROVIDERS, QUALITIES, SONG_TYPES, TEMPOS, VOCAL_STYLES } from '../constants/music';
import { STYLE_CHIPS } from '../constants/presets';
import { useAudioContext } from '../context/useAudioContext';
import AudioDropdown from './AudioDropdown';
import GenerationProgress from './GenerationProgress';
import './MusicPanel.css';

export default function MusicPanel() {
    const { music } = useAudioContext();
    const handleKeyDown = (event: any) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            const canGenerate = music.mode === 'simple' 
                ? Boolean(music.prompt.trim())
                : Boolean(music.lyrics.trim() || music.style.trim() || music.prompt.trim());
            if (!music.loading && canGenerate) {
                music.generateMusic();
            }
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content audio-sheet-content-music">
            <div className="audio-panel-header">
                <div className="audio-panel-title">
                    <div className="creator-icon"><Music2 size={20} /></div>
                    <div><h2>Music</h2></div>
                </div>
            </div>
            <div className="audio-tab-form-body">
                <div className="audio-panel-switch music-mode-switch" role="tablist" aria-label="Song creation mode">
                    <button
                        type="button"
                        className={music.mode === 'simple' ? 'active' : ''}
                        onClick={() => music.setMode('simple')}
                        disabled={music.loading}
                    >
                        Simple
                    </button>
                    <button
                        type="button"
                        className={music.mode === 'advanced' ? 'active' : ''}
                        onClick={() => music.setMode('advanced')}
                        disabled={music.loading}
                    >
                        Advanced
                    </button>
                </div>

                <div className="audio-panel-section music-generator-form">
                    <div className="audio-field-group">
                        <label className="audio-field-label">Title</label>
                        <input
                            type="text"
                            value={music.title}
                            onChange={(event) => music.setTitle(event.target.value)}
                            placeholder="Name your song..."
                            disabled={music.loading}
                            className="audio-panel-input"
                        />
                    </div>

                    {music.mode === 'simple' ? (
                        <div className="music-simple-fields">
                            <AudioDropdown
                                label="Type of song"
                                value={music.songType}
                                onChange={music.setSongType}
                                options={SONG_TYPES}
                                disabled={music.loading}
                            />
                            <div className="audio-field-group">
                                <label className="audio-field-label">Song Description &amp; Idea</label>
                                <textarea
                                    value={music.prompt}
                                    onChange={(event) => music.setPrompt(event.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Describe your song idea, mood, topic, genre, or instrumentation..."
                                    disabled={music.loading}
                                    className="song-main-prompt simple-song-idea audio-clean-textarea"
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="music-advanced-fields">
                            <div className="audio-field-group">
                                <label className="audio-field-label">Lyrics</label>
                                <textarea
                                    value={music.lyrics}
                                    onChange={(event) => music.setLyrics(event.target.value)}
                                    placeholder={'[Verse]\nWrite your lyrics here...\n\n[Chorus]\nAdd the hook or let the generator complete it.'}
                                    disabled={music.loading}
                                    className="song-lyrics-input audio-clean-textarea"
                                />
                            </div>
                            
                            <div className="audio-field-group">
                                <label className="audio-field-label">Style &amp; Instrumentation</label>
                                <textarea
                                    value={music.style}
                                    onChange={(event) => music.setStyle(event.target.value)}
                                    placeholder="e.g. upbeat acoustic pop, warm female vocal, modern drums, radio-ready chorus"
                                    disabled={music.loading}
                                    className="song-style-input audio-clean-textarea"
                                />
                            </div>

                            <div className="music-advanced-settings">
                                <div className="music-settings-group">
                                    <div className="music-settings-title">Composition</div>
                                    <div className="music-settings-grid">
                                        <AudioDropdown label="Genre" value={music.genre} onChange={music.setGenre} options={GENRES} disabled={music.loading} />
                                        <AudioDropdown label="Mood" value={music.mood} onChange={music.setMood} options={MOODS} disabled={music.loading} />
                                        <AudioDropdown label="Tempo" value={music.tempo} onChange={music.setTempo} options={TEMPOS} disabled={music.loading} />
                                    </div>
                                </div>

                                <div className="music-settings-group">
                                    <div className="music-settings-title">Vocals</div>
                                    <div className="music-settings-grid vocals-grid">
                                        <AudioDropdown label="Voice gender" value={music.vocalStyle} onChange={music.setVocalStyle} options={VOCAL_STYLES} disabled={music.loading} />
                                    </div>
                                </div>

                                <div className="music-settings-group music-system-group">
                                    <div className="music-settings-title">System</div>
                                    <div className="music-settings-grid system-grid">
                                        <AudioDropdown label="Quality" value={music.quality} onChange={music.setQuality} options={QUALITIES} disabled={music.loading} />
                                        <AudioDropdown label="Provider" value={music.provider} onChange={music.setProvider} options={MUSIC_PROVIDERS} disabled={music.loading} />
                                        <AudioDropdown label="Model" value={music.model} onChange={music.setModel} options={MUSIC_MODELS} disabled={music.loading} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="audio-panel-action-row">
                {music.jobStatus && (
                    <div style={{ marginBottom: 12 }}>
                        <GenerationProgress status={music.jobStatus} />
                    </div>
                )}
                <button
                    className="audio-panel-btn"
                    onClick={music.generateMusic}
                    disabled={
                        music.loading ||
                        (music.mode === 'simple'
                            ? !music.prompt.trim()
                            : (!music.lyrics.trim() && !music.style.trim() && !music.prompt.trim()))
                    }
                >
                    {music.loading ? <FiLoader className="spin" size={17} /> : <Wand2 size={17} />}
                    <span>{music.loading ? 'Creating' : music.mode === 'simple' ? 'Auto generate song' : 'Create song'}</span>
                </button>
            </div>
        </div>
    );
}
