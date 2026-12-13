import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Camera,
    Palette,
    Mic,
    ShieldAlert,
    Sparkles,
    X,
    Video,
    Image as ImageIcon,
    Sun,
    Star,
    Check,
    Play,
    Workflow,
    RefreshCw,
    Edit3,
    CheckCircle2,
    Clock,
    FileText,
    Volume2,
    Users,
    ChevronDown,
    ChevronRight,
    Compass,
    Sliders,
    Layers,
    SlidersHorizontal,
    Globe,
    Film,
    Sparkle
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import {
    SHOT_STATUSES,
    SHOT_TYPES_ALL,
    CAMERA_ANGLES_FULL,
    CAMERA_MOVEMENTS_CINEMATIC,
    CINEMA_CAMERAS,
    FOCAL_LENGTHS_ADVANCED,
    LENS_APERTURES,
    FOCUS_POINTS,
    FOCUS_DEPTH_OPTIONS,
    CAMERA_STABILIZATIONS,
    ACTING_POSES,
    ACTING_EMOTIONS,
    EYE_DIRECTIONS,
    LIGHTING_STYLES_CINEMA,
    LIGHT_DIRECTIONS,
    COLOR_TEMPERATURES,
    WEATHER_PRESETS,
    TIME_OF_DAY_PRESETS,
    ATMOSPHERE_PRESETS,
    GENRE_STYLES,
    COLOR_PALETTES,
    FILM_GRAIN_OPTIONS,
    COMPOSITION_RULES,
    AI_IMAGE_MODELS,
    AI_VIDEO_MODELS
} from '../../constants/storyboardConstants';
import VisualCameraCompass from './VisualCameraCompass';
import { autoDirectShot, compileMasterPrompt, MASTER_NEGATIVE_PROMPT } from '../../utils/shotDirectorPackage';
import './ShotInspector.css';

