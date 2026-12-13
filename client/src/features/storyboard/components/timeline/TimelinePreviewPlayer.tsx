import React, { useState } from 'react';
import {
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
    Maximize2,
    Repeat,
    Camera,
    Sparkles,
    Film
} from 'lucide-react';

export default function TimelinePreviewPlayer({
    activeClip,
    timelinePosition = 0,
    totalDuration = 30,
    isPlaying = false,
    onTogglePlay,
    onSeek,
    activeSubtitle = '',
    aspectRatio = '16:9',
    onChangeAspectRatio
}: any) {
    const [isMuted, setIsMuted] = useState(false);

    // Format seconds to SMPTE Timecode HH:MM:SS:FF (at 24 fps)
    const formatTimecode = (sec = 0) => {
        const totalFrames = Math.floor(sec * 24);
        const frames = String(totalFrames % 24).padStart(2, '0');
        const s = Math.floor(sec % 60);
        const m = Math.floor((sec / 60) % 60);
        const h = Math.floor(sec / 3600);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${frames}`;
    };

    const mediaUrl = activeClip?.video_url || activeClip?.image_url || activeClip?.media_url || activeClip?.mediaUrl;

    return (
        <section className="timeline-preview-monitor">
            {/* Monitor Header Specs */}
            <div className="preview-monitor-header">
                <div className="preview-clip-tag">
                    <Film size={12} style={{ color: '#0284c7' }} />
                    <span className="clip-tag-name">
                        {activeClip?.name || activeClip?.title || 'Main Program Preview'}
                    </span>
                    {activeClip?.shot_type && (
                        <span className="clip-tag-spec">
                            {activeClip.shot_type.replace('_', ' ').toUpperCase()} • {activeClip.lens || '50mm'}
                        </span>
                    )}
                </div>

                <div className="preview-aspect-toggle">
                    {['16:9', '2.39:1', '9:16'].map((ratio) => (
                        <button
                            key={ratio}
                            type="button"
                            onClick={() => onChangeAspectRatio?.(ratio)}
                            className={`aspect-pill-btn ${aspectRatio === ratio ? 'active' : ''}`}
                        >
                            {ratio}
                        </button>
                    ))}
                </div>
            </div>

            {/* Video Player Display Screen */}
            <div className={`preview-player-stage aspect-${aspectRatio.replace(':', '-').replace('.', '_')}`}>
                {mediaUrl ? (
                    activeClip?.video_url ? (
                        <video
                            src={mediaUrl}
                            className="preview-media-element"
                            muted={isMuted}
                            playsInline
                        />
                    ) : (
                        <img
                            src={mediaUrl}
                            alt="Preview frame"
                            className="preview-media-element"
                        />
                    )
                ) : (
                    <div className="preview-screen-placeholder">
                        <Camera size={36} style={{ color: '#334155', marginBottom: 6 }} />
                        <span className="placeholder-title">Sceneity Program Monitor</span>
                        <span className="placeholder-sub">Drag shots onto V1 track or click Generate Rough Cut</span>
                    </div>
                )}

                {/* Subtitle / Caption Overlay */}
                {activeSubtitle && (
                    <div className="preview-caption-overlay">
                        <span className="caption-text-box">{activeSubtitle}</span>
                    </div>
                )}

                {/* Film Watermark / Timecode Burn-in */}
                <div className="preview-tc-overlay">
                    <span>TC {formatTimecode(timelinePosition)}</span>
                </div>
            </div>

            {/* Transport Bar Controls */}
            <div className="preview-transport-bar">
                <div className="transport-timecode-group">
                    <span className="tc-current">{formatTimecode(timelinePosition)}</span>
                    <span className="tc-sep">/</span>
                    <span className="tc-total">{formatTimecode(totalDuration)}</span>
                </div>

                {/* Playback Controls */}
                <div className="transport-controls-cluster">
                    <button
                        type="button"
                        onClick={() => onSeek?.(Math.max(0, timelinePosition - 1))}
                        className="transport-btn"
                        title="Step Back 1s"
                    >
                        <SkipBack size={13} />
                    </button>

                    <button
                        type="button"
                        onClick={onTogglePlay}
                        className="transport-play-btn"
                        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    >
                        {isPlaying ? <Pause size={15} /> : <Play size={15} style={{ marginLeft: 2 }} />}
                    </button>

                    <button
                        type="button"
                        onClick={() => onSeek?.(Math.min(totalDuration, timelinePosition + 1))}
                        className="transport-btn"
                        title="Step Forward 1s"
                    >
                        <SkipForward size={13} />
                    </button>
                </div>

                {/* Right controls: Mute, Fullscreen */}
                <div className="transport-extra-tools">
                    <button
                        type="button"
                        onClick={() => setIsMuted(!isMuted)}
                        className="transport-tool-btn"
                        title={isMuted ? 'Unmute' : 'Mute'}
                    >
                        {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    </button>

                    <button
                        type="button"
                        className="transport-tool-btn"
                        title="Cinema Fullscreen"
                    >
                        <Maximize2 size={13} />
                    </button>
                </div>
            </div>
        </section>
    );
}
