import { AudioLines, Library, Search, Volume2 } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import { SOUND_CATEGORIES } from '../constants/soundfx';
import { SOUND_PROMPT_PRESETS } from '../constants/presets';
import { useAudioContext } from '../context/useAudioContext';
import AudioDropdown from './AudioDropdown';
import FreesoundResults from './FreesoundResults';
import './SoundFXPanel.css';

export default function SoundFXPanel() {
    const { sound } = useAudioContext();
    const handleKeyDown = (event: any) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            sound.generateSound();
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content audio-sheet-content-soundeffect">
            <div className="audio-panel-header">
                <div className="audio-panel-title"><div className="creator-icon"><Volume2 size={20} /></div><div><h2>Sound Effect</h2></div></div>
            </div>
            <div className="audio-tab-form-body">
                <div className="audio-sfx-tabs" role="tablist" aria-label="Sound effects mode">
                    <button type="button" className={sound.mode === 'ai' ? 'active' : ''} onClick={() => sound.setMode('ai')}><AudioLines size={16} /><span>AI Generate</span></button>
                    <button type="button" className={sound.mode === 'library' ? 'active' : ''} onClick={() => sound.setMode('library')}><Library size={16} /><span>Library</span></button>
                </div>
                {sound.mode === 'library' && (
                    <div className="audio-sfx-section">
                        <label className="audio-sfx-field">
                            <span>Search Library (Freesound)</span>
                            <div className="audio-sfx-search-row">
                                <input
                                    type="text"
                                    value={sound.query}
                                    onChange={(event) => sound.setQuery(event.target.value)}
                                    onKeyDown={(event) => event.key === 'Enter' && sound.searchFreesound(1)}
                                    placeholder="Rain, footsteps, cinematic whoosh..."
                                    disabled={sound.isSearching}
                                    className="audio-panel-input"
                                />
                                <button type="button" onClick={() => sound.searchFreesound(1)} disabled={!sound.query.trim() || sound.isSearching}>
                                    {sound.isSearching ? <FiLoader className="spin" size={16} /> : <Search size={16} />}
                                </button>
                            </div>
                        </label>
                        <FreesoundResults />
                    </div>
                )}
                {sound.mode === 'ai' && (
                    <div className="audio-sfx-section">
                        <div className="audio-field-group">
                            <label className="audio-field-label">Title</label>
                            <input type="text" value={sound.title} onChange={(event) => sound.setTitle(event.target.value)} placeholder="Name your sound effect..." disabled={sound.loading} className="audio-panel-input" />
                        </div>
                        <div className="audio-field-group">
                            <label className="audio-field-label">Prompt</label>
                            <textarea value={sound.text} onChange={(event) => sound.setText(event.target.value)} onKeyDown={handleKeyDown} placeholder="A loud explosion with trailing debris..." disabled={sound.loading} rows={5} className="audio-clean-textarea" />
                        </div>
                        <div className="audio-sfx-generate-options">
                            <AudioDropdown label="Type" value={sound.category} onChange={sound.setCategory} options={SOUND_CATEGORIES} disabled={sound.loading} className="audio-sfx-field audio-sfx-dropdown" />
                            <label className="audio-sfx-field audio-sfx-range"><span>Duration</span><input type="range" min="1" max="22" step="1" value={sound.duration} onChange={(event) => sound.setDuration(Number(event.target.value))} disabled={sound.loading} /><small>{sound.duration}s</small></label>
                            <label className="audio-sfx-field audio-sfx-range"><span>Prompt match</span><input type="range" min="0" max="1" step="0.05" value={sound.influence} onChange={(event) => sound.setInfluence(Number(event.target.value))} disabled={sound.loading} /><small>{Math.round(sound.influence * 100)}%</small></label>
                            <label className="audio-sfx-loop-toggle"><input type="checkbox" checked={sound.loop} onChange={(event) => sound.setLoop(event.target.checked)} disabled={sound.loading} /><span>Loop</span></label>
                        </div>
                    </div>
                )}
            </div>

            {sound.mode === 'ai' && (
                <div className="audio-panel-action-row">
                    <button className="audio-panel-btn audio-sfx-generate" type="button" onClick={sound.generateSound} disabled={!sound.text.trim() || sound.loading}>
                        {sound.loading ? <FiLoader className="spin" size={16} /> : <AudioLines size={16} />}
                        <span>{sound.loading ? 'Generating...' : 'Generate Sound Effect'}</span>
                    </button>
                </div>
            )}
        </div>
    );
}


