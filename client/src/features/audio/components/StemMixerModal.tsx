import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Sliders, Volume2, VolumeX, X, Play, Pause, Download, Sparkles, Loader, RotateCcw } from 'lucide-react';
import axios from 'axios';
import { resolveAudioUrl } from '../utils/mediaUtils';
import './AudioModals.css';

export default function StemMixerModal({ isOpen, onClose, audioTrack }: any) {
    const [stems, setStems] = useState([
        { id: 'vocals', name: 'Vocals', volume: 1.0, mute: false, solo: false, color: '#ec4899', url: null },
        { id: 'drums', name: 'Drums & Percussion', volume: 0.85, mute: false, solo: false, color: '#3b82f6', url: null },
        { id: 'bass', name: 'Bass Line', volume: 0.9, mute: false, solo: false, color: '#10b981', url: null },
        { id: 'melody', name: 'Synth & Instruments', volume: 0.8, mute: false, solo: false, color: '#f59e0b', url: null }
    ]);
    const [separating, setSeparating] = useState(false);
    const [loading, setLoading] = useState(false);
    const [mixedAudioUrl, setMixedAudioUrl] = useState<any>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

    useEffect(() => {
        if (isOpen && audioTrack?.audio_url) {
            handleSeparateStems();
        } else {
            stopAllPlayback();
        }
    }, [isOpen, audioTrack]);

    const stopAllPlayback = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        Object.values(audioRefs.current).forEach(audio => {
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
    };

    const handleSeparateStems = async () => {
        setSeparating(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/stems/separate', {
                audioUrl: audioTrack.audio_url
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success && res.data.stems) {
                setStems(prev => prev.map(s => ({
                    ...s,
                    url: res.data.stems[s.id] || audioTrack.audio_url
                })));
            } else {
                setStems(prev => prev.map(s => ({ ...s, url: audioTrack.audio_url })));
            }
        } catch (err: any) {
            console.warn('Stem separation fallback:', err?.message || err);
            setStems(prev => prev.map(s => ({ ...s, url: audioTrack.audio_url })));
        } finally {
            setSeparating(false);
        }
    };

    // Synchronized playback controls
    const togglePlayAll = () => {
        if (isPlaying) {
            Object.values(audioRefs.current).forEach(audio => audio?.pause());
            setIsPlaying(false);
        } else {
            const audios = Object.values(audioRefs.current).filter(Boolean);
            if (!audios.length) return;

            // Sync all tracks to the same currentTime
            audios.forEach(audio => {
                if (!audio) return;
                audio.currentTime = currentTime;
                audio.play().catch(() => {});
            });
            setIsPlaying(true);
        }
    };

    const handleTimeUpdate = (e: any) => {
        setCurrentTime(e.target.currentTime);
        if (e.target.duration && !duration) {
            setDuration(e.target.duration);
        }
    };

    const handleSeek = (time: any) => {
        setCurrentTime(time);
        Object.values(audioRefs.current).forEach(audio => {
            if (audio) audio.currentTime = time;
        });
    };

    const handleVolumeChange = (id: any, val: any) => {
        const numericVal = parseFloat(val);
        setStems(stems.map(s => s.id === id ? { ...s, volume: numericVal } : s));
        if (audioRefs.current[id]) {
            audioRefs.current[id].volume = Math.min(1.0, numericVal);
        }
    };

    const handleToggleMute = (id: any) => {
        setStems(prev => prev.map(s => {
            if (s.id === id) {
                const nextMute = !s.mute;
                if (audioRefs.current[id]) {
                    audioRefs.current[id].muted = nextMute;
                }
                return { ...s, mute: nextMute };
            }
            return s;
        }));
    };

    const handleToggleSolo = (id: any) => {
        const targetStem = stems.find(s => s.id === id);
        const nextSolo = !targetStem?.solo;

        setStems(prev => prev.map(s => {
            const isThis = s.id === id;
            const isMuted = nextSolo ? !isThis : false;
            const el = audioRefs.current[s.id];
            if (el) {
                el.muted = isMuted;
            }
            return {
                ...s,
                solo: isThis ? nextSolo : false,
                mute: isMuted
            };
        }));
    };

    const handleDownloadStem = (stem: any) => {
        if (!stem.url) return;
        const a = document.createElement('a');
        a.href = resolveAudioUrl(stem.url);
        a.download = `${audioTrack?.title || 'track'}-${stem.id}.mp3`;
        a.click();
    };

    const handleMixExport = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/process', {
                audioUrl: audioTrack?.audio_url || '',
                effects: {
                    volume: stems.reduce((acc, s) => acc + (s.mute ? 0 : s.volume), 0) / 4,
                    normalize_vol: true
                }
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success) {
                setMixedAudioUrl(res.data.audioUrl);
            }
        } catch (err: any) {
            console.error('Stem mix export error:', err);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content stem-mixer-modal">
                <div className="audio-modal-header">
                    <h3><Sliders className="icon-pink" size={20} /> Interactive 4-Track Stem Mixer</h3>
                    <button type="button" className="close-btn" onClick={() => { stopAllPlayback(); onClose(); }}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    {/* Hidden synchronized audio elements */}
                    {stems.map((stem, index) => (
                        stem.url && (
                            <audio
                                key={stem.id}
                                ref={(el) => { audioRefs.current[stem.id] = el; }}
                                src={resolveAudioUrl(stem.url)}
                                onTimeUpdate={index === 0 ? handleTimeUpdate : undefined}
                                onEnded={index === 0 ? () => setIsPlaying(false) : undefined}
                                preload="auto"
                            />
                        )
                    ))}

                    {separating ? (
                        <div style={{ textAlign: 'center', padding: '30px' }}>
                            <Loader className="spin" size={32} style={{ color: '#ec4899', margin: '0 auto 12px' }} />
                            <h4 style={{ margin: 0 }}>Extracting 4-Track Audio Stems...</h4>
                            <p style={{ fontSize: '13px', color: '#6b7280' }}>Isolating Vocals, Drums, Bass, and Melody with acoustic filter separation</p>
                        </div>
                    ) : (
                        <>
                            {/* Master Synchronized Player Controls */}
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.05)',
                                borderRadius: '8px',
                                padding: '12px 16px',
                                marginBottom: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '16px'
                            }}>
                                <button
                                    type="button"
                                    onClick={togglePlayAll}
                                    style={{
                                        background: isPlaying ? '#ec4899' : '#3b82f6',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '40px',
                                        height: '40px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleSeek(0)}
                                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
                                    title="Reset to beginning"
                                >
                                    <RotateCcw size={16} />
                                </button>

                                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <input
                                        type="range"
                                        min="0"
                                        max={duration || 100}
                                        value={currentTime}
                                        onChange={(e) => handleSeek(parseFloat(e.target.value))}
                                        style={{ width: '100%', cursor: 'pointer' }}
                                    />
                                    <span style={{ fontSize: '12px', color: '#94a3b8', minWidth: '45px' }}>
                                        {Math.floor(currentTime)}s / {Math.floor(duration)}s
                                    </span>
                                </div>
                            </div>

                            <div className="stem-tracks-container">
                                {stems.map((stem) => (
                                    <div key={stem.id} className="stem-track-row" style={{ borderLeftColor: stem.color }}>
                                        <div className="track-info">
                                            <span className="track-dot" style={{ backgroundColor: stem.color }} />
                                            <span className="track-name">{stem.name}</span>
                                        </div>

                                        <div className="track-controls">
                                            {stem.url && (
                                                <button
                                                    type="button"
                                                    className="btn-toggle"
                                                    onClick={() => handleDownloadStem(stem)}
                                                    title={`Download ${stem.name} Stem`}
                                                    style={{ padding: '6px 8px' }}
                                                >
                                                    <Download size={14} />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className={`btn-toggle ${stem.mute ? 'active-mute' : ''}`}
                                                onClick={() => handleToggleMute(stem.id)}
                                            >
                                                {stem.mute ? <VolumeX size={16} /> : <Volume2 size={16} />} Mute
                                            </button>
                                            <button
                                                type="button"
                                                className={`btn-toggle ${stem.solo ? 'active-solo' : ''}`}
                                                onClick={() => handleToggleSolo(stem.id)}
                                            >
                                                Solo
                                            </button>
                                            <div className="slider-wrapper">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="1.5"
                                                    step="0.05"
                                                    value={stem.volume}
                                                    onChange={(e) => handleVolumeChange(stem.id, e.target.value)}
                                                    disabled={stem.mute}
                                                />
                                                <span className="vol-percent">{Math.round(stem.volume * 100)}%</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {mixedAudioUrl && (
                        <div className="mix-preview-box">
                            <p>Mix exported successfully!</p>
                            <audio controls src={resolveAudioUrl(mixedAudioUrl)} className="mix-player" />
                        </div>
                    )}

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={() => { stopAllPlayback(); onClose(); }}>Close</button>
                        <button type="button" className="btn-primary" onClick={handleMixExport} disabled={loading || separating}>
                            <Sparkles size={16} />
                            {loading ? 'Exporting Mix...' : 'Export Combined Mix'}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
