import { Pause, Play, Plus } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import { formatTime } from '../utils/formatters';
import './FreesoundResults.css';

export default function FreesoundResults() {
    const { sound } = useAudioContext();
    if (!sound.results.length) return null;

    return (
        <div className="audio-sfx-results">
            {sound.results.map((item) => {
                const isActive = sound.preview.id === item.id;
                const currentTime = isActive ? sound.preview.currentTime : 0;
                const duration = isActive ? (sound.preview.duration || item.duration || 0) : (item.duration || 0);
                const progress = Math.min(100, (currentTime / (duration || 1)) * 100);
                return (
                    <div className="audio-sfx-result" key={item.id}>
                        <div className="audio-sfx-result-card">
                            <div className="audio-sfx-result-header">
                                <strong>{item.name}</strong>
                                <button
                                    type="button"
                                    className="audio-sfx-secondary audio-sfx-add-btn"
                                    onClick={() => sound.importFreesound(item)}
                                    disabled={sound.importingId === item.id}
                                    aria-label={sound.importingId === item.id ? 'Importing sound effect' : 'Add to library'}
                                    title={sound.importingId === item.id ? 'Importing' : 'Add to library'}
                                >
                                    {sound.importingId === item.id ? <FiLoader className="spin" size={16} /> : <Plus size={18} strokeWidth={2.5} />}
                                </button>
                            </div>
                            {item.previewUrl && (
                                <div className="audio-sfx-control">
                                    <button type="button" className="audio-sfx-play-btn" onClick={(event) => sound.togglePreview(event, item)} aria-label={isActive && sound.preview.playing ? 'Pause preview' : 'Play preview'}>
                                        {isActive && sound.preview.playing ? <Pause size={14} /> : <Play size={14} />}
                                    </button>
                                    <input
                                        type="range"
                                        className="audio-sfx-progress-range"
                                        min="0"
                                        max={duration}
                                        step="0.01"
                                        value={currentTime}
                                        onMouseDown={sound.startPreviewSeeking}
                                        onTouchStart={sound.startPreviewSeeking}
                                        onChange={(event) => sound.seekPreview(item, Number(event.target.value))}
                                        onMouseUp={sound.commitPreviewSeek}
                                        onTouchEnd={sound.commitPreviewSeek}
                                        onTouchCancel={sound.cancelPreviewSeeking}
                                        style={{ backgroundSize: `${progress}% 100%` }}
                                    />
                                    <span className="audio-sfx-time-pill">{isActive ? `${formatTime(currentTime)} / ${formatTime(duration)}` : formatTime(item.duration || 0)}</span>
                                    <audio src={item.previewUrl} preload="metadata" onLoadedMetadata={(event) => sound.updatePreviewTime(event, item)} onTimeUpdate={(event) => sound.updatePreviewTime(event, item)} onEnded={() => sound.endPreview(item)} />
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
            {sound.nextPage && (
                <button className="audio-sfx-more" type="button" onClick={() => sound.searchFreesound(sound.nextPage ?? undefined)} disabled={sound.isSearching}>
                    {sound.isSearching ? 'Loading...' : 'Load more'}
                </button>
            )}
        </div>
    );
}
