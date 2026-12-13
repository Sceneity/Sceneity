import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Sparkles,
    Trash2,
    Copy,
    Clock,
    Camera,
    ShieldAlert,
    Play,
    ChevronUp,
    ChevronDown,
    Star,
    Smile,
    Volume2,
    Sun,
    Edit3,
    Workflow,
    Plus,
    GripVertical
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import { SHOT_STATUSES } from '../../constants/storyboardConstants';
import ShotThumbnail from './ShotThumbnail';
import './ShotCard.css';

export default function ShotCard({
    shot,
    sceneId,
    scene,
    shotIndex = 0,
    totalShots = 1,
    onPlayShot,
    onMoveShot,
    onDuplicate,
    onDelete,
    onQuickGenerate,
    onUpdateShot,
    onOpenDrawCanvas,
    isGenerating,
    continuityIssues = []
}: any) {
    const navigate = useNavigate();
    const { selectedShotId, setSelectedShotId, setInspectorOpen, setInspectorTab } = useStoryboardUIStore();
    const isSelected = selectedShotId === shot.id;

    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);

    const shotIssues = (continuityIssues || []).filter((i: any) => i.shot_id === shot.id);
    const hasContinuityIssues = shotIssues.length > 0;

    const handleOpenInFlow = (e: any) => {
        e.stopPropagation();
        try {
            const flowPayload = {
                storyboardId: shot.storyboard_id,
                sceneId: shot.scene_id,
                shotId: shot.id,
                shotNumber: shot.shot_number,
                title: shot.title || `Shot ${shot.shot_number}`,
                visualPrompt: shot.master_prompt || shot.visual_prompt || shot.action,
                shotType: shot.shot_type || 'medium',
                lens: shot.lens || '50mm',
                cameraAngle: shot.camera_angle || 'eye_level',
                cameraMovement: shot.camera_movement || shot.movement || 'static',
                lighting: shot.lighting_style || 'natural',
                character: shot.character,
                duration: shot.duration || 5
            };
            sessionStorage.setItem('flow_storyboard_shot_payload', JSON.stringify(flowPayload));
            toast.info(`Opening Shot in Flow Studio...`);
            navigate('/flow', { state: { importedShot: flowPayload } });
        } catch (err) {
            console.error('Failed to open in Flow:', err);
        }
    };

    // Status resolution
    const currentStatus = SHOT_STATUSES.find((s) => s.id === (shot.status || 'draft')) || SHOT_STATUSES[0]!;

    // Format shot type abbreviation (CU, ECU, MCU, MS, WS, etc.)
    const getShotTypeAbbr = (type: any) => {
        if (!type) return 'MS';
        const t = String(type).toLowerCase();
        if (t.includes('extreme_close') || t === 'ecu') return 'ECU';
        if (t.includes('medium_close') || t === 'mcu') return 'MCU';
        if (t.includes('close') || t === 'cu') return 'CU';
        if (t.includes('medium_wide') || t === 'mws') return 'MWS';
        if (t.includes('medium') || t === 'ms') return 'MS';
        if (t.includes('extreme_wide') || t === 'ews') return 'EWS';
        if (t.includes('wide') || t === 'ws') return 'WS';
        if (t.includes('full') || t === 'fs') return 'FS';
        if (t.includes('over_the_shoulder') || t === 'ots') return 'OTS';
        if (t.includes('pov')) return 'POV';
        return type.replace('_', ' ').toUpperCase();
    };

    const formatMovement = (mov: any) => {
        if (!mov || mov === 'static') return 'STATIC';
        return mov.replace('_', ' ').toUpperCase();
    };

    const shotNumFormatted = String(shot.shot_number || (shotIndex + 1)).padStart(2, '0');
    const lensFormatted = shot.lens || shot.focal_length || '50mm';
    const movementFormatted = formatMovement(shot.camera_movement);
    const shotTypeFormatted = getShotTypeAbbr(shot.shot_type);
    const durationFormatted = parseFloat(shot.duration || 3).toFixed(1).padStart(4, '0');

    // Cycle or select status
    const handleStatusSelect = (e: any, statusId: any) => {
        e.stopPropagation();
        setIsStatusMenuOpen(false);
        onUpdateShot?.(shot.id, { status: statusId });
    };

    return (
        <div
            className={`storyboard-shot-card ${isSelected ? 'selected' : ''}`}
            onClick={() => setSelectedShotId(shot.id)}
        >
            {/* ─── CARD TOP HEADER: Shot Handle, Number, Quick Generator, Status, Favorite ─── */}
            <div className="shot-card-header">
                <div className="shot-card-title-group">
                    {/* Proper Shot Handle: Drag grip + Up/Down arrows */}
                    <div className="shot-handle-cluster" title="Shot Handle: Drag or Reorder">
                        <span className="shot-drag-handle" aria-label="Shot Drag Handle">
                            <GripVertical size={12} />
                        </span>
                        <span className="shot-number-badge">
                            SHOT {shotNumFormatted}
                        </span>
                        {totalShots > 1 && (
                            <div className="shot-reorder-controls">
                                <button
                                    type="button"
                                    disabled={shotIndex === 0}
                                    className="shot-reorder-btn"
                                    title="Move Shot Up"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onMoveShot?.('up');
                                    }}
                                >
                                    <ChevronUp size={10} />
                                </button>
                                <button
                                    type="button"
                                    disabled={shotIndex === totalShots - 1}
                                    className="shot-reorder-btn"
                                    title="Move Shot Down"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onMoveShot?.('down');
                                    }}
                                >
                                    <ChevronDown size={10} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* AI Generated Indicator */}
                    {(shot.image_url || shot.media_url || (shot.takes && shot.takes.length > 0)) && (
                        <span className="shot-ai-indicator" title="AI Generated Frame">
                            <Sparkles size={10} />
                        </span>
                    )}

                    {/* Continuity Issues */}
                    {hasContinuityIssues && (
                        <button
                            type="button"
                            className="shot-card-continuity-badge"
                            title={`${shotIssues.length} Continuity Issue${shotIssues.length === 1 ? '' : 's'}: ${shotIssues.map((i: any) => i.message).join(' • ')}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setSelectedShotId(shot.id);
                                setInspectorTab('continuity');
                                setInspectorOpen(true);
                            }}
                        >
                            <ShieldAlert size={10} />
                            <span>{shotIssues.length}</span>
                        </button>
                    )}
                </div>

                <div className="shot-card-header-actions">
                    {/* Dedicated Header Quick Generator Button */}
                    <button
                        type="button"
                        className={`shot-header-gen-btn ${isGenerating ? 'generating' : ''}`}
                        title={isGenerating ? "Generating visual..." : "Generate Frame with AI"}
                        disabled={isGenerating}
                        onClick={(e) => {
                            e.stopPropagation();
                            onQuickGenerate?.(shot.id);
                        }}
                    >
                        <Sparkles size={10} className={isGenerating ? "animate-spin" : ""} />
                        <span>{isGenerating ? "Gen..." : "Gen"}</span>
                    </button>

                    {/* Status Pill with Quick Dropdown */}
                    <div className="shot-status-wrap">
                        <button
                            type="button"
                            className="shot-status-badge"
                            style={{
                                color: currentStatus.color,
                                backgroundColor: currentStatus.bg
                            }}
                            title={`Status: ${currentStatus.label} (Click to change)`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsStatusMenuOpen((prev) => !prev);
                            }}
                        >
                            <span className="shot-status-symbol">{currentStatus.symbol}</span>
                            <span className="shot-status-text">{currentStatus.label}</span>
                        </button>

                        {isStatusMenuOpen && (
                            <div className="shot-status-dropdown" onClick={(e) => e.stopPropagation()}>
                                {SHOT_STATUSES.map((st) => (
                                    <button
                                        key={st.id}
                                        type="button"
                                        className={`shot-status-opt ${st.id === currentStatus.id ? 'active' : ''}`}
                                        style={{ color: st.color }}
                                        onClick={(e) => handleStatusSelect(e, st.id)}
                                    >
                                        <span style={{ width: 14 }}>{st.symbol}</span>
                                        <span>{st.label}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Favorite Star */}
                    <button
                        type="button"
                        className={`shot-fav-btn ${shot.is_favorite ? 'favorited' : ''}`}
                        title={shot.is_favorite ? 'Favorited' : 'Mark as Favorite'}
                        onClick={(e) => {
                            e.stopPropagation();
                            onUpdateShot?.(shot.id, { is_favorite: !shot.is_favorite });
                        }}
                    >
                        <Star
                            size={11}
                            fill={shot.is_favorite ? '#f59e0b' : 'none'}
                            color={shot.is_favorite ? '#f59e0b' : '#94a3b8'}
                        />
                    </button>

                    {/* Auxiliary Actions on Hover */}
                    <div className="shot-card-hover-actions">
                        <button
                            type="button"
                            className="shot-card-action-btn"
                            title="Duplicate Shot"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDuplicate(shot.id);
                            }}
                        >
                            <Copy size={11} />
                        </button>

                        <button
                            type="button"
                            className="shot-card-action-btn delete"
                            title="Delete Shot"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(shot.id, sceneId);
                            }}
                        >
                            <Trash2 size={11} />
                        </button>
                    </div>
                </div>
            </div>

            {/* ─── CARD CENTER: 16:9 Storyboard Image / Generated Frame ─── */}
            <div className="storyboard-shot-preview">
                <ShotThumbnail shot={shot} isGenerating={isGenerating} onQuickGenerate={onQuickGenerate} />

                {/* Center Hover Play Button */}
                <button
                    type="button"
                    className="shot-thumbnail-play-overlay"
                    title="Play Shot Preview"
                    onClick={(e) => {
                        e.stopPropagation();
                        onPlayShot?.();
                    }}
                >
                    <Play size={15} fill="currentColor" />
                </button>

                {/* Quick Hover Action Bar: [Generate] [Edit] [Duplicate] [Add Take] [Open Flow] */}
                <div className="shot-hover-action-bar">
                    <button
                        type="button"
                        className="hover-action-btn"
                        title="Generate Image with AI"
                        onClick={(e) => {
                            e.stopPropagation();
                            onQuickGenerate?.(shot.id);
                        }}
                    >
                        <Sparkles size={11} />
                        <span>Generate</span>
                    </button>
                    <button
                        type="button"
                        className="hover-action-btn"
                        title="Draw Sketch & Annotate Safe Frames"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenDrawCanvas?.(shot, scene);
                        }}
                    >
                        <Edit3 size={11} style={{ color: '#0ea5e9' }} />
                        <span>Draw</span>
                    </button>
                    <button
                        type="button"
                        className="hover-action-btn"
                        title="Edit in Shot Director"
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedShotId(shot.id);
                            setInspectorOpen(true);
                        }}
                    >
                        <Edit3 size={11} />
                        <span>Edit</span>
                    </button>
                    <button
                        type="button"
                        className="hover-action-btn"
                        title="Duplicate Shot"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDuplicate?.(shot.id);
                        }}
                    >
                        <Copy size={11} />
                        <span>Duplicate</span>
                    </button>
                    <button
                        type="button"
                        className="hover-action-btn"
                        title="Add Take"
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedShotId(shot.id);
                            setInspectorOpen(true);
                        }}
                    >
                        <Plus size={11} />
                        <span>Take</span>
                    </button>
                    <button
                        type="button"
                        className="hover-action-btn flow"
                        title="Open in Flow Studio"
                        onClick={handleOpenInFlow}
                    >
                        <Workflow size={11} />
                        <span>Flow</span>
                    </button>
                </div>

                {/* Takes pill if multiple takes exist */}
                {shot.takes && shot.takes.length > 1 && (
                    <span
                        className="shot-take-badge-overlay"
                        title={`Take ${(shot.takes.findIndex((t: any) => t.id === shot.selected_take_id) + 1) || 1} of ${shot.takes.length}`}
                    >
                        T{(shot.takes.findIndex((t: any) => t.id === shot.selected_take_id) + 1) || 1}/{shot.takes.length}
                    </span>
                )}
            </div>

            {/* ─── CARD BOTTOM: Structured Specs, Action, Dialogue, Tags ─── */}
            <div className="storyboard-shot-details">
                {/* 1. Camera Specs Bar: CU • 50mm • DOLLY IN & Duration */}
                <div className="shot-specs-bar">
                    <span className="shot-specs-text">
                        {shotTypeFormatted} • {lensFormatted} • {movementFormatted}
                    </span>
                    <span className="shot-duration-text">
                        <Clock size={10} style={{ opacity: 0.7 }} />
                        <span>{durationFormatted}s</span>
                    </span>
                </div>

                {/* 2. Action / Description */}
                <p className="shot-action-text" title={shot.action || shot.visual_prompt || shot.title}>
                    {shot.action || shot.visual_prompt || shot.title || (
                        <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Scene action setup...</span>
                    )}
                </p>

                {/* 3. Dialogue (if present) */}
                {shot.dialogue && (
                    <p className="shot-dialogue-text" title={shot.dialogue}>
                        💬 <em>"{shot.dialogue}"</em>
                    </p>
                )}

                {/* 4. Film Tags Strip: 🎭 Emotion, 🎥 Angle, 💡 Lighting */}
                <div className="shot-tags-strip">
                    <span className="shot-tag-item" title={`Emotion: ${shot.emotion || 'Natural'}`}>
                        <span>🎭</span>
                        <span>{shot.emotion ? shot.emotion.replace('_', ' ') : 'Natural'}</span>
                    </span>

                    <span className="shot-tag-item" title={`Camera Angle: ${shot.camera_angle || 'Eye level'}`}>
                        <span>🎥</span>
                        <span>{shot.camera_angle ? shot.camera_angle.replace('_', ' ') : 'Eye level'}</span>
                    </span>

                    <span className="shot-tag-item" title={`Lighting Style: ${shot.lighting_style || shot.lighting || 'Natural'}`}>
                        <span>💡</span>
                        <span>{shot.lighting_style ? shot.lighting_style.replace('_', ' ') : (shot.lighting ? shot.lighting.replace('_', ' ') : 'Natural')}</span>
                    </span>
                </div>
            </div>
        </div>
    );
}
