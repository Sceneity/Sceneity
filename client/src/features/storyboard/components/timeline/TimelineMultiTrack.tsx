import React, { useRef, useState } from 'react';
import {
    Film,
    Sparkles,
    Type,
    Layers,
    Volume2,
    Music,
    Mic,
    VolumeX,
    Eye,
    EyeOff,
    Lock,
    Unlock,
    Scissors,
    MousePointer,
    MoveHorizontal,
    Zap,
    Gauge,
    Sliders,
    Trash2,
    Wand2
} from 'lucide-react';

export const TRACK_DEFINITIONS = [
    { id: 'V1', name: 'Main Film', type: 'video', color: '#0284c7', height: 68, primary: true },
    { id: 'A1', name: 'Dialogue', type: 'audio', color: '#10b981', height: 38 },
    { id: 'A2', name: 'Score & SFX', type: 'audio', color: '#8b5cf6', height: 36 },
    { id: 'C1', name: 'Captions', type: 'caption', color: '#eab308', height: 28 }
];

export default function TimelineMultiTrack({
    tracksData = {},
    timelinePosition = 0,
    totalDuration = 60,
    pixelsPerSecond = 50,
    selectedClipId,
    onSelectClip,
    onSeek,
    onSplitClip,
    onDeleteClip,
    activeTool = 'select',
    onChangeTool,
    onExecuteAiCommand
}: any) {
    const rulerRef = useRef<any>(null);
    const [zoom, setZoom] = useState(pixelsPerSecond);
    const [trackStates, setTrackStates] = useState<Record<string, any>>({});

    const timelineWidth = Math.max(1000, totalDuration * zoom + 120);

    const toggleMute = (trackId: any) => {
        setTrackStates((prev) => ({
            ...prev,
            [trackId]: { ...prev[trackId], muted: !prev[trackId]?.muted }
        }));
    };

    const toggleLock = (trackId: any) => {
        setTrackStates((prev) => ({
            ...prev,
            [trackId]: { ...prev[trackId], locked: !prev[trackId]?.locked }
        }));
    };

    const toggleHide = (trackId: any) => {
        setTrackStates((prev) => ({
            ...prev,
            [trackId]: { ...prev[trackId], hidden: !prev[trackId]?.hidden }
        }));
    };

    const handleRulerClick = (e: any) => {
        if (!rulerRef.current) return;
        const rect = rulerRef.current.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const newSec = Math.max(0, Math.min(totalDuration, clickX / zoom));
        onSeek?.(newSec);
    };

    return (
        <section className="timeline-multitrack-container">
            {/* ─── 1. Timeline Editing Toolbar ─── */}
            <div className="timeline-editing-toolbar">
                <div className="editing-tools-group">
                    {[
                        { id: 'select', label: 'Select (V)', icon: MousePointer },
                        { id: 'split', label: 'Split (S)', icon: Scissors },
                        { id: 'trim', label: 'Trim (T)', icon: MoveHorizontal }
                    ].map((tool) => {
                        const Icon = tool.icon;
                        return (
                            <button
                                key={tool.id}
                                type="button"
                                onClick={() => onChangeTool?.(tool.id)}
                                className={`editing-tool-btn ${activeTool === tool.id ? 'active' : ''}`}
                                title={tool.label}
                            >
                                <Icon size={12} />
                                <span>{tool.label.split(' ')[0]}</span>
                            </button>
                        );
                    })}

                    <div className="toolbar-inline-divider" />

                    <button
                        type="button"
                        onClick={onSplitClip}
                        className="tool-action-btn"
                        title="Split Selected Clip at Playhead (S)"
                        disabled={!selectedClipId}
                    >
                        <Scissors size={12} />
                        <span>Split</span>
                    </button>

                    <button
                        type="button"
                        onClick={onDeleteClip}
                        className="tool-action-btn delete"
                        title="Delete Selected Clip (Del)"
                        disabled={!selectedClipId}
                    >
                        <Trash2 size={12} />
                        <span>Delete</span>
                    </button>
                </div>

                {/* Integrated Quick AI Command Bar */}
                {onExecuteAiCommand && (
                    <div className="timeline-quick-ai-box">
                        <Wand2 size={12} className="quick-ai-icon" />
                        <input
                            type="text"
                            placeholder="AI Edit (e.g. shorten pauses, speed up cuts)..."
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                    onExecuteAiCommand(e.currentTarget.value.trim());
                                    e.currentTarget.value = '';
                                }
                            }}
                            className="timeline-quick-ai-input"
                        />
                    </div>
                )}

                {/* Right controls: Zoom */}
                <div className="editing-actions-right">
                    <div className="timeline-zoom-wrap">
                        <span className="zoom-label">Zoom</span>
                        <input
                            type="range"
                            min="25"
                            max="100"
                            value={zoom}
                            onChange={(e) => setZoom(parseInt(e.target.value, 10))}
                            className="zoom-slider"
                            title="Timeline Zoom Level"
                        />
                    </div>
                </div>
            </div>

            {/* ─── 2. Multi-Track Layout: Fixed Left Headers + Scrollable Stage ─── */}
            <div className="timeline-tracks-stage-wrapper">
                {/* Left Fixed Track Headers */}
                <div className="timeline-track-headers-column">
                    {/* Empty header corner corresponding to ruler */}
                    <div className="track-header-corner">
                        <span className="corner-label">TRACKS</span>
                    </div>

                    {TRACK_DEFINITIONS.map((def) => {
                        const state = trackStates[def.id] || {};
                        return (
                            <div
                                key={def.id}
                                style={{ height: `${def.height}px` }}
                                className={`track-header-row ${def.primary ? 'primary-track' : ''}`}
                            >
                                <div className="track-id-badge" style={{ borderColor: def.color, color: def.color }}>
                                    {def.id}
                                </div>
                                <span className="track-name-label">{def.name}</span>

                                <div className="track-header-actions">
                                    <button
                                        type="button"
                                        onClick={() => toggleHide(def.id)}
                                        className={`track-mini-btn ${state.hidden ? 'active-off' : ''}`}
                                        title={state.hidden ? 'Show Track' : 'Hide Track'}
                                    >
                                        {state.hidden ? <EyeOff size={10} /> : <Eye size={10} />}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleMute(def.id)}
                                        className={`track-mini-btn ${state.muted ? 'active-mute' : ''}`}
                                        title={state.muted ? 'Unmute Track' : 'Mute Track'}
                                    >
                                        <VolumeX size={10} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleLock(def.id)}
                                        className={`track-mini-btn ${state.locked ? 'active-lock' : ''}`}
                                        title={state.locked ? 'Unlock Track' : 'Lock Track'}
                                    >
                                        {state.locked ? <Lock size={10} /> : <Unlock size={10} />}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Right Scrollable Canvas with Ruler, Playhead & Clips */}
                <div className="timeline-stage-scroll-canvas custom-scrollbar">
                    <div style={{ width: `${timelineWidth}px` }} className="tracks-inner-container">
                        {/* Time Ruler */}
                        <div
                            ref={rulerRef}
                            onClick={handleRulerClick}
                            className="timeline-ruler-track"
                        >
                            {Array.from({ length: Math.ceil(totalDuration) + 1 }).map((_, sec) => {
                                const isMajor = sec % 5 === 0;
                                const isMinor = sec % 1 === 0;
                                return (
                                    <div
                                        key={sec}
                                        style={{ left: `${sec * zoom}px` }}
                                        className={`ruler-mark ${isMajor ? 'major' : 'minor'}`}
                                    >
                                        {isMajor && (
                                            <span className="ruler-sec-label">
                                                {String(Math.floor(sec / 60)).padStart(2, '0')}:{String(sec % 60).padStart(2, '0')}
                                            </span>
                                        )}
                                        <div className="ruler-notch" />
                                    </div>
                                );
                            })}
                        </div>

                        {/* Scrub Playhead Line */}
                        <div
                            className="multitrack-playhead-line"
                            style={{ left: `${timelinePosition * zoom}px` }}
                        >
                            <div className="playhead-head-pip" />
                        </div>

                        {/* Track Clip Lanes */}
                        {TRACK_DEFINITIONS.map((def) => {
                            const clips = tracksData[def.id] || [];
                            return (
                                <div
                                    key={def.id}
                                    style={{ height: `${def.height}px` }}
                                    className={`track-lane ${def.id}`}
                                >
                                    {clips.map((clip: any) => {
                                        const leftPx = (clip.start || 0) * zoom;
                                        const widthPx = Math.max(24, (clip.duration || 4) * zoom);
                                        const isSelected = selectedClipId === clip.id;

                                        return (
                                            <div
                                                key={clip.id}
                                                style={{
                                                    left: `${leftPx}px`,
                                                    width: `${widthPx}px`,
                                                    borderLeftColor: def.color
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onSelectClip?.(clip);
                                                    onSeek?.(clip.start || 0);
                                                }}
                                                className={`track-clip-block ${def.type} ${isSelected ? 'selected' : ''}`}
                                            >
                                                {/* Clip Content depending on Track Type */}
                                                {def.type === 'video' && (
                                                    <div className="clip-video-content">
                                                        {clip.image_url || clip.mediaUrl ? (
                                                            <img
                                                                src={clip.image_url || clip.mediaUrl}
                                                                alt=""
                                                                className="clip-thumb-filmstrip"
                                                            />
                                                        ) : null}
                                                        <span className="clip-label-text">
                                                            {clip.name || clip.title || 'Clip'}
                                                        </span>
                                                        <span className="clip-dur-pill">{clip.duration}s</span>
                                                    </div>
                                                )}

                                                {def.type === 'audio' && (
                                                    <div className="clip-audio-content">
                                                        <span className="clip-label-text audio">
                                                            {clip.dialogueText ? `💬 "${clip.dialogueText}"` : clip.name}
                                                        </span>
                                                        {/* Mini Audio Waveform Simulation */}
                                                        <div className="audio-wave-bars">
                                                            <span style={{ height: '55%' }} />
                                                            <span style={{ height: '80%' }} />
                                                            <span style={{ height: '40%' }} />
                                                            <span style={{ height: '90%' }} />
                                                            <span style={{ height: '60%' }} />
                                                            <span style={{ height: '75%' }} />
                                                        </div>
                                                        <span className="clip-dur-pill">{clip.duration}s</span>
                                                    </div>
                                                )}

                                                {def.type === 'caption' && (
                                                    <div className="clip-caption-content">
                                                        <span className="clip-label-text caption">
                                                            "{clip.text || clip.name || 'Subtitle'}"
                                                        </span>
                                                    </div>
                                                )}

                                                {/* Left and Right trim handles */}
                                                <div className="clip-handle handle-left" />
                                                <div className="clip-handle handle-right" />
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
