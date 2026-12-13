import { useState } from 'react';
import { SlidersHorizontal, Trash2, Headphones, Download } from 'lucide-react';
import { useAudioContext } from '../context/useAudioContext';
import { audioService } from '../../../services/audioService';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import './AudioStudioPanel.css';

export default function AudioStudioPanel() {
    const { history, requestPlayback } = useAudioContext();
    const [title, setTitle] = useState('My Studio Mix');
    const [tracks, setTracks] = useState<any[]>([]);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');

    const availableClips = history.history.filter(item => item.audio_url);

    const handleAddTrack = (e: any) => {
        const clipId = e.target.value;
        if (!clipId) return;
        
        const clip = availableClips.find(c => c.id === clipId || c.id === Number(clipId));
        if (clip) {
            setTracks([
                ...tracks,
                {
                    id: Date.now() + Math.random(),
                    clipId: clip.id,
                    title: clip.title || 'Untitled Clip',
                    url: clip.audio_url,
                    startTime: 0,
                    volume: 1
                }
            ]);
        }
        e.target.value = ''; // reset dropdown
    };

    const handleTrackChange = (index: any, field: any, value: any) => {
        const updated = [...tracks];
        updated[index][field] = value;
        setTracks(updated);
    };

    const handleRemoveTrack = (index: any) => {
        setTracks(tracks.filter((_, i) => i !== index));
    };

    const handleExportMix = async () => {
        if (tracks.length === 0) {
            setError('Please add at least one track to export a mix.');
            return;
        }

        setGenerating(true);
        setError('');

        try {
            const res = await audioService.exportTimelineProject({
                title,
                tracks: tracks.map(t => ({
                    url: t.url,
                    startTime: Number(t.startTime) || 0,
                    volume: Number(t.volume) || 1
                }))
            });

            if (res.success) {
                const newItem = {
                    id: res.projectId || Date.now(),
                    title,
                    audio_url: res.audioUrl,
                    genre: 'Studio Mix',
                    duration: undefined,
                    created_at: new Date().toISOString()
                };
                history.addGeneratedItem(newItem);
                requestPlayback(newItem);
                toast.success('Mix exported successfully!', DEFAULT_TOAST_OPTIONS);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to export mix');
            toast.error('Failed to export mix', DEFAULT_TOAST_OPTIONS);
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content">
            <div className="audio-panel-header">
                <div className="audio-panel-title">
                    <div className="creator-icon"><SlidersHorizontal size={20} /></div>
                    <div><h2>Audio Studio</h2></div>
                </div>
            </div>

            <div className="audio-tab-form-body">
                <div>
                    <div><label>Project Title</label></div>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Master Mix #1"
                        className="audio-panel-input"
                    />
                </div>

                <div className="timeline-tracks-container">
                    {tracks.length === 0 ? (
                        <div className="timeline-empty-card">
                            <Headphones size={32} opacity={0.5} />
                            <p style={{ margin: 0 }}>No tracks added yet. Select a clip below.</p>
                        </div>
                    ) : (
                        tracks.map((track, idx) => (
                            <div key={track.id} className="timeline-track-card">
                                <div className="timeline-track-header">
                                    <strong className="timeline-track-title">{track.title}</strong>
                                    <button type="button" className="dialogue-remove-btn" onClick={() => handleRemoveTrack(idx)} title="Remove track">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                                <div className="timeline-track-controls">
                                    <div className="timeline-track-slider-group">
                                        <label>Start Time: {track.startTime}s</label>
                                        <input 
                                            type="range" 
                                            min="0" max="60" step="0.1" 
                                            value={track.startTime} 
                                            onChange={(e) => handleTrackChange(idx, 'startTime', e.target.value)} 
                                        />
                                    </div>
                                    <div className="timeline-track-slider-group">
                                        <label>Volume: {Math.round(track.volume * 100)}%</label>
                                        <input 
                                            type="range" 
                                            min="0" max="2" step="0.05" 
                                            value={track.volume} 
                                            onChange={(e) => handleTrackChange(idx, 'volume', e.target.value)} 
                                        />
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
                
                <div>
                    <select 
                        className="timeline-add-clip-select"
                        onChange={handleAddTrack}
                        value=""
                    >
                        <option value="" disabled>+ Add Track from Library...</option>
                        {availableClips.map(clip => (
                            <option key={clip.id} value={clip.id}>
                                {clip.title || 'Untitled'} ({clip.genre || 'Audio'})
                            </option>
                        ))}
                    </select>
                </div>

                {error && <div className="audio-error-msg">{error}</div>}
            </div>

            <div className="audio-panel-action-row">
                <button
                    type="button"
                    className="audio-panel-btn"
                    onClick={handleExportMix}
                    disabled={generating || tracks.length === 0}
                >
                    {generating ? <span className="spin-loader"></span> : <Download size={16} />}
                    <span>{generating ? 'Exporting Mix...' : 'Export Mix'}</span>
                </button>
            </div>
        </div>
    );
}
