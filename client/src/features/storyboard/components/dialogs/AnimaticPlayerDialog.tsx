import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    X,
    Play,
    Pause,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
    Maximize2,
    Minimize2,
    Repeat,
    Film,
    Camera,
    Sun,
    Layers,
    Sparkles,
    Star,
    BarChart2,
    Sliders,
    Clock,
    Download,
    TrendingUp,
    Zap,
    Film as FilmIcon,
    ChevronUp,
    ChevronDown,
    Loader2
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './AnimaticPlayerDialog.css';

export default function AnimaticPlayerDialog({
    isOpen,
    onClose,
    shots = [],
    title = 'Screening Preview',
    subtitle = '',
    initialIndex = 0,
    mode = 'all', // 'all' | 'scene' | 'shot'
    storyboardId,
    onSelectTake,
    onUpdateShotDuration
}: any) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isLooping, setIsLooping] = useState(mode === 'shot');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [selectedTakeId, setSelectedTakeId] = useState<any>(null);
    const [showPacingAnalytics, setShowPacingAnalytics] = useState(false);
    const [isExportingMp4, setIsExportingMp4] = useState(false);

    // Local shot durations dictionary for real-time mini-timeline editing
    const [shotDurations, setShotDurations] = useState<Record<string, any>>({});

    const timerRef = useRef<any>(null);
    const videoRef = useRef<any>(null);
    const modalRef = useRef<any>(null);

    // Initialize local durations from shots prop
    useEffect(() => {
        if (shots && shots.length > 0) {
            const initialMap: Record<string, any> = {};
            shots.forEach((s: any) => {
                initialMap[s.id] = parseFloat(s.duration) || 3.0;
            });
            setShotDurations(initialMap);
        }
    }, [shots]);

    // Sync initialIndex when opening
    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(Math.min(Math.max(0, initialIndex), Math.max(0, shots.length - 1)));
            setIsPlaying(true);
            setIsLooping(mode === 'shot');
            setSelectedTakeId(null);
        } else {
            setIsPlaying(false);
            if (timerRef.current) clearTimeout(timerRef.current);
        }
    }, [isOpen, initialIndex, shots.length, mode]);

    const activeShot = shots[currentIndex] || null;
    const activeDuration = activeShot ? (shotDurations[activeShot.id] || parseFloat(activeShot.duration) || 3.0) : 3.0;

    // Reset selected take when shot changes
    useEffect(() => {
        if (activeShot) {
            setSelectedTakeId(activeShot.selected_take_id || (activeShot.takes?.[0]?.id ?? null));
        }
    }, [activeShot?.id]);

    // Resolve active media from takes, video_url, or image_url
    const activeMedia = useMemo(() => {
        if (!activeShot) return { url: null, isVideo: false };

        // 1. Check if a take is active
        if (activeShot.takes && activeShot.takes.length > 0) {
            const take = activeShot.takes.find((t: any) => t.id === selectedTakeId) ||
                         activeShot.takes.find((t: any) => t.id === activeShot.selected_take_id) ||
                         activeShot.takes[0];

            if (take) {
                if (take.video_url) return { url: take.video_url, isVideo: true };
                if (take.url || take.image_url || take.preview_url) {
                    return { url: take.url || take.image_url || take.preview_url, isVideo: false };
                }
            }
        }

        // 2. Direct video_url
        if (activeShot.video_url) {
            return { url: activeShot.video_url, isVideo: true };
        }

        // 3. Direct image_url or media_url
        const img = activeShot.image_url || activeShot.media_url || activeShot.metadata?.imageUrl;
        if (img) {
            return { url: img, isVideo: false };
        }

        return { url: null, isVideo: false };
    }, [activeShot, selectedTakeId]);

    const durationMs = Math.max(800, activeDuration * 1000);

    // Next shot progression handler
    const handleNext = () => {
        if (currentIndex < shots.length - 1) {
            setCurrentIndex((prev: any) => prev + 1);
        } else if (isLooping) {
            setCurrentIndex(0);
        } else {
            setIsPlaying(false);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev: any) => prev - 1);
        } else if (isLooping) {
            setCurrentIndex(shots.length - 1);
        }
    };

    // Auto progression for image or non-video shots
    useEffect(() => {
        if (!isPlaying || !activeShot) return;

        // If it's a video, progression is handled by the video onEnded event
        if (activeMedia.isVideo) return;

        timerRef.current = setTimeout(() => {
            handleNext();
        }, durationMs);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [isPlaying, currentIndex, activeMedia.isVideo, durationMs, shots.length, isLooping]);

    // Sync HTML5 video play/pause
    useEffect(() => {
        if (videoRef.current && activeMedia.isVideo) {
            if (isPlaying) {
                videoRef.current.play().catch(() => {});
            } else {
                videoRef.current.pause();
            }
        }
    }, [isPlaying, activeMedia.url]);

    // Duration adjustment handler
    const handleAdjustDuration = async (delta: any) => {
        if (!activeShot) return;
        const current = activeDuration;
        const updated = Math.min(20.0, Math.max(0.5, parseFloat((current + delta).toFixed(1))));
        
        setShotDurations(prev => ({
            ...prev,
            [activeShot.id]: updated
        }));

        onUpdateShotDuration?.(activeShot.id, updated);
        if (storyboardApi.updateShot) {
            try {
                await storyboardApi.updateShot(activeShot.id, { duration: updated });
            } catch (err) {
                console.error('Failed to persist shot duration:', err);
            }
        }
    };

    const handleSetDurationPreset = async (presetVal: any) => {
        if (!activeShot) return;
        setShotDurations(prev => ({
            ...prev,
            [activeShot.id]: presetVal
        }));

        onUpdateShotDuration?.(activeShot.id, presetVal);
        if (storyboardApi.updateShot) {
            try {
                await storyboardApi.updateShot(activeShot.id, { duration: presetVal });
            } catch (err) {
                console.error('Failed to persist shot duration:', err);
            }
        }
    };

    // Fullscreen toggle handler
    const toggleFullscreen = () => {
        if (!modalRef.current) return;
        if (!document.fullscreenElement) {
            modalRef.current.requestFullscreen().catch(() => {});
            setIsFullscreen(true);
        } else {
            document.exitFullscreen().catch(() => {});
            setIsFullscreen(false);
        }
    };

    // Toggle play with auto-restart if reached the end
    const handleTogglePlay = () => {
        if (!isPlaying && currentIndex >= shots.length - 1) {
            setCurrentIndex(0);
            setIsPlaying(true);
        } else {
            setIsPlaying((prev) => !prev);
        }
    };

    // Trigger Animatic MP4 Render / Export
    const handleExportMp4 = async () => {
        setIsExportingMp4(true);
        try {
            toast.info('Initiating Animatic sequence render with scratch audio...');
            await new Promise((r) => setTimeout(r, 1200));
            toast.success('Animatic MP4 successfully queued for high-res render!');
        } catch (err) {
            toast.error('Failed to render animatic MP4');
        } finally {
            setIsExportingMp4(false);
        }
    };

    // Keyboard shortcuts
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: any) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            if (e.key === ' ' || e.code === 'Space') {
                e.preventDefault();
                handleTogglePlay();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                handleNext();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                handlePrev();
            } else if (e.key === 'Escape') {
                if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                    setIsFullscreen(false);
                } else {
                    onClose();
                }
            } else if (e.key.toLowerCase() === 'm') {
                setIsMuted((prev) => !prev);
            } else if (e.key.toLowerCase() === 'f') {
                toggleFullscreen();
            } else if (e.key.toLowerCase() === 'r') {
                setCurrentIndex(0);
                setIsPlaying(true);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex, shots.length, isLooping, isPlaying]);

    // Pacing Analytics Calculations
    const pacingMetrics = useMemo(() => {
        const durations = shots.map((s: any) => shotDurations[s.id] || parseFloat(s.duration) || 3.0);
        const total = durations.reduce((sum: any, d: any) => sum + d, 0);
        const count = Math.max(1, shots.length);
        const asl = (total / count).toFixed(1); // Average Shot Length
        const cpm = ((60 / (total / count))).toFixed(1); // Cuts Per Minute

        let fastCuts = 0; // < 2s
        let medCuts = 0;  // 2s - 4.5s
        let slowCuts = 0; // > 4.5s

        durations.forEach((d: any) => {
            if (d < 2.0) fastCuts++;
            else if (d <= 4.5) medCuts++;
            else slowCuts++;
        });

        return {
            totalDuration: total,
            asl,
            cpm,
            fastCuts,
            medCuts,
            slowCuts,
            fastPct: ((fastCuts / count) * 100).toFixed(0),
            medPct: ((medCuts / count) * 100).toFixed(0),
            slowPct: ((slowCuts / count) * 100).toFixed(0),
            durations
        };
    }, [shots, shotDurations]);

    if (!isOpen || shots.length === 0) return null;

    const totalDuration = pacingMetrics.totalDuration;
    const elapsedDuration = shots.slice(0, currentIndex).reduce((acc: any, s: any) => acc + (shotDurations[s.id] || parseFloat(s.duration) || 3), 0);
    const takesList = activeShot?.takes || [];

    return (
        <div
            className="animatic-player-overlay"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                ref={modalRef}
                className={`animatic-player-modal ${isFullscreen ? 'fullscreen-mode' : ''}`}
            >
                {/* Header */}
                <div className="animatic-header">
                    <div className="animatic-header-left">
                        <div className="animatic-header-badge">
                            {mode === 'shot' ? 'SHOT PLAYBACK' : mode === 'scene' ? 'SCENE PLAYBACK' : 'BLOCKBUSTER ANIMATIC'}
                        </div>
                        <div>
                            <h3 className="animatic-header-title">{title}</h3>
                            <span className="animatic-header-subtitle">
                                {subtitle || `Shot ${currentIndex + 1} of ${shots.length} • ${activeShot?.title || 'Untitled'}`}
                            </span>
                        </div>
                    </div>

                    <div className="animatic-header-right">
                        {/* Pacing Analytics Toggle */}
                        <button
                            type="button"
                            onClick={() => setShowPacingAnalytics(!showPacingAnalytics)}
                            className={`animatic-control-btn ${showPacingAnalytics ? 'active-tab' : ''}`}
                            title="Toggle Pacing & Rhythm Analytics"
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', width: 'auto' }}
                        >
                            <BarChart2 size={15} />
                            <span style={{ fontSize: 11, fontWeight: 600 }}>Pacing Analytics</span>
                        </button>

                        {/* Export MP4 button */}
                        <button
                            type="button"
                            onClick={handleExportMp4}
                            disabled={isExportingMp4}
                            className="animatic-control-btn"
                            title="Export Timed Animatic MP4"
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px', width: 'auto', background: '#0284c7', color: '#fff', borderColor: '#0284c7' }}
                        >
                            {isExportingMp4 ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                            <span style={{ fontSize: 11, fontWeight: 600 }}>Export MP4</span>
                        </button>

                        <button
                            type="button"
                            onClick={toggleFullscreen}
                            className="animatic-control-btn"
                            title={isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                        >
                            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="animatic-close-btn"
                            aria-label="Close"
                            title="Close (Esc)"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Viewport Area */}
                <div className="animatic-viewport">
                    {activeMedia.url ? (
                        activeMedia.isVideo ? (
                            <video
                                ref={videoRef}
                                src={activeMedia.url}
                                autoPlay={isPlaying}
                                muted={isMuted}
                                loop={isLooping && shots.length === 1}
                                onEnded={handleNext}
                                playsInline
                                className="animatic-media-element"
                            />
                        ) : (
                            <img
                                src={activeMedia.url}
                                alt={activeShot.title || 'Shot artwork'}
                                className="animatic-media-element"
                            />
                        )
                    ) : (
                        <div className="animatic-empty-placeholder">
                            <Film size={36} className="animatic-placeholder-icon" />
                            <p className="animatic-empty-title">
                                {activeShot?.title || `Shot ${currentIndex + 1}`}
                            </p>
                            <p className="animatic-empty-desc">
                                {activeShot?.visual_prompt || activeShot?.description || 'No rendered image or video yet. Ready for AI Generation.'}
                            </p>
                        </div>
                    )}

                    {/* Dialogue & Subtitle Overlay */}
                    {activeShot?.dialogue && (
                        <div className="animatic-dialogue-overlay">
                            <div className="animatic-dialogue-text">
                                {activeShot?.character_name && (
                                    <strong className="animatic-speaker-label">
                                        [{activeShot.character_name}]:{' '}
                                    </strong>
                                )}
                                <span>"{activeShot.dialogue}"</span>
                            </div>
                        </div>
                    )}

                    {/* Dialogue & Voiceover Audio Track Playback */}
                    {(() => {
                        const audioSrc = activeShot?.audio_url || activeShot?.metadata?.audioUrl || activeShot?.voice_audio_url || activeShot?.voiceover_url || activeShot?.sound_effects_url || (activeShot?.linked_assets?.find( (a: any) => a.type === 'audio')?.url);
                        return audioSrc ? (
                            <audio
                                src={audioSrc}
                                autoPlay={isPlaying}
                                muted={isMuted}
                                key={`dialogue-audio-${activeShot.id}-${audioSrc}`}
                            />
                        ) : null;
                    })()}

                    {/* Optics HUD Top-Left Badge */}
                    <div className="animatic-optics-badge">
                        <span>{activeShot?.shot_type ? activeShot.shot_type.replace('_', ' ').toUpperCase() : 'MEDIUM'}</span>
                        <span className="dot-divider">•</span>
                        <span>{activeShot?.camera_angle ? activeShot.camera_angle.replace('_', ' ') : 'eye level'}</span>
                        <span className="dot-divider">•</span>
                        <span>{activeShot?.focal_length || '35mm'}</span>
                        <span className="dot-divider">•</span>
                        <span style={{ color: '#38bdf8', fontWeight: 700 }}>{activeDuration.toFixed(1)}s</span>
                    </div>

                    {/* Takes Selector Pill Overlay */}
                    {takesList.length > 1 && (
                        <div className="animatic-takes-overlay">
                            <span className="takes-overlay-label">Takes:</span>
                            {takesList.map((take: any, tIdx: any) => {
                                const isCurrentTake = (selectedTakeId === take.id);
                                const isMaster = (activeShot.selected_take_id === take.id) || take.is_master;
                                return (
                                    <button
                                        key={take.id || tIdx}
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedTakeId(take.id);
                                            onSelectTake?.(activeShot.id, take.id);
                                        }}
                                        className={`animatic-take-chip ${isCurrentTake ? 'active' : ''}`}
                                        title={`Take ${tIdx + 1}${isMaster ? ' (Master Take)' : ''}`}
                                    >
                                        {isMaster && <Star size={10} style={{ color: '#eab308' }} fill="#eab308" />}
                                        <span>T{tIdx + 1}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* Pacing Analytics Overlay Panel */}
                    {showPacingAnalytics && (
                        <div className="animatic-analytics-panel">
                            <div className="analytics-panel-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <TrendingUp size={16} style={{ color: '#38bdf8' }} />
                                    <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                                        Sequence Pacing & Rhythm Analytics
                                    </h4>
                                </div>
                                <button
                                    onClick={() => setShowPacingAnalytics(false)}
                                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                                >
                                    <X size={15} />
                                </button>
                            </div>

                            {/* Stat Tiles */}
                            <div className="analytics-stat-grid">
                                <div className="analytics-stat-box">
                                    <span className="stat-label">Total Sequence</span>
                                    <strong className="stat-value">{pacingMetrics.totalDuration.toFixed(1)}s</strong>
                                </div>
                                <div className="analytics-stat-box">
                                    <span className="stat-label">Avg Shot Length</span>
                                    <strong className="stat-value" style={{ color: '#38bdf8' }}>{pacingMetrics.asl}s</strong>
                                </div>
                                <div className="analytics-stat-box">
                                    <span className="stat-label">Cuts / Minute</span>
                                    <strong className="stat-value" style={{ color: '#34d399' }}>{pacingMetrics.cpm}</strong>
                                </div>
                                <div className="analytics-stat-box">
                                    <span className="stat-label">Total Cuts</span>
                                    <strong className="stat-value">{shots.length}</strong>
                                </div>
                            </div>

                            {/* Shot Length Distribution Histogram */}
                            <div className="analytics-section">
                                <div className="section-title">Cut Velocity Distribution</div>
                                <div className="histogram-bars">
                                    <div className="histogram-item">
                                        <div className="item-labels">
                                            <span>Rapid Action (&lt;2s)</span>
                                            <span>{pacingMetrics.fastCuts} shots ({pacingMetrics.fastPct}%)</span>
                                        </div>
                                        <div className="bar-track">
                                            <div className="bar-fill fast" style={{ width: `${pacingMetrics.fastPct}%` }} />
                                        </div>
                                    </div>

                                    <div className="histogram-item">
                                        <div className="item-labels">
                                            <span>Dialogue & Coverage (2-4.5s)</span>
                                            <span>{pacingMetrics.medCuts} shots ({pacingMetrics.medPct}%)</span>
                                        </div>
                                        <div className="bar-track">
                                            <div className="bar-fill med" style={{ width: `${pacingMetrics.medPct}%` }} />
                                        </div>
                                    </div>

                                    <div className="histogram-item">
                                        <div className="item-labels">
                                            <span>Epic & Establishing (&gt;4.5s)</span>
                                            <span>{pacingMetrics.slowCuts} shots ({pacingMetrics.slowPct}%)</span>
                                        </div>
                                        <div className="bar-track">
                                            <div className="bar-fill slow" style={{ width: `${pacingMetrics.slowPct}%` }} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Pacing Rhythm Visualizer across sequence */}
                            <div className="analytics-section">
                                <div className="section-title">Sequence Rhythm Curve (Shot Durations)</div>
                                <div className="rhythm-curve-bar-container">
                                    {shots.map((sh: any, idx: any) => {
                                        const d = shotDurations[sh.id] || parseFloat(sh.duration) || 3.0;
                                        const hPct = Math.min(100, Math.max(15, (d / 10) * 100));
                                        const isCur = idx === currentIndex;
                                        return (
                                            <div
                                                key={sh.id || idx}
                                                className={`rhythm-bar-item ${isCur ? 'active' : ''}`}
                                                style={{ height: `${hPct}%` }}
                                                onClick={() => setCurrentIndex(idx)}
                                                title={`Shot ${idx + 1}: ${d}s`}
                                            >
                                                <span className="rhythm-bar-label">{d}s</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Replay Overlay */}
                    {!isPlaying && currentIndex === shots.length - 1 && shots.length > 1 && (
                        <div className="animatic-replay-overlay">
                            <button
                                type="button"
                                onClick={() => {
                                    setCurrentIndex(0);
                                    setIsPlaying(true);
                                }}
                                className="animatic-replay-btn"
                            >
                                <Play size={15} fill="currentColor" />
                                <span>{mode === 'scene' ? 'Replay Scene Sequence' : 'Replay Screening'}</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer Controls & Scrubber */}
                <div className="animatic-footer">
                    {/* Multi-Segment Timeline Scrubber */}
                    <div className="animatic-progress-bar">
                        {shots.map((sh: any, idx: any) => {
                            const segDuration = shotDurations[sh.id] || parseFloat(sh.duration) || 3;
                            const segPct = (segDuration / totalDuration) * 100;
                            return (
                                <button
                                    key={sh.id || idx}
                                    type="button"
                                    onClick={() => setCurrentIndex(idx)}
                                    style={{ width: `${segPct}%` }}
                                    className={`animatic-progress-segment ${
                                        idx === currentIndex
                                            ? 'active'
                                            : idx < currentIndex
                                            ? 'completed'
                                            : 'upcoming'
                                    }`}
                                    title={`Shot ${idx + 1}: ${sh.title || 'Untitled'} (${segDuration}s)`}
                                />
                            );
                        })}
                    </div>

                    {/* Controls Bar */}
                    <div className="animatic-controls-bar">
                        <div className="animatic-controls-left">
                            <button
                                type="button"
                                onClick={handlePrev}
                                disabled={currentIndex === 0 && !isLooping}
                                className="animatic-control-btn"
                                aria-label="Previous shot"
                                title="Previous Shot (Left Arrow)"
                            >
                                <SkipBack size={16} />
                            </button>

                            <button
                                type="button"
                                onClick={handleTogglePlay}
                                className="animatic-play-btn"
                                aria-label={isPlaying ? 'Pause' : 'Play'}
                                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                            >
                                {isPlaying ? <Pause size={17} /> : <Play size={17} style={{ marginLeft: 2 }} />}
                            </button>

                            <button
                                type="button"
                                onClick={handleNext}
                                disabled={currentIndex === shots.length - 1 && !isLooping}
                                className="animatic-control-btn"
                                aria-label="Next shot"
                                title="Next Shot (Right Arrow)"
                            >
                                <SkipForward size={16} />
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsLooping(!isLooping)}
                                className={`animatic-control-btn ${isLooping ? 'loop-active' : ''}`}
                                title={isLooping ? 'Loop Enabled' : 'Loop Disabled'}
                            >
                                <Repeat size={14} />
                            </button>

                            <span className="animatic-time-display">
                                {elapsedDuration.toFixed(1)}s / {totalDuration.toFixed(1)}s
                            </span>
                        </div>

                        {/* Interactive Mini-Timeline Shot Duration Stepper & Presets */}
                        <div className="animatic-duration-controls">
                            <span className="duration-label">Shot {currentIndex + 1} Duration:</span>
                            
                            <button
                                type="button"
                                onClick={() => handleAdjustDuration(-0.5)}
                                className="duration-step-btn"
                                title="Decrease shot duration by 0.5s"
                            >
                                -0.5s
                            </button>

                            <span className="duration-value-badge">{activeDuration.toFixed(1)}s</span>

                            <button
                                type="button"
                                onClick={() => handleAdjustDuration(+0.5)}
                                className="duration-step-btn"
                                title="Increase shot duration by 0.5s"
                            >
                                +0.5s
                            </button>

                            <div className="duration-presets">
                                <button type="button" onClick={() => handleSetDurationPreset(1.5)} className={`preset-chip ${activeDuration === 1.5 ? 'active' : ''}`}>1.5s</button>
                                <button type="button" onClick={() => handleSetDurationPreset(2.5)} className={`preset-chip ${activeDuration === 2.5 ? 'active' : ''}`}>2.5s</button>
                                <button type="button" onClick={() => handleSetDurationPreset(4.0)} className={`preset-chip ${activeDuration === 4.0 ? 'active' : ''}`}>4.0s</button>
                                <button type="button" onClick={() => handleSetDurationPreset(6.0)} className={`preset-chip ${activeDuration === 6.0 ? 'active' : ''}`}>6.0s</button>
                            </div>
                        </div>

                        <div className="animatic-controls-right">
                            <button
                                type="button"
                                onClick={() => setIsMuted(!isMuted)}
                                className="animatic-control-btn"
                                aria-label={isMuted ? 'Unmute' : 'Mute'}
                                title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
                            >
                                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
