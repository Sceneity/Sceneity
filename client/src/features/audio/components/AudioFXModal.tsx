import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Settings2, X, Play, Pause, Download, RotateCcw, Sparkles, Volume2, Waves, Compass, Maximize2, Loader, Check } from 'lucide-react';
import { toast } from 'react-toastify';
import { resolveAudioUrl } from '../utils/mediaUtils';
import { formatTime } from '../utils/formatters';
import {
    EQ_BANDS,
    EQ_PRESETS,
    DEFAULT_FX_STATE,
    buildAudioFXGraph,
    renderAndExportMasteredAudio
} from '../utils/audioFXEngine';
import './AudioFXModal.css';

export default function AudioFXModal({ isOpen, onClose, audioTrack }: any) {
    const [fxState, setFxState] = useState(DEFAULT_FX_STATE);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);

    const audioRef = useRef<any>(null);
    const audioCtxRef = useRef<any>(null);
    const sourceNodeRef = useRef<any>(null);
    const graphNodesRef = useRef<any>(null);

    const audioUrl = resolveAudioUrl(audioTrack?.audio_url);

    // Initialize or tear down Web Audio Context & Node Graph
    useEffect(() => {
        if (!isOpen || !audioUrl) return;

        let isCleanedUp = false;

        const initWebAudio = async () => {
            try {
                const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                if (!audioCtxRef.current) {
                    audioCtxRef.current = new AudioCtx();
                }
                const audioCtx = audioCtxRef.current;
                if (audioCtx.state === 'suspended') {
                    await audioCtx.resume();
                }

                const audioEl = audioRef.current;
                if (!audioEl) return;

                if (!sourceNodeRef.current) {
                    sourceNodeRef.current = audioCtx.createMediaElementSource(audioEl);
                }

                // Disconnect previous graph if any
                if (graphNodesRef.current?.outputNode) {
                    try {
                        graphNodesRef.current.outputNode.disconnect();
                    } catch (e: any) {
                        // ignore
                    }
                }

                // Build FX Graph connected to live context destination
                const graph = buildAudioFXGraph(audioCtx, sourceNodeRef.current, fxState);
                graph.outputNode.connect(audioCtx.destination);
                graphNodesRef.current = graph;
            } catch (err: any) {
                console.warn('Live Web Audio FX initialization note:', err?.message || err);
            }
        };

        initWebAudio();

        return () => {
            isCleanedUp = true;
            if (audioRef.current) {
                audioRef.current.pause();
            }
            setIsPlaying(false);
        };
    }, [isOpen, audioUrl]);

    // Update live graph whenever fxState changes
    useEffect(() => {
        if (!audioCtxRef.current || !sourceNodeRef.current || !isOpen) return;
        const audioCtx = audioCtxRef.current;

        // Disconnect previous output
        if (graphNodesRef.current?.outputNode) {
            try {
                graphNodesRef.current.outputNode.disconnect();
            } catch (e: any) {
                // ignore
            }
        }

        try {
            const graph = buildAudioFXGraph(audioCtx, sourceNodeRef.current, fxState);
            graph.outputNode.connect(audioCtx.destination);
            graphNodesRef.current = graph;
        } catch (e: any) {
            console.warn('Live graph update error:', e);
        }
    }, [fxState, isOpen]);

    if (!isOpen || !audioTrack) return null;

    // Playback Handlers
    const togglePlay = async () => {
        const audio = audioRef.current;
        if (!audio) return;

        if (audioCtxRef.current?.state === 'suspended') {
            await audioCtxRef.current.resume();
        }

        if (audio.paused) {
            audio.play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
        } else {
            audio.pause();
            setIsPlaying(false);
        }
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
        }
    };

    const handleLoadedMetadata = () => {
        if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
        }
    };

    const handleSeek = (e: any) => {
        const time = parseFloat(e.target.value);
        setCurrentTime(time);
        if (audioRef.current) {
            audioRef.current.currentTime = time;
        }
    };

    // Equalizer & Preset Handlers
    const applyPreset = (presetKey: any) => {
        const preset = EQ_PRESETS[presetKey];
        if (!preset) return;
        setFxState(prev => ({
            ...prev,
            preset: presetKey,
            eqGains: [...preset.gains],
            bypass: false
        }));
    };

    const handleEqGainChange = (bandIndex: any, gainVal: any) => {
        const newGains = [...fxState.eqGains];
        newGains[bandIndex] = parseFloat(gainVal);
        setFxState(prev => ({
            ...prev,
            eqGains: newGains,
            preset: 'custom',
            bypass: false
        }));
    };

    const resetAll = () => {
        setFxState(DEFAULT_FX_STATE);
        toast.info('Audio mastering effects reset to default.');
    };

    const toggleBypass = () => {
        setFxState(prev => ({ ...prev, bypass: !prev.bypass }));
    };

    // Export Mastered Audio File
    const handleExport = async () => {
        if (!audioUrl || isExporting) return;
        setIsExporting(true);
        setExportProgress(5);

        try {
            const response = await fetch(audioUrl);
            if (!response.ok) throw new Error('Failed to load track audio stream for mastering.');

            setExportProgress(20);
            const arrayBuffer = await response.arrayBuffer();

            const decodeCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);

            setExportProgress(45);
            const masteredWavBlob = await renderAndExportMasteredAudio(
                audioBuffer,
                fxState,
                (progress) => setExportProgress(Math.max(45, progress))
            );

            const downloadUrl = window.URL.createObjectURL(masteredWavBlob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            const baseName = (audioTrack.title || 'mastered-track').replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '-');
            a.download = `${baseName}-Enhanced.wav`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

            toast.success('Enhanced audio exported successfully!');
        } catch (err: any) {
            console.error('Audio mastering export failed:', err);
            toast.error(err?.message || 'Failed to export mastered audio.');
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    };

    return createPortal(
        <div className="audio-modal-overlay" onClick={onClose}>
            <div className="audio-fx-modal-content" onClick={(e) => e.stopPropagation()}>
                {/* Hidden audio element */}
                <audio
                    ref={audioRef}
                    src={audioUrl}
                    crossOrigin="anonymous"
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={() => setIsPlaying(false)}
                />

                {/* ─── Header ─── */}
                <div className="audio-fx-header">
                    <div className="audio-fx-header-left">
                        <div className="audio-fx-header-icon">
                            <Settings2 size={18} />
                        </div>
                        <div className="audio-fx-header-titles">
                            <h3>Audio EQ & Sound FX Studio</h3>
                            <p title={audioTrack.title}>{audioTrack.title || 'Untitled Track'} • Real-time Mastering</p>
                        </div>
                    </div>
                    <button type="button" className="audio-fx-close-btn" onClick={onClose} title="Close Studio">
                        <X size={18} />
                    </button>
                </div>

                {/* ─── Presets ─── */}
                <div className="audio-fx-presets-section">
                    <div className="audio-fx-section-label">
                        <span>Acoustic Presets</span>
                        {fxState.bypass && <span style={{ color: '#ef4444', fontWeight: 700 }}>[ FX BYPASSED ]</span>}
                    </div>
                    <div className="audio-fx-presets-chips">
                        {Object.entries(EQ_PRESETS).map(([key, p]) => (
                            <button
                                key={key}
                                type="button"
                                className={`audio-fx-preset-btn ${fxState.preset === key && !fxState.bypass ? 'is-active' : ''}`}
                                onClick={() => applyPreset(key)}
                                title={p.description}
                            >
                                {fxState.preset === key && !fxState.bypass && <Check size={12} strokeWidth={3} />}
                                <span>{p.name}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* ─── 5-Band Equalizer Deck ─── */}
                <div className="audio-fx-eq-deck">
                    <div className="audio-fx-section-label">
                        <span>5-Band Parametric Equalizer (-12dB to +12dB)</span>
                    </div>

                    <div className="audio-fx-eq-sliders-grid">
                        {EQ_BANDS.map((band, idx) => {
                            const gain = fxState.eqGains[idx] || 0;
                            const isBoosted = gain > 0;
                            const isCut = gain < 0;

                            return (
                                <div key={band.id} className="audio-fx-eq-band-col">
                                    <span className={`audio-fx-gain-tag ${isBoosted ? 'is-boosted' : isCut ? 'is-cut' : ''}`}>
                                        {gain > 0 ? `+${gain}` : gain} dB
                                    </span>
                                    <div className="audio-fx-slider-container">
                                        <input
                                            type="range"
                                            min="-12"
                                            max="12"
                                            step="0.5"
                                            value={fxState.bypass ? 0 : gain}
                                            onChange={(e) => handleEqGainChange(idx, e.target.value)}
                                            disabled={fxState.bypass}
                                            className="audio-fx-v-slider"
                                            aria-label={`${band.name} equalizer gain`}
                                        />
                                    </div>
                                    <div className="audio-fx-band-label">
                                        <span className="audio-fx-band-freq">{band.label}</span>
                                        <span className="audio-fx-band-name">{band.name}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ─── Effects Deck (Reverb, Spatial, Widener) ─── */}
                <div className="audio-fx-effects-grid">
                    {/* Reverb Card */}
                    <div className={`audio-fx-card ${fxState.reverbEnabled && !fxState.bypass ? 'is-active' : ''}`}>
                        <div className="audio-fx-card-header">
                            <span className="audio-fx-card-title">
                                <Waves size={16} />
                                <span>Reverb</span>
                            </span>
                            <label className="audio-fx-toggle">
                                <input
                                    type="checkbox"
                                    checked={fxState.reverbEnabled}
                                    onChange={(e) => setFxState(prev => ({ ...prev, reverbEnabled: e.target.checked }))}
                                    disabled={fxState.bypass}
                                />
                                <span className="audio-fx-toggle-slider" />
                            </label>
                        </div>
                        <div className="audio-fx-card-body">
                            <div className="audio-fx-param-row">
                                <div className="audio-fx-param-header">
                                    <span>Wet Mix</span>
                                    <span>{Math.round(fxState.reverbWet * 100)}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    value={fxState.reverbWet}
                                    onChange={(e) => setFxState(prev => ({ ...prev, reverbWet: parseFloat(e.target.value) }))}
                                    disabled={!fxState.reverbEnabled || fxState.bypass}
                                    className="audio-fx-h-slider"
                                />
                            </div>
                            <div className="audio-fx-param-row">
                                <div className="audio-fx-param-header">
                                    <span>Decay Time</span>
                                    <span>{fxState.reverbDecay}s</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="4.5"
                                    step="0.25"
                                    value={fxState.reverbDecay}
                                    onChange={(e) => setFxState(prev => ({ ...prev, reverbDecay: parseFloat(e.target.value) }))}
                                    disabled={!fxState.reverbEnabled || fxState.bypass}
                                    className="audio-fx-h-slider"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Spatial 3D Panner Card */}
                    <div className={`audio-fx-card ${fxState.spatialEnabled && !fxState.bypass ? 'is-active' : ''}`}>
                        <div className="audio-fx-card-header">
                            <span className="audio-fx-card-title">
                                <Compass size={16} />
                                <span>Spatial 3D</span>
                            </span>
                            <label className="audio-fx-toggle">
                                <input
                                    type="checkbox"
                                    checked={fxState.spatialEnabled}
                                    onChange={(e) => setFxState(prev => ({ ...prev, spatialEnabled: e.target.checked }))}
                                    disabled={fxState.bypass}
                                />
                                <span className="audio-fx-toggle-slider" />
                            </label>
                        </div>
                        <div className="audio-fx-card-body">
                            <div className="audio-fx-param-row">
                                <div className="audio-fx-param-header">
                                    <span>Pan Position</span>
                                    <span>{fxState.spatialPan < 0 ? `L ${Math.abs(Math.round(fxState.spatialPan * 100))}%` : fxState.spatialPan > 0 ? `R ${Math.round(fxState.spatialPan * 100)}%` : 'Center'}</span>
                                </div>
                                <input
                                    type="range"
                                    min="-1"
                                    max="1"
                                    step="0.05"
                                    value={fxState.spatialPan}
                                    onChange={(e) => setFxState(prev => ({ ...prev, spatialPan: parseFloat(e.target.value) }))}
                                    disabled={!fxState.spatialEnabled || fxState.bypass}
                                    className="audio-fx-h-slider"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Stereo Widener Card */}
                    <div className={`audio-fx-card ${fxState.widenerEnabled && !fxState.bypass ? 'is-active' : ''}`}>
                        <div className="audio-fx-card-header">
                            <span className="audio-fx-card-title">
                                <Maximize2 size={16} />
                                <span>Stereo Width</span>
                            </span>
                            <label className="audio-fx-toggle">
                                <input
                                    type="checkbox"
                                    checked={fxState.widenerEnabled}
                                    onChange={(e) => setFxState(prev => ({ ...prev, widenerEnabled: e.target.checked }))}
                                    disabled={fxState.bypass}
                                />
                                <span className="audio-fx-toggle-slider" />
                            </label>
                        </div>
                        <div className="audio-fx-card-body">
                            <div className="audio-fx-param-row">
                                <div className="audio-fx-param-header">
                                    <span>Width Factor</span>
                                    <span>{Math.round(fxState.stereoWidth * 100)}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="2.0"
                                    step="0.1"
                                    value={fxState.stereoWidth}
                                    onChange={(e) => setFxState(prev => ({ ...prev, stereoWidth: parseFloat(e.target.value) }))}
                                    disabled={!fxState.widenerEnabled || fxState.bypass}
                                    className="audio-fx-h-slider"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* ─── Studio Player & Export Footer ─── */}
                <div className="audio-fx-footer">
                    <div className="audio-fx-player-bar">
                        <button
                            type="button"
                            className="audio-fx-play-btn"
                            onClick={togglePlay}
                            title={isPlaying ? 'Pause' : 'Play Preview'}
                        >
                            {isPlaying ? <Pause size={17} /> : <Play size={17} style={{ marginLeft: '2px' }} />}
                        </button>
                        <div className="audio-fx-progress-wrap">
                            <span className="audio-fx-time">{formatTime(currentTime)}</span>
                            <input
                                type="range"
                                min="0"
                                max={duration || 0}
                                step="0.01"
                                value={currentTime}
                                onChange={handleSeek}
                                className="audio-fx-h-slider"
                            />
                            <span className="audio-fx-time">{formatTime(duration)}</span>
                        </div>
                    </div>

                    <div className="audio-fx-actions-row">
                        <div className="audio-fx-actions-left">
                            <button
                                type="button"
                                className={`audio-fx-bypass-btn ${fxState.bypass ? 'is-bypassed' : ''}`}
                                onClick={toggleBypass}
                                title="Compare raw original sound vs enhanced custom sound"
                            >
                                <span>{fxState.bypass ? 'FX Bypassed (Raw)' : 'FX Active (Custom)'}</span>
                            </button>

                            <button
                                type="button"
                                className="audio-fx-reset-btn"
                                onClick={resetAll}
                                title="Reset all EQ and effects to default"
                            >
                                <RotateCcw size={13} />
                                <span>Reset</span>
                            </button>
                        </div>

                        <button
                            type="button"
                            className="audio-fx-export-btn"
                            onClick={handleExport}
                            disabled={isExporting}
                            title="Export and download customized mastered track as high-quality WAV"
                        >
                            {isExporting ? (
                                <>
                                    <Loader className="spin" size={15} />
                                    <span>Rendering Master ({exportProgress}%)...</span>
                                </>
                            ) : (
                                <>
                                    <Download size={15} />
                                    <span>Export Enhanced Song</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
