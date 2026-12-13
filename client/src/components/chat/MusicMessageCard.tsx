import React, { useRef, useState } from 'react';
import { FiMusic, FiPlay, FiPause, FiDownload, FiCheck, FiLoader, FiVolume2, FiVolumeX } from 'react-icons/fi';
import './MusicMessageCard.css';

export default function MusicMessageCard({ src, title }: any) {
    const audioRef = useRef<any>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [downloaded, setDownloaded] = useState(false);

    const formatTime = (secs: any) => {
        if (!secs || isNaN(secs) || !isFinite(secs)) return '0:00';
        const mins = Math.floor(secs / 60);
        const remaining = Math.floor(secs % 60);
        return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
    };

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play().catch( (err: any) => console.error('Audio play error:', err));
        }
    };

    const handleSeek = (e: any) => {
        const value = Number(e.target.value);
        if (audioRef.current && isFinite(value)) {
            audioRef.current.currentTime = value;
            setCurrentTime(value);
        }
    };

    const toggleMute = () => {
        if (!audioRef.current) return;
        audioRef.current.muted = !isMuted;
        setIsMuted(!isMuted);
    };

    const handleDownload = async (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (downloading) return;
        setDownloading(true);
        try {
            const response = await fetch(src);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            const cleanTitle = (title || 'AI_Generated_Music').replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() || 'AI_Generated_Music';
            const extension = src.includes('.wav') ? 'wav' : 'mp3';
            a.download = `${cleanTitle}.${extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
            setDownloaded(true);
            setTimeout(() => setDownloaded(false), 2500);
        } catch (err) {
            console.error('Download failed, using direct link:', err);
            const a = document.createElement('a');
            a.href = src;
            a.download = title || 'audio.mp3';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="music-message-card">
            <audio
                ref={audioRef}
                src={src}
                onTimeUpdate={() => {
                    if (audioRef.current) setCurrentTime(audioRef.current.currentTime || 0);
                }}
                onLoadedMetadata={() => {
                    if (audioRef.current) setDuration(audioRef.current.duration || 0);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                    setIsPlaying(false);
                    setCurrentTime(0);
                }}
            />

            <div className="music-message-header">
                <div className="music-message-title-group">
                    <div className={`music-message-icon-badge ${isPlaying ? 'playing' : ''}`}>
                        <FiMusic size={18} />
                    </div>
                    <div className="music-message-meta">
                        <div className="music-message-title" title={title}>
                            {title || 'Music Track'}
                        </div>
                        {duration > 0 && (
                            <div className="music-message-subtitle">
                                {formatTime(duration)}
                            </div>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    className={`music-message-download-btn ${downloaded ? 'downloaded' : ''}`}
                    onClick={handleDownload}
                    title="Download Audio"
                >
                    {downloading ? (
                        <FiLoader size={15} className="spin-icon" />
                    ) : downloaded ? (
                        <FiCheck size={15} />
                    ) : (
                        <FiDownload size={15} />
                    )}
                    <span className="music-message-download-text">
                        {downloading ? 'Downloading...' : downloaded ? 'Saved' : 'Download'}
                    </span>
                </button>
            </div>

            <div className="music-message-controls">
                <button
                    type="button"
                    className="music-message-play-btn"
                    onClick={togglePlay}
                    title={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? <FiPause size={18} /> : <FiPlay size={18} style={{ marginLeft: '2px' }} />}
                </button>

                <div className="music-message-progress-wrap">
                    <input
                        type="range"
                        className="music-message-progress-slider"
                        min="0"
                        max={duration || 100}
                        step="0.1"
                        value={currentTime}
                        onChange={handleSeek}
                    />
                </div>

                <div className="music-message-time">
                    {formatTime(currentTime)} / {formatTime(duration)}
                </div>

                <div className={`music-message-visualizer ${isPlaying ? 'playing' : ''}`}>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                    <span></span>
                </div>

                <button
                    type="button"
                    className="music-message-mute-btn"
                    onClick={toggleMute}
                    title={isMuted ? 'Unmute' : 'Mute'}
                >
                    {isMuted ? <FiVolumeX size={16} /> : <FiVolume2 size={16} />}
                </button>
            </div>
        </div>
    );
}