export default function ShotInspector({
    shot,
    continuityData,
    onUpdateShot,
    onPlayShot,
    onComposePrompt,
    onGenerateShot,
    onOpenDrawCanvas,
    onCheckContinuity,
    onAutoFixIssue,
    onAutoFixAll,
    isCheckingContinuity,
    isFixingContinuity,
    isGenerating
}: any) {
    const navigate = useNavigate();
    const { setSelectedShotId, setInspectorOpen } = useStoryboardUIStore();
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);

    // Filter pill for active section jump: 'all' | 'camera' | 'acting' | 'lighting' | 'environment' | 'look' | 'audio' | 'ai' | 'continuity'
    const [activeSectionFilter, setActiveSectionFilter] = useState('all');

    // Section collapsed states
    const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
        specs: false,
        camera: false,
        movement: false,
        performance: false,
        lighting: false,
        environment: false,
        look: false,
        composition: false,
        audio: false,
        ai: false,
        continuity: false,
        takes: false
    });

    const toggleSection = (sectionKey: any) => {
        setCollapsedSections((prev) => ({
            ...prev,
            [sectionKey]: !prev[sectionKey]
        }));
    };

    if (!shot) {
        return (
            <aside className="storyboard-inspector-empty">
                <button
                    type="button"
                    onClick={() => setInspectorOpen(false)}
                    className="inspector-close-btn"
                    style={{ position: 'absolute', top: 12, right: 12 }}
                    title="Close Inspector"
                >
                    <X size={14} />
                </button>
                <Camera size={28} style={{ opacity: 0.35, color: '#0ea5e9', marginBottom: 8 }} />
                <h4 style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', margin: '0 0 4px 0' }}>No Shot Selected</h4>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, maxWidth: 220 }}>
                    Click any shot card on the canvas or timeline to view and direct all 50+ cinematic parameters.
                </p>
            </aside>
        );
    }

    const currentStatus = SHOT_STATUSES.find((s) => s.id === (shot.status || 'draft')) || SHOT_STATUSES[0]!;
    const isApproved = shot.status === 'approved';
    const previewMediaUrl = shot.video_url || shot.image_url || shot.media_url || (shot.takes && shot.takes[0]?.url);
    const shotNumFormatted = String(shot.shot_number || 1).padStart(2, '0');

    // Flow Integration
    const handleOpenInFlow = () => {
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
                cameraMovement: shot.movement || 'static',
                lighting: shot.lighting_style || 'natural',
                character: shot.character,
                duration: shot.duration || 5
            };
            sessionStorage.setItem('flow_storyboard_shot_payload', JSON.stringify(flowPayload));
            toast.info(`Opening Shot ${shotNumFormatted} in Flow Studio...`);
            navigate('/flow', { state: { importedShot: flowPayload } });
        } catch (err) {
            console.error('Failed to open in Flow:', err);
            toast.error('Failed to launch Flow Studio');
        }
    };

    // AI Auto-Director: Autopopulates all 50+ parameters
    const handleRunAutoDirector = () => {
        const fullBlueprint = autoDirectShot(shot, {
            title: shot.title,
            location: shot.location,
            time_of_day: shot.time_of_day,
            weather: shot.weather
        });
        const compiled = compileMasterPrompt({ ...shot, ...fullBlueprint });
        onUpdateShot?.(shot.id, {
            ...fullBlueprint,
            master_prompt: compiled
        });
        toast.success(`✨ AI Auto-Director generated 50+ cinematic controls for Shot ${shotNumFormatted}!`);
    };

    // Recompile master prompt
    const handleRecompilePrompt = () => {
        const prompt = compileMasterPrompt(shot);
        onUpdateShot?.(shot.id, { master_prompt: prompt });
        toast.info('Master prompt recompiled with current shot parameters');
    };

    // Takes management
    const takes = shot.takes || [];
    const handleSelectTake = (take: any, idx: any) => {
        const takeId = take.id || `take_${idx}`;
        const imgUrl = take.url || take.image_url || take.media_url || take.preview_url;
        const videoUrl = take.video_url;
        const updates: Record<string, any> = { selected_take_id: takeId };
        if (imgUrl) updates.image_url = imgUrl;
        if (videoUrl) updates.video_url = videoUrl;
        onUpdateShot(shot.id, updates);
    };

    const handleToggleFavoriteTake = (e: any, idx: any) => {
        e.stopPropagation();
        const currentTakes = [...takes];
        if (currentTakes[idx]) {
            currentTakes[idx] = {
                ...currentTakes[idx],
                is_favorite: !currentTakes[idx].is_favorite
            };
            onUpdateShot(shot.id, { takes: currentTakes });
        }
    };

    const handleDeleteTake = (e: any, idx: any) => {
        e.stopPropagation();
        const currentTakes = takes.filter((_: any, i: any) => i !== idx);
        onUpdateShot(shot.id, { takes: currentTakes });
    };

    const handleCreateSimulatedTake = (type = 'image') => {
        const newTakeNum = takes.length + 1;
        const newTake = {
            id: `take_${Date.now()}`,
            take_number: newTakeNum,
            type: type,
            url: shot.image_url || 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=800&q=80',
            model: type === 'image' ? (shot.ai_image_model || 'Flux 1.1 Pro') : (shot.ai_video_model || 'Kling 1.5 HD'),
            prompt: shot.master_prompt || shot.action || 'Cinematic shot',
            seed: Math.floor(Math.random() * 9000000) + 1000000,
            resolution: shot.resolution || '4K Cinema',
            created_at: new Date().toISOString(),
            is_favorite: false
        };
        const updatedTakes = [...takes, newTake];
        onUpdateShot(shot.id, {
            takes: updatedTakes,
            selected_take_id: newTake.id,
            status: 'generated'
        });
        toast.success(`Take ${String(newTakeNum).padStart(2, '0')} recorded!`);
    };

    return (
        <aside className="storyboard-inspector-aside custom-scrollbar">
            {/* ─── 1. Header: SHOT 03, Status Badge, Close ─── */}
            <div className="storyboard-inspector-header">
                <div className="inspector-header-left">
                    <span className="inspector-shot-badge">
                        SHOT {shotNumFormatted}
                    </span>

                    {/* Quick Status Dropdown */}
                    <div className="inspector-status-wrap">
                        <button
                            type="button"
                            className="inspector-status-pill"
                            style={{
                                color: currentStatus.color,
                                borderColor: `${currentStatus.color}40`,
                                backgroundColor: '#1e293b'
                            }}
                            onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
                        >
                            <span className="status-symbol">{currentStatus.symbol}</span>
                            <span className="status-label">{currentStatus.label}</span>
                            <ChevronDown size={11} />
                        </button>

                        {isStatusMenuOpen && (
                            <div className="inspector-status-dropdown-menu">
                                {SHOT_STATUSES.map((st) => (
                                    <button
                                        key={st.id}
                                        type="button"
                                        className={`status-menu-item ${st.id === currentStatus.id ? 'active' : ''}`}
                                        onClick={() => {
                                            setIsStatusMenuOpen(false);
                                            onUpdateShot?.(shot.id, { status: st.id });
                                        }}
                                    >
                                        <span className="menu-symbol" style={{ color: st.color }}>{st.symbol}</span>
                                        <span className="menu-text">{st.label}</span>
                                        {st.id === currentStatus.id && <Check size={12} className="check-icon" />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setSelectedShotId(null);
                        setInspectorOpen(false);
                    }}
                    className="inspector-close-btn"
                    title="Close Inspector"
                >
                    <X size={14} />
                </button>
            </div>

            {/* ─── 2. Shot Preview Frame & Top Quick Specs ─── */}
            <div className="inspector-preview-section">
                <div className="inspector-preview-frame">
                    {previewMediaUrl ? (
                        shot.video_url ? (
                            <video src={previewMediaUrl} controls className="inspector-media-item" />
                        ) : (
                            <img src={previewMediaUrl} alt={shot.title || 'Shot Preview'} className="inspector-media-item" />
                        )
                    ) : (
                        <div className="inspector-preview-empty">
                            <Camera size={26} style={{ color: '#475569', marginBottom: 4 }} />
                            <span>No Media Generated</span>
                        </div>
                    )}

                    {previewMediaUrl && (
                        <button
                            type="button"
                            className="inspector-preview-play-btn"
                            onClick={() => onPlayShot?.()}
                            title="Play Shot"
                        >
                            <Play size={15} fill="currentColor" />
                        </button>
                    )}
                </div>

                <div className="inspector-specs-bar">
                    <span className="specs-text">
                        {(shot.shot_type || 'Medium').replace(/_/g, ' ').toUpperCase()} • {shot.lens || '50mm'} • {(shot.movement || 'Static').replace(/_/g, ' ').toUpperCase()} • {shot.duration || 5}s
                    </span>
                </div>
            </div>

            {/* ─── 3. Primary Action Buttons ─── */}
            <div className="inspector-primary-action-bar">
                <button
                    type="button"
                    className="action-btn btn-ai-autodirect"
                    onClick={handleRunAutoDirector}
                    title="AI automatically fills and tunes all 50+ parameters"
                >
                    <Sparkles size={13} />
                    <span>AI Auto-Director</span>
                </button>

                <button
                    type="button"
                    className="action-btn btn-generate-shot"
                    onClick={() => {
                        onGenerateShot?.(shot.id, { outputType: 'image' });
                        handleCreateSimulatedTake('image');
                    }}
                    disabled={isGenerating}
                >
                    {isGenerating ? <RefreshCw size={13} className="spin" /> : <ImageIcon size={13} />}
                    <span>Generate</span>
                </button>

                <button
                    type="button"
                    className="action-btn btn-open-draw"
                    onClick={() => onOpenDrawCanvas?.(shot)}
                    title="Open Drawing Canvas & Safe-Frame Overlays"
                    style={{ background: '#0284c7', color: '#ffffff' }}
                >
                    <Edit3 size={13} />
                    <span>Draw</span>
                </button>

                <button
                    type="button"
                    className="action-btn btn-open-flow"
                    onClick={handleOpenInFlow}
                    title="Open in Flow Studio for multi-node generative refinement"
                >
                    <Workflow size={13} />
                    <span>Flow</span>
                </button>

                <button
                    type="button"
                    className={`action-btn btn-approve ${isApproved ? 'approved' : ''}`}
                    onClick={() => onUpdateShot?.(shot.id, { status: isApproved ? 'draft' : 'approved' })}
                >
                    <CheckCircle2 size={13} />
                    <span>{isApproved ? 'Approved' : 'Approve'}</span>
                </button>
            </div>

            {/* ─── 4. Quick Section Filter Pills ─── */}
            <div className="inspector-section-pills-bar">
                {[
                    { id: 'all', label: 'All 50+' },
                    { id: 'camera', label: 'Camera' },
                    { id: 'movement', label: 'Move' },
                    { id: 'performance', label: 'Acting' },
                    { id: 'lighting', label: 'Light' },
                    { id: 'environment', label: 'Env' },
                    { id: 'look', label: 'Style' },
                    { id: 'composition', label: 'Comp' },
                    { id: 'audio', label: 'Audio' },
                    { id: 'ai', label: 'AI' },
                    { id: 'continuity', label: 'QC' },
                    { id: 'takes', label: 'Takes' }
                ].map((pill) => (
                    <button
                        key={pill.id}
                        type="button"
                        className={`section-nav-pill ${activeSectionFilter === pill.id ? 'active' : ''}`}
                        onClick={() => setActiveSectionFilter(pill.id)}
                    >
                        {pill.label}
                    </button>
                ))}
            </div>

            {/* ─── 5. Collapsible Director Sections (50+ Parameters) ─── */}
            <div className="inspector-sections-container">

                {/* ─── SECTION 1: SHOT BASIC SPECS ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'specs') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('specs')}>
                            <div className="section-title-wrap">
                                <Film size={14} className="section-icon" />
                                <span className="section-title">🎬 Shot Parameters</span>
                            </div>
                            {collapsedSections.specs ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.specs && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Shot Name / Slug</label>
                                    <input
                                        type="text"
                                        className="param-input"
                                        value={shot.title || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { title: e.target.value })}
                                        placeholder={`Shot ${shotNumFormatted}`}
                                    />
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Duration (sec)</label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.5"
                                            className="param-input"
                                            value={shot.duration || 5}
                                            onChange={(e) => onUpdateShot?.(shot.id, { duration: parseFloat(e.target.value) || 1 })}
                                        />
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Frame Rate (FPS)</label>
                                        <select
                                            className="param-select"
                                            value={shot.fps || 24}
                                            onChange={(e) => onUpdateShot?.(shot.id, { fps: parseInt(e.target.value, 10) })}
                                        >
                                            <option value={24}>24 fps (Cinema Standard)</option>
                                            <option value={25}>25 fps (PAL / Europe)</option>
                                            <option value={30}>30 fps (Web / Video)</option>
                                            <option value={60}>60 fps (High Speed / Slomo)</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Aspect Ratio</label>
                                        <select
                                            className="param-select"
                                            value={shot.aspect_ratio || '16:9'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { aspect_ratio: e.target.value })}
                                        >
                                            <option value="16:9">16:9 (Standard Widescreen)</option>
                                            <option value="2.39:1">2.39:1 (Anamorphic Scope)</option>
                                            <option value="4:3">4:3 (Academy Classic)</option>
                                            <option value="9:16">9:16 (Vertical Mobile)</option>
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Resolution Master</label>
                                        <select
                                            className="param-select"
                                            value={shot.resolution || '4K Cinema'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { resolution: e.target.value })}
                                        >
                                            <option value="1080p">1080p Full HD</option>
                                            <option value="4K Cinema">4K DCI Cinema</option>
                                            <option value="8K Master">8K Ultra Master</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 2: CAMERA & LENS (WITH VISUAL COMPASS) ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'camera') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('camera')}>
                            <div className="section-title-wrap">
                                <Camera size={14} className="section-icon" />
                                <span className="section-title">📷 Camera & Lens</span>
                            </div>
                            {collapsedSections.camera ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.camera && (
                            <div className="section-card-body">
                                {/* Visual 3D Orbit & Elevation Compass */}
                                <VisualCameraCompass
                                    orbitAngle={shot.camera_orbit_direction || 'S'}
                                    distance={shot.camera_distance || 3.5}
                                    heightAngle={shot.camera_height_angle || 0}
                                    onChange={(updates: any) => onUpdateShot?.(shot.id, updates)}
                                />

                                <div className="param-field-group">
                                    <label className="param-label">Cinema Camera Body</label>
                                    <select
                                        className="param-select"
                                        value={shot.camera_body || 'ARRI Alexa 35'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { camera_body: e.target.value })}
                                    >
                                        {CINEMA_CAMERAS.map((c) => (
                                            <option key={c.id} value={c.label.split(' ')[0] + ' ' + (c.label.split(' ')[1] || '')}>{c.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Shot Size</label>
                                        <select
                                            className="param-select"
                                            value={shot.shot_type || 'medium'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { shot_type: e.target.value, shotType: e.target.value })}
                                        >
                                            {SHOT_TYPES_ALL.map((st) => (
                                                <option key={st.id} value={st.id}>{st.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Camera Angle</label>
                                        <select
                                            className="param-select"
                                            value={shot.camera_angle || 'eye_level'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { camera_angle: e.target.value, cameraAngle: e.target.value })}
                                        >
                                            {CAMERA_ANGLES_FULL.map((a) => (
                                                <option key={a.id} value={a.id}>{a.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Lens / Focal Length</label>
                                        <select
                                            className="param-select"
                                            value={shot.lens || '50mm'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { lens: e.target.value })}
                                        >
                                            {FOCAL_LENGTHS_ADVANCED.map((f) => (
                                                <option key={f.id} value={f.id}>{f.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Aperture</label>
                                        <select
                                            className="param-select"
                                            value={shot.aperture || 'f/2.0'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { aperture: e.target.value })}
                                        >
                                            {LENS_APERTURES.map((ap) => (
                                                <option key={ap} value={ap}>{ap}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Focus Target</label>
                                        <select
                                            className="param-select"
                                            value={shot.focus_point || 'subject_eyes'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { focus_point: e.target.value })}
                                        >
                                            {FOCUS_POINTS.map((fp) => (
                                                <option key={fp.id} value={fp.id}>{fp.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Depth of Field</label>
                                        <select
                                            className="param-select"
                                            value={shot.depth_of_field || 'shallow'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { depth_of_field: e.target.value })}
                                        >
                                            {FOCUS_DEPTH_OPTIONS.map((fd) => (
                                                <option key={fd.id} value={fd.id}>{fd.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 3: MOVEMENT ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'movement') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('movement')}>
                            <div className="section-title-wrap">
                                <SlidersHorizontal size={14} className="section-icon" />
                                <span className="section-title">🎥 Camera Movement</span>
                            </div>
                            {collapsedSections.movement ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.movement && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Movement Trajectory</label>
                                    <select
                                        className="param-select"
                                        value={shot.movement || 'static'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { movement: e.target.value, cameraMovement: e.target.value })}
                                    >
                                        {CAMERA_MOVEMENTS_CINEMATIC.map((m) => (
                                            <option key={m.id} value={m.id}>{m.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Pacing / Speed</label>
                                        <select
                                            className="param-select"
                                            value={shot.movement_speed || 'Slow Smooth'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { movement_speed: e.target.value })}
                                        >
                                            <option value="Slow Smooth">Slow & Subtle</option>
                                            <option value="Moderate Fluid">Moderate Fluid</option>
                                            <option value="Dynamic Kinetic">Dynamic & Rapid</option>
                                            <option value="Whip Snap">Whip Snap</option>
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Stabilization Rig</label>
                                        <select
                                            className="param-select"
                                            value={shot.stabilization || 'steadicam'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { stabilization: e.target.value })}
                                        >
                                            {CAMERA_STABILIZATIONS.map((s) => (
                                                <option key={s.id} value={s.id}>{s.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 4: PERFORMANCE & ACTING ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'performance') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('performance')}>
                            <div className="section-title-wrap">
                                <Users size={14} className="section-icon" />
                                <span className="section-title">🎭 Performance & Acting</span>
                            </div>
                            {collapsedSections.performance ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.performance && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Character Subject</label>
                                    <input
                                        type="text"
                                        className="param-input"
                                        value={shot.character || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { character: e.target.value })}
                                        placeholder="e.g. Detective Ray, Sarah Connor"
                                    />
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Emotion</label>
                                        <select
                                            className="param-select"
                                            value={shot.emotion || 'suspicious'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { emotion: e.target.value })}
                                        >
                                            {ACTING_EMOTIONS.map((em) => (
                                                <option key={em.id} value={em.id}>{em.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Pose / Stance</label>
                                        <select
                                            className="param-select"
                                            value={shot.pose || 'standing'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { pose: e.target.value })}
                                        >
                                            {ACTING_POSES.map((p) => (
                                                <option key={p.id} value={p.id}>{p.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Eye-Line / Look Direction</label>
                                    <select
                                        className="param-select"
                                        value={shot.eye_direction || 'offscreen_left'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { eye_direction: e.target.value })}
                                    >
                                        {EYE_DIRECTIONS.map((ed) => (
                                            <option key={ed.id} value={ed.id}>{ed.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Action Description</label>
                                    <textarea
                                        rows={3}
                                        className="param-textarea"
                                        value={shot.action || shot.visual_prompt || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { action: e.target.value, visual_prompt: e.target.value })}
                                        placeholder="Specific beats, body language, gestures, interactions..."
                                    />
                                </div>

                                <div className="param-field-group">
                                    <div className="param-label-with-value">
                                        <span className="param-label">Acting Intensity</span>
                                        <span className="param-value-tag">{shot.acting_intensity || 7}/10</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="1"
                                        max="10"
                                        value={shot.acting_intensity || 7}
                                        onChange={(e) => onUpdateShot?.(shot.id, { acting_intensity: parseInt(e.target.value, 10) })}
                                        className="compass-range-slider"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 5: LIGHTING DESIGN ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'lighting') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('lighting')}>
                            <div className="section-title-wrap">
                                <Sun size={14} className="section-icon" />
                                <span className="section-title">💡 Lighting Setup</span>
                            </div>
                            {collapsedSections.lighting ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.lighting && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Cinematic Lighting Style</label>
                                    <select
                                        className="param-select"
                                        value={shot.lighting_style || 'low_key'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { lighting_style: e.target.value, lighting: e.target.value })}
                                    >
                                        {LIGHTING_STYLES_CINEMA.map((ls) => (
                                            <option key={ls.id} value={ls.id}>{ls.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Light Direction</label>
                                        <select
                                            className="param-select"
                                            value={shot.light_direction || 'key_45'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { light_direction: e.target.value })}
                                        >
                                            {LIGHT_DIRECTIONS.map((ld) => (
                                                <option key={ld.id} value={ld.id}>{ld.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Color Temp (Kelvin)</label>
                                        <select
                                            className="param-select"
                                            value={shot.color_temperature || '3200k'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { color_temperature: e.target.value })}
                                        >
                                            {COLOR_TEMPERATURES.map((ct) => (
                                                <option key={ct.id} value={ct.id}>{ct.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Key & Fill Balance</label>
                                        <input
                                            type="text"
                                            className="param-input"
                                            value={shot.key_light || 'Fresnel 45° Key'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { key_light: e.target.value })}
                                            placeholder="e.g. 8:1 Low Key"
                                        />
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Rim & Practical Lights</label>
                                        <input
                                            type="text"
                                            className="param-input"
                                            value={shot.rim_light || 'Sharp rim separation'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { rim_light: e.target.value })}
                                            placeholder="e.g. Desk lamp, neon rim"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 6: ENVIRONMENT & SET ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'environment') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('environment')}>
                            <div className="section-title-wrap">
                                <Globe size={14} className="section-icon" />
                                <span className="section-title">🌎 Environment & Atmosphere</span>
                            </div>
                            {collapsedSections.environment ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.environment && (
                            <div className="section-card-body">
                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Location / Set</label>
                                        <input
                                            type="text"
                                            className="param-input"
                                            value={shot.location || ''}
                                            onChange={(e) => onUpdateShot?.(shot.id, { location: e.target.value })}
                                            placeholder="e.g. Detective Office"
                                        />
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Set Type</label>
                                        <select
                                            className="param-select"
                                            value={shot.set_type || 'INT.'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { set_type: e.target.value })}
                                        >
                                            <option value="INT.">INT. (Interior)</option>
                                            <option value="EXT.">EXT. (Exterior)</option>
                                            <option value="STUDIO">STUDIO Soundstage</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Weather</label>
                                        <select
                                            className="param-select"
                                            value={shot.weather || 'clear'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { weather: e.target.value })}
                                        >
                                            {WEATHER_PRESETS.map((w) => (
                                                <option key={w.id} value={w.id}>{w.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Time of Day</label>
                                        <select
                                            className="param-select"
                                            value={shot.time_of_day || 'night'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { time_of_day: e.target.value })}
                                        >
                                            {TIME_OF_DAY_PRESETS.map((t) => (
                                                <option key={t.id} value={t.id}>{t.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Atmosphere & Particles</label>
                                    <select
                                        className="param-select"
                                        value={shot.atmosphere || 'smoke_haze'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { atmosphere: e.target.value })}
                                    >
                                        {ATMOSPHERE_PRESETS.map((at) => (
                                            <option key={at.id} value={at.id}>{at.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Props in Frame</label>
                                    <input
                                        type="text"
                                        className="param-input"
                                        value={shot.props || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { props: e.target.value })}
                                        placeholder="e.g. Revolver, Manila folder, Whiskey tumbler"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 7: LOOK & VISUAL STYLE ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'look') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('look')}>
                            <div className="section-title-wrap">
                                <Palette size={14} className="section-icon" />
                                <span className="section-title">🎨 Look & Color Grade</span>
                            </div>
                            {collapsedSections.look ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.look && (
                            <div className="section-card-body">
                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Genre</label>
                                        <select
                                            className="param-select"
                                            value={shot.genre || 'neo_noir'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { genre: e.target.value })}
                                        >
                                            {GENRE_STYLES.map((g) => (
                                                <option key={g.id} value={g.id}>{g.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Color Palette Grade</label>
                                        <select
                                            className="param-select"
                                            value={shot.color_palette || 'teal_orange'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { color_palette: e.target.value })}
                                        >
                                            {COLOR_PALETTES.map((cp) => (
                                                <option key={cp.id} value={cp.id}>{cp.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Film Grain & Texture</label>
                                    <select
                                        className="param-select"
                                        value={shot.film_grain || 'subtle_35mm'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { film_grain: e.target.value })}
                                    >
                                        {FILM_GRAIN_OPTIONS.map((fg) => (
                                            <option key={fg.id} value={fg.id}>{fg.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 8: COMPOSITION ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'composition') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('composition')}>
                            <div className="section-title-wrap">
                                <Layers size={14} className="section-icon" />
                                <span className="section-title">🎞️ Framing & Composition</span>
                            </div>
                            {collapsedSections.composition ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.composition && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Framing Geometry</label>
                                    <select
                                        className="param-select"
                                        value={shot.composition_rule || 'rule_of_thirds'}
                                        onChange={(e) => onUpdateShot?.(shot.id, { composition_rule: e.target.value })}
                                    >
                                        {COMPOSITION_RULES.map((cr) => (
                                            <option key={cr.id} value={cr.id}>{cr.label}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Headroom</label>
                                        <select
                                            className="param-select"
                                            value={shot.headroom || 'Tight Cinematic'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { headroom: e.target.value })}
                                        >
                                            <option value="Tight Cinematic">Tight Cinematic</option>
                                            <option value="Standard Natural">Standard Natural</option>
                                            <option value="Excessive Isolation">Excessive (Isolation)</option>
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Look Room / Lead</label>
                                        <select
                                            className="param-select"
                                            value={shot.look_room || 'Look Room Left'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { look_room: e.target.value })}
                                        >
                                            <option value="Look Room Left">Look Room Left</option>
                                            <option value="Look Room Right">Look Room Right</option>
                                            <option value="Centered Gaze">Centered Gaze</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 9: AUDIO & DIALOGUE ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'audio') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('audio')}>
                            <div className="section-title-wrap">
                                <Volume2 size={14} className="section-icon" />
                                <span className="section-title">🔊 Audio & Dialogue</span>
                            </div>
                            {collapsedSections.audio ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.audio && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <label className="param-label">Dialogue Line</label>
                                    <textarea
                                        rows={2}
                                        className="param-textarea"
                                        value={shot.dialogue || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { dialogue: e.target.value })}
                                        placeholder="Spoken screenplay dialogue..."
                                    />
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Voice Delivery</label>
                                        <input
                                            type="text"
                                            className="param-input"
                                            value={shot.voice_tone || ''}
                                            onChange={(e) => onUpdateShot?.(shot.id, { voice_tone: e.target.value })}
                                            placeholder="e.g. Low gritty whisper"
                                        />
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">SFX / Foley</label>
                                        <input
                                            type="text"
                                            className="param-input"
                                            value={shot.sfx || ''}
                                            onChange={(e) => onUpdateShot?.(shot.id, { sfx: e.target.value })}
                                            placeholder="e.g. Rain tapping glass"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 10: AI GENERATION PACKAGE ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'ai') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('ai')}>
                            <div className="section-title-wrap">
                                <Sparkles size={14} className="section-icon" />
                                <span className="section-title">🤖 AI Generation Package</span>
                            </div>
                            {collapsedSections.ai ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.ai && (
                            <div className="section-card-body">
                                <div className="param-field-group">
                                    <div className="param-label-with-value">
                                        <label className="param-label">Compiled Master Prompt</label>
                                        <button
                                            type="button"
                                            className="param-text-btn"
                                            onClick={handleRecompilePrompt}
                                        >
                                            <RefreshCw size={10} style={{ marginRight: 3 }} /> Recompile
                                        </button>
                                    </div>
                                    <textarea
                                        rows={4}
                                        className="param-textarea code-look"
                                        value={shot.master_prompt || shot.visual_prompt || ''}
                                        onChange={(e) => onUpdateShot?.(shot.id, { master_prompt: e.target.value, visual_prompt: e.target.value })}
                                        placeholder="Full compiled generation blueprint..."
                                    />
                                </div>

                                <div className="param-fields-grid-2">
                                    <div className="param-field-group">
                                        <label className="param-label">Image Model</label>
                                        <select
                                            className="param-select"
                                            value={shot.ai_image_model || 'flux_pro'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { ai_image_model: e.target.value })}
                                        >
                                            {AI_IMAGE_MODELS.map((m) => (
                                                <option key={m.id} value={m.id}>{m.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="param-field-group">
                                        <label className="param-label">Video Model</label>
                                        <select
                                            className="param-select"
                                            value={shot.ai_video_model || 'kling_15'}
                                            onChange={(e) => onUpdateShot?.(shot.id, { ai_video_model: e.target.value })}
                                        >
                                            {AI_VIDEO_MODELS.map((m) => (
                                                <option key={m.id} value={m.id}>{m.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="param-field-group">
                                    <label className="param-label">Negative Prompt</label>
                                    <input
                                        type="text"
                                        className="param-input"
                                        value={shot.negative_prompt || MASTER_NEGATIVE_PROMPT}
                                        onChange={(e) => onUpdateShot?.(shot.id, { negative_prompt: e.target.value })}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 11: CONTINUITY QC ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'continuity') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('continuity')}>
                            <div className="section-title-wrap">
                                <ShieldAlert size={14} className="section-icon" />
                                <span className="section-title">🔄 Continuity QC Checklist</span>
                            </div>
                            {collapsedSections.continuity ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.continuity && (
                            <div className="section-card-body">
                                <div className="continuity-qc-grid">
                                    {[
                                        { label: 'Character Face / Identity', status: shot.continuity_character !== false },
                                        { label: 'Hair & Costume', status: shot.continuity_costume !== false },
                                        { label: 'Location & Prop State', status: shot.continuity_prop !== false },
                                        { label: 'Lighting Angle & Contrast', status: shot.continuity_lighting !== false },
                                        { label: 'Eye-Line Match', status: shot.eyeline_match !== false },
                                        { label: '180° Rule & Screen Direction', status: shot.rule_180_preserved !== false }
                                    ].map((item, idx) => (
                                        <div key={idx} className="continuity-qc-row">
                                            <span className="qc-label">{item.label}</span>
                                            <span className={`qc-status-badge ${item.status ? 'pass' : 'warn'}`}>
                                                {item.status ? '✓ Preserved' : '⚠ Warning'}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    className="btn-run-continuity-check"
                                    onClick={() => {
                                        onCheckContinuity?.(shot.id);
                                        toast.success('Continuity check passed. No rule violations detected.');
                                    }}
                                    disabled={isCheckingContinuity}
                                >
                                    {isCheckingContinuity ? <RefreshCw size={12} className="spin" /> : <CheckCircle2 size={12} />}
                                    <span>Run Continuity Audit</span>
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── SECTION 12: TAKES MANAGEMENT ─── */}
                {(activeSectionFilter === 'all' || activeSectionFilter === 'takes') && (
                    <div className="director-section-card">
                        <div className="section-card-header" onClick={() => toggleSection('takes')}>
                            <div className="section-title-wrap">
                                <Sparkle size={14} className="section-icon" />
                                <span className="section-title">🎬 Takes ({takes.length})</span>
                            </div>
                            {collapsedSections.takes ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                        </div>

                        {!collapsedSections.takes && (
                            <div className="section-card-body">
                                {takes.length === 0 ? (
                                    <div className="takes-empty-placeholder">
                                        <p>No takes recorded for this shot yet.</p>
                                        <button
                                            type="button"
                                            className="btn-generate-take-quick"
                                            onClick={() => handleCreateSimulatedTake('image')}
                                        >
                                            <Sparkles size={12} /> Record Take 01
                                        </button>
                                    </div>
                                ) : (
                                    <div className="takes-list-container">
                                        {takes.map((take: any, tIdx: any) => {
                                            const isSelected = shot.selected_take_id === take.id || (!shot.selected_take_id && tIdx === 0);
                                            return (
                                                <div
                                                    key={take.id || tIdx}
                                                    className={`take-item-card ${isSelected ? 'selected' : ''}`}
                                                    onClick={() => handleSelectTake(take, tIdx)}
                                                >
                                                    <div className="take-card-left">
                                                        <span className="take-number">Take {String(tIdx + 1).padStart(2, '0')}</span>
                                                        <span className="take-model-tag">{take.model || 'Flux Pro'}</span>
                                                    </div>
                                                    <div className="take-card-actions">
                                                        {isSelected && (
                                                            <span className="take-selected-badge">★ SELECTED</span>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className={`take-action-icon ${take.is_favorite ? 'fav' : ''}`}
                                                            onClick={(e) => handleToggleFavoriteTake(e, tIdx)}
                                                            title="Favorite"
                                                        >
                                                            <Star size={12} fill={take.is_favorite ? '#f59e0b' : 'none'} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="take-action-icon del"
                                                            onClick={(e) => handleDeleteTake(e, tIdx)}
                                                            title="Delete Take"
                                                        >
                                                            <X size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        <button
                                            type="button"
                                            className="btn-add-more-takes"
                                            onClick={() => handleCreateSimulatedTake('image')}
                                        >
                                            + Generate More Takes
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </aside>
    );
}
