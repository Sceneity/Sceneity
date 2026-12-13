import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Video, Sparkles, Download, X, Play, Check } from 'lucide-react';
import axios from 'axios';
import { resolveAudioUrl } from '../utils/mediaUtils';
import './AudioModals.css';

const WAVE_COLORS = [
    { id: '0x6366f1', label: 'Indigo', color: '#6366f1' },
    { id: '0x10b981', label: 'Emerald', color: '#10b981' },
    { id: '0xec4899', label: 'Pink Rose', color: '#ec4899' },
    { id: '0xf59e0b', label: 'Amber Gold', color: '#f59e0b' },
    { id: '0x06b6d4', label: 'Cyan Blue', color: '#06b6d4' }
];

const BG_THEMES = [
    { id: '0x0f172a', label: 'Dark Slate' },
    { id: '0x1e1b4b', label: 'Deep Purple' },
    { id: '0x022c22', label: 'Forest Green' },
    { id: '0x18181b', label: 'Obsidian' }
];

export default function AudiogramModal({ isOpen, onClose, audioTrack }: any) {
    const [waveColor, setWaveColor] = useState('0x6366f1');
    const [bgColor, setBgColor] = useState('0x0f172a');
    const [loading, setLoading] = useState(false);
    const [videoUrl, setVideoUrl] = useState<any>(null);
    const [error, setError] = useState('');

    if (!isOpen || !audioTrack) return null;

    const handleGenerateAudiogram = async () => {
        setLoading(true);
        setError('');
        setVideoUrl(null);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/audiogram', {
                audioUrl: audioTrack.audio_url,
                coverUrl: audioTrack.cover_url || null,
                title: audioTrack.title || 'Audiogram',
                waveColor,
                bgColor
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success && res.data.videoUrl) {
                setVideoUrl(res.data.videoUrl);
            }
        } catch (err: any) {
            console.error('Audiogram generation error:', err);
            setError(err.response?.data?.error || 'Failed to render audiogram video');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadVideo = () => {
        if (!videoUrl) return;
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = `audiogram-${audioTrack.id || 'video'}.mp4`;
        a.click();
    };

    if (!isOpen || !audioTrack) return null;

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content voice-clone-modal" style={{ maxWidth: '560px' }}>
                <div className="audio-modal-header">
                    <h3><Video className="icon-gold" size={20} /> Social Video & Audiogram Generator</h3>
                    <button type="button" className="close-btn" onClick={onClose}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px' }}>
                        Convert your AI audio track into an animated waveform MP4 video with artwork for Instagram, TikTok, and YouTube Shorts.
                    </p>

                    <div style={{ background: '#f9fafb', padding: '12px 16px', borderRadius: '10px', marginBottom: '16px', border: '1px solid #e5e7eb' }}>
                        <strong style={{ fontSize: '14px', color: '#111827', display: 'block' }}>{audioTrack.title || 'Selected Track'}</strong>
                        <small style={{ color: '#6b7280' }}>{audioTrack.genre || 'AI Audio'} • {audioTrack.duration ? `${audioTrack.duration}s` : 'Full clip'}</small>
                    </div>

                    <div className="form-group">
                        <label>Waveform Animation Color</label>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                            {WAVE_COLORS.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setWaveColor(c.id)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '6px 12px',
                                        borderRadius: '8px',
                                        border: waveColor === c.id ? `2px solid ${c.color}` : '1px solid #e5e7eb',
                                        background: waveColor === c.id ? `${c.color}15` : '#ffffff',
                                        color: '#374151',
                                        fontSize: '12px',
                                        fontWeight: 500,
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: c.color }} />
                                    {c.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Background Theme</label>
                        <select
                            value={bgColor}
                            onChange={(e) => setBgColor(e.target.value)}
                            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#f9fafb', fontSize: '13px' }}
                        >
                            {BG_THEMES.map((theme) => (
                                <option key={theme.id} value={theme.id}>{theme.label}</option>
                            ))}
                        </select>
                    </div>

                    {error && <div className="modal-error" style={{ marginBottom: '12px' }}>{error}</div>}

                    {videoUrl && (
                        <div style={{ marginTop: '16px', background: '#000000', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
                            <video
                                controls
                                autoPlay
                                src={videoUrl}
                                style={{ width: '100%', maxHeight: '280px', borderRadius: '8px' }}
                            />
                        </div>
                    )}
                </div>

                <div className="audio-modal-footer">
                    <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>Close</button>
                    {videoUrl ? (
                        <button type="button" className="audio-primary-btn" onClick={handleDownloadVideo}>
                            <Download size={16} /> Download MP4 Video
                        </button>
                    ) : (
                        <button type="button" className="audio-primary-btn" onClick={handleGenerateAudiogram} disabled={loading}>
                            <Sparkles size={16} />
                            {loading ? 'Rendering Video (FFmpeg)...' : 'Render MP4 Audiogram'}
                        </button>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
