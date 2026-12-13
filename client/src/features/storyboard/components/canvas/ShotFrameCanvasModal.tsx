import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    X,
    Edit3,
    Eraser,
    Square,
    Circle,
    ArrowRight,
    Move,
    Maximize2,
    RotateCcw,
    RotateCw,
    Trash2,
    Download,
    Upload,
    Sparkles,
    Check,
    Layers,
    Eye,
    EyeOff,
    Camera,
    Compass,
    Film,
    Grid,
    Sliders
} from 'lucide-react';
import { toast } from 'react-toastify';
import './ShotFrameCanvasModal.css';

const ASPECT_RATIOS = {
    '16:9': { label: '16:9 (1.78:1) • Standard Widescreen', ratio: 16 / 9, widthPercent: 100, heightPercent: 100 },
    '2.39:1': { label: '2.39:1 • Anamorphic CinemaScope (Marvel/Blockbuster)', ratio: 2.39, widthPercent: 100, heightPercent: 74.4 },
    '1.85:1': { label: '1.85:1 • Academy Flat', ratio: 1.85, widthPercent: 96.2, heightPercent: 100 },
    '4:3': { label: '4:3 (1.33:1) • Classic IMAX / Academy', ratio: 4 / 3, widthPercent: 75, heightPercent: 100 },
    '9:16': { label: '9:16 (0.56:1) • Vertical Mobile', ratio: 9 / 16, widthPercent: 56.25, heightPercent: 100 }
};

const COLOR_PALETTE = [
    '#ffffff', // White
    '#0f172a', // Slate Charcoal
    '#ef4444', // Red Danger
    '#f59e0b', // Amber Warning
    '#10b981', // Emerald Safe
    '#06b6d4', // Cyan Sci-Fi
    '#8b5cf6', // Violet VFX
    '#ec4899', // Pink Highlight
    '#3b82f6'  // Blue Camera
];

export default function ShotFrameCanvasModal({
    isOpen,
    onClose,
    shot,
    scene,
    onUpdateShot,
    onQuickGenerate
}: any) {
    // Active tool: 'pencil' | 'brush' | 'eraser' | 'arrow' | 'line' | 'rect' | 'circle'
    const [tool, setTool] = useState('pencil');
    const [color, setColor] = useState('#ffffff');
    const [brushSize, setBrushSize] = useState(3);
    const [brushOpacity, setBrushOpacity] = useState(1);

    // Overlays
    const [aspectRatioKey, setAspectRatioKey] = useState(shot?.aspect_ratio || '16:9');
    const [showSafeFrames, setShowSafeFrames] = useState(true);
    const [showGrid, setShowGrid] = useState(true);
    const [showFovCone, setShowFovCone] = useState(false);
    const [cameraMovementArrow, setCameraMovementArrow] = useState(shot?.camera_movement || 'none');

    // Multi-panel sequencing: 'single' | 'start' | 'mid' | 'end'
    const [activePanel, setActivePanel] = useState('single');
    const [panelSketches, setPanelSketches] = useState<Record<string, any>>({
        single: shot?.image_url || null,
        start: null,
        mid: null,
        end: null
    });
    const [onionSkinning, setOnionSkinning] = useState(false);

    // Panel captions
    const [panelCaptions, setPanelCaptions] = useState({
        action: shot?.action || '',
        dialogue: shot?.dialogue || '',
        sfx: shot?.sfx_cue || '',
        cameraNote: `${shot?.camera_angle || 'eye_level'} • ${shot?.lens || '35mm'} • ${shot?.camera_movement || 'static'}`
    });

    // Synchronize modal state whenever shot changes
    useEffect(() => {
        if (!shot) return;
        setAspectRatioKey(shot.aspect_ratio || '16:9');
        setCameraMovementArrow(shot.camera_movement || 'none');
        setPanelSketches((prev) => ({
            ...prev,
            single: shot.image_url || prev.single
        }));
        setPanelCaptions({
            action: shot.action || '',
            dialogue: shot.dialogue || '',
            sfx: shot.sfx_cue || '',
            cameraNote: `${shot.camera_angle || 'eye_level'} • ${shot.lens || '35mm'} • ${shot.camera_movement || 'static'}`
        });
    }, [shot?.id, shot?.image_url, shot?.aspect_ratio, shot?.camera_movement, shot?.action, shot?.dialogue, shot?.sfx_cue, shot?.camera_angle, shot?.lens]);

    const canvasRef = useRef<any>(null);
    const isDrawingRef = useRef(false);
    const startPosRef = useRef({ x: 0, y: 0 });
    const snapshotRef = useRef<any>(null);

    // History for Undo/Redo
    const [history, setHistory] = useState<any[]>([]);
    const [historyStep, setHistoryStep] = useState(-1);

    // Canvas size
    const CANVAS_WIDTH = 960;
    const CANVAS_HEIGHT = 540;

    // Save current canvas state to history
    const pushHistory = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dataUrl = canvas.toDataURL();
        setHistory((prev) => {
            const next = prev.slice(0, historyStep + 1);
            next.push(dataUrl);
            return next;
        });
        setHistoryStep((prev) => prev + 1);
    }, [historyStep]);

    // Initialize canvas or switch panel
    useEffect(() => {
        if (!isOpen) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        // Dark film canvas background
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        const currentSketch = panelSketches[activePanel];
        if (currentSketch) {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                const initData = canvas.toDataURL();
                setHistory([initData]);
                setHistoryStep(0);
            };
            img.src = currentSketch;
        } else {
            const initData = canvas.toDataURL();
            setHistory([initData]);
            setHistoryStep(0);
        }
    }, [isOpen, activePanel, shot?.id]);

    if (!isOpen || !shot) return null;

    // Undo
    const handleUndo = () => {
        if (historyStep <= 0) return;
        const targetStep = historyStep - 1;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.drawImage(img, 0, 0);
            setHistoryStep(targetStep);
        };
        img.src = history[targetStep];
    };

    // Redo
    const handleRedo = () => {
        if (historyStep >= history.length - 1) return;
        const targetStep = historyStep + 1;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.drawImage(img, 0, 0);
            setHistoryStep(targetStep);
        };
        img.src = history[targetStep];
    };

    // Clear Canvas
    const handleClearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        pushHistory();
    };

    // Coordinate calculation
    const getCanvasCoords = (e: any) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    // Drawing Handlers
    const startDrawing = (e: any) => {
        const coords = getCanvasCoords(e);
        isDrawingRef.current = true;
        startPosRef.current = coords;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        snapshotRef.current = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.strokeStyle = tool === 'eraser' ? '#090d16' : color;
        ctx.lineWidth = tool === 'brush' ? brushSize * 2.5 : brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = brushOpacity;

        if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
            ctx.beginPath();
            ctx.moveTo(coords.x, coords.y);
        }
    };

    const draw = (e: any) => {
        if (!isDrawingRef.current) return;
        const coords = getCanvasCoords(e);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
            ctx.lineTo(coords.x, coords.y);
            ctx.stroke();
        } else if (snapshotRef.current) {
            // Restore snapshot for shape preview
            ctx.putImageData(snapshotRef.current, 0, 0);
            ctx.strokeStyle = color;
            ctx.lineWidth = brushSize;
            ctx.globalAlpha = brushOpacity;

            const startX = startPosRef.current.x;
            const startY = startPosRef.current.y;

            if (tool === 'line') {
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(coords.x, coords.y);
                ctx.stroke();
            } else if (tool === 'arrow') {
                drawArrow(ctx, startX, startY, coords.x, coords.y, brushSize + 10);
            } else if (tool === 'rect') {
                ctx.beginPath();
                ctx.strokeRect(startX, startY, coords.x - startX, coords.y - startY);
            } else if (tool === 'circle') {
                ctx.beginPath();
                const radius = Math.sqrt(Math.pow(coords.x - startX, 2) + Math.pow(coords.y - startY, 2));
                ctx.arc(startX, startY, radius, 0, 2 * Math.PI);
                ctx.stroke();
            }
        }
    };

    const stopDrawing = () => {
        if (!isDrawingRef.current) return;
        isDrawingRef.current = false;
        pushHistory();

        // Update panel sketches state
        const canvas = canvasRef.current;
        if (canvas) {
            const dataUrl = canvas.toDataURL();
            setPanelSketches((prev) => ({
                ...prev,
                [activePanel]: dataUrl
            }));
        }
    };

    // Helper: Draw Arrow (for Camera & Subject Motion)
    const drawArrow = (ctx: any, fromX: any, fromY: any, toX: any, toY: any, headLength = 14) => {
        const dx = toX - fromX;
        const dy = toY - fromY;
        const angle = Math.atan2(dy, dx);

        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(
            toX - headLength * Math.cos(angle - Math.PI / 6),
            toY - headLength * Math.sin(angle - Math.PI / 6)
        );
        ctx.lineTo(
            toX - headLength * Math.cos(angle + Math.PI / 6),
            toY - headLength * Math.sin(angle + Math.PI / 6)
        );
        ctx.closePath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fill();
    };

    // Save sketch directly to shot
    const handleSaveToShot = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dataUrl = canvas.toDataURL('image/png');

        onUpdateShot?.(shot.id, {
            image_url: dataUrl,
            action: panelCaptions.action,
            dialogue: panelCaptions.dialogue,
            sfx_cue: panelCaptions.sfx
        });

        toast.success(`Frame sketch saved for Shot ${shot.shot_number || 1}`);
        onClose();
    };

    // Export sketch as PNG download
    const handleDownloadPng = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `Shot_${shot.shot_number || 1}_Frame_Sketch.png`;
        link.href = dataUrl;
        link.click();
        toast.info('Sketch downloaded');
    };

    // Upload background image/sketch
    const handleUploadSketch = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = canvasRef.current;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
                pushHistory();
                toast.success('Sketch reference loaded');
            };
            img.src = String(event.target?.result || '');
        };
        reader.readAsDataURL(file);
    };

    // Current aspect ratio dimensions
    const currentAspect = (ASPECT_RATIOS as Record<string, any>)[aspectRatioKey] || ASPECT_RATIOS['16:9'];

    return (
        <div className="shot-canvas-modal-overlay" onClick={onClose}>
            <div className="shot-canvas-modal-container" onClick={(e) => e.stopPropagation()}>
                {/* 1. Header Toolbar */}
                <div className="shot-canvas-modal-header">
                    <div className="canvas-header-left">
                        <div className="canvas-header-icon-wrap">
                            <Edit3 size={16} />
                        </div>
                        <div>
                            <div className="canvas-header-title-row">
                                <h3 className="canvas-header-title">
                                    Frame Drawing & Motion Director Canvas
                                </h3>
                                <span className="canvas-header-shot-badge">
                                    SHOT {String(shot.shot_number || 1).padStart(2, '0')}
                                </span>
                                <span className="canvas-header-scene-tag">
                                    Scene {scene?.scene_number || 1}
                                </span>
                            </div>
                            <p className="canvas-header-subtitle">
                                Annotate camera paths, draw actor blocking, lock safe-frame overlays, and build multi-panel keyframe sequences for image-to-video.
                            </p>
                        </div>
                    </div>

                    <div className="canvas-header-right-actions">
                        <button
                            type="button"
                            onClick={() => {
                                handleSaveToShot();
                                onQuickGenerate?.(shot.id);
                            }}
                            className="btn-canvas-primary-ai"
                            title="Save sketch and generate AI frame"
                        >
                            <Sparkles size={13} />
                            <span>Convert Sketch to AI Frame</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleSaveToShot}
                            className="btn-canvas-save"
                            title="Save drawing directly to shot"
                        >
                            <Check size={13} />
                            <span>Save to Shot</span>
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-canvas-close"
                            aria-label="Close"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* 2. Top Settings Strip (Multi-Panel Sequencer + Aspect Ratio + Safe Guides) */}
                <div className="shot-canvas-settings-strip">
                    {/* Multi-Panel Sequence Selector */}
                    <div className="canvas-panel-sequencer">
                        <span className="strip-group-label">Keyframe Sequence:</span>
                        <div className="panel-sequencer-buttons">
                            {[
                                { id: 'single', label: 'Hero Frame' },
                                { id: 'start', label: 'A: Start Frame' },
                                { id: 'mid', label: 'B: Peak Action' },
                                { id: 'end', label: 'C: End Frame' }
                            ].map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setActivePanel(p.id)}
                                    className={`panel-seq-btn ${activePanel === p.id ? 'active' : ''}`}
                                >
                                    <span>{p.label}</span>
                                    {panelSketches[p.id] && <span className="panel-has-data-dot" />}
                                </button>
                            ))}
                        </div>

                        {/* Onion skinning toggle */}
                        <button
                            type="button"
                            onClick={() => setOnionSkinning(!onionSkinning)}
                            className={`onion-skin-toggle ${onionSkinning ? 'active' : ''}`}
                            title="Toggle ghost silhouette of adjacent panel for motion continuity"
                        >
                            <Layers size={13} />
                            <span>Onion Skin</span>
                        </button>
                    </div>

                    {/* Aspect Ratio Picker */}
                    <div className="canvas-aspect-picker">
                        <span className="strip-group-label">Aspect Ratio:</span>
                        <select
                            value={aspectRatioKey}
                            onChange={(e) => setAspectRatioKey(e.target.value)}
                            className="canvas-aspect-select"
                        >
                            {Object.entries(ASPECT_RATIOS).map(([key, val]) => (
                                <option key={key} value={key}>{val.label}</option>
                            ))}
                        </select>
                    </div>

                    {/* Guides & Overlays Toggles */}
                    <div className="canvas-overlays-group">
                        <button
                            type="button"
                            onClick={() => setShowSafeFrames(!showSafeFrames)}
                            className={`overlay-toggle-btn ${showSafeFrames ? 'active' : ''}`}
                            title="Toggle 90% Action Safe and 80% Title Safe guides"
                        >
                            <Film size={13} />
                            <span>Safe Guides</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowGrid(!showGrid)}
                            className={`overlay-toggle-btn ${showGrid ? 'active' : ''}`}
                            title="Toggle Rule-of-Thirds Grid"
                        >
                            <Grid size={13} />
                            <span>Rule of 3rds</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setShowFovCone(!showFovCone)}
                            className={`overlay-toggle-btn ${showFovCone ? 'active' : ''}`}
                            title="Toggle Field of View (FOV) Camera Cone"
                        >
                            <Camera size={13} />
                            <span>Lens FOV Cone</span>
                        </button>
                    </div>
                </div>

                {/* 3. Main Stage: Left Tools + Canvas Stage + Right Panel Captions */}
                <div className="shot-canvas-main-stage">
                    {/* Left Tools Column */}
                    <div className="shot-canvas-tools-panel">
                        <span className="tools-section-title">TOOLS</span>

                        <div className="tools-btn-grid">
                            {[
                                { id: 'pencil', icon: Edit3, label: 'Pencil' },
                                { id: 'brush', icon: Sliders, label: 'Brush' },
                                { id: 'eraser', icon: Eraser, label: 'Eraser' },
                                { id: 'arrow', icon: ArrowRight, label: 'Motion Vector' },
                                { id: 'line', icon: Move, label: 'Line' },
                                { id: 'rect', icon: Square, label: 'Box' },
                                { id: 'circle', icon: Circle, label: 'Circle' }
                            ].map((t) => {
                                const Icon = t.icon;
                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        onClick={() => setTool(t.id)}
                                        className={`tool-btn ${tool === t.id ? 'active' : ''}`}
                                        title={t.label}
                                    >
                                        <Icon size={14} />
                                        <span>{t.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="tools-divider" />

                        {/* Color Palette */}
                        <span className="tools-section-title">COLOR</span>
                        <div className="color-palette-grid">
                            {COLOR_PALETTE.map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setColor(c)}
                                    className={`color-swatch-btn ${color === c ? 'active' : ''}`}
                                    style={{ backgroundColor: c }}
                                    title={`Color ${c}`}
                                />
                            ))}
                        </div>

                        <div className="tools-divider" />

                        {/* Brush Size Slider */}
                        <div className="brush-slider-wrap">
                            <div className="brush-slider-label">
                                <span>Size</span>
                                <span>{brushSize}px</span>
                            </div>
                            <input
                                type="range"
                                min={1}
                                max={30}
                                value={brushSize}
                                onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                                className="brush-slider"
                            />
                        </div>

                        {/* Opacity Slider */}
                        <div className="brush-slider-wrap">
                            <div className="brush-slider-label">
                                <span>Opacity</span>
                                <span>{Math.round(brushOpacity * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min={0.1}
                                max={1}
                                step={0.05}
                                value={brushOpacity}
                                onChange={(e) => setBrushOpacity(parseFloat(e.target.value))}
                                className="brush-slider"
                            />
                        </div>

                        <div className="tools-divider" />

                        {/* Actions */}
                        <div className="canvas-action-buttons">
                            <div className="undo-redo-row">
                                <button
                                    type="button"
                                    onClick={handleUndo}
                                    disabled={historyStep <= 0}
                                    className="btn-canvas-util"
                                    title="Undo (Ctrl+Z)"
                                >
                                    <RotateCcw size={13} />
                                    <span>Undo</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleRedo}
                                    disabled={historyStep >= history.length - 1}
                                    className="btn-canvas-util"
                                    title="Redo (Ctrl+Y)"
                                >
                                    <RotateCw size={13} />
                                    <span>Redo</span>
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleClearCanvas}
                                className="btn-canvas-util btn-danger"
                                title="Clear Canvas"
                            >
                                <Trash2 size={13} />
                                <span>Clear</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleDownloadPng}
                                className="btn-canvas-util"
                                title="Download Canvas PNG"
                            >
                                <Download size={13} />
                                <span>Export PNG</span>
                            </button>

                            <label className="btn-canvas-util btn-upload-label" title="Upload Reference Image">
                                <Upload size={13} />
                                <span>Upload Ref</span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleUploadSketch}
                                    style={{ display: 'none' }}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Center Canvas Stage */}
                    <div className="shot-canvas-center-stage">
                        <div
                            className="canvas-viewport"
                            style={{
                                width: `${CANVAS_WIDTH}px`,
                                height: `${CANVAS_HEIGHT}px`
                            }}
                        >
                            {/* Base Canvas */}
                            <canvas
                                ref={canvasRef}
                                width={CANVAS_WIDTH}
                                height={CANVAS_HEIGHT}
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                className={`drawing-html5-canvas tool-${tool}`}
                            />

                            {/* Onion Skin Ghost Overlay */}
                            {onionSkinning && activePanel !== 'start' && panelSketches.start && (
                                <img
                                    src={panelSketches.start}
                                    alt="Onion skin ghost"
                                    className="onion-skin-ghost-img"
                                />
                            )}

                            {/* Aspect Ratio Matte (Letterbox/Pillarbox Overlays) */}
                            {aspectRatioKey !== '16:9' && (
                                <div
                                    className="aspect-ratio-mask"
                                    style={{
                                        width: `${currentAspect.widthPercent}%`,
                                        height: `${currentAspect.heightPercent}%`
                                    }}
                                />
                            )}

                            {/* Rule of Thirds Grid Overlay */}
                            {showGrid && (
                                <div className="grid-rule-of-thirds">
                                    <div className="grid-line grid-v-1" />
                                    <div className="grid-line grid-v-2" />
                                    <div className="grid-line grid-h-1" />
                                    <div className="grid-line grid-h-2" />
                                </div>
                            )}

                            {/* Safe Area Guides (Action Safe 90%, Title Safe 80%) */}
                            {showSafeFrames && (
                                <>
                                    <div className="guide-box action-safe" title="Action Safe (90%)">
                                        <span className="guide-label">90% ACTION SAFE</span>
                                    </div>
                                    <div className="guide-box title-safe" title="Title Safe (80%)">
                                        <span className="guide-label">80% TITLE SAFE</span>
                                    </div>
                                    <div className="center-crosshair">
                                        <div className="cross-h" />
                                        <div className="cross-v" />
                                    </div>
                                </>
                            )}

                            {/* Field of View Cone Overlay */}
                            {showFovCone && (
                                <div className="fov-cone-overlay">
                                    <div className="fov-cone-triangle" />
                                    <span className="fov-label">FOV • Lens: {shot.lens || '35mm'}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Direction & Shot Panel Captions */}
                    <div className="shot-canvas-captions-panel">
                        <span className="tools-section-title">PANEL STORYBOARD CAPTIONS</span>

                        <div className="caption-field-group">
                            <label className="caption-label">Shot Action & Choreography</label>
                            <textarea
                                rows={4}
                                value={panelCaptions.action}
                                onChange={(e) => setPanelCaptions((prev) => ({ ...prev, action: e.target.value }))}
                                placeholder="Describe physical movement, explosion impact, or blocking..."
                                className="caption-textarea"
                            />
                        </div>

                        <div className="caption-field-group">
                            <label className="caption-label">Dialogue & Voiceover</label>
                            <textarea
                                rows={3}
                                value={panelCaptions.dialogue}
                                onChange={(e) => setPanelCaptions((prev) => ({ ...prev, dialogue: e.target.value }))}
                                placeholder='HERO: "Hold the line! Protect the core."'
                                className="caption-textarea"
                            />
                        </div>

                        <div className="caption-field-group">
                            <label className="caption-label">Sound Effects / Music Cue</label>
                            <input
                                type="text"
                                value={panelCaptions.sfx}
                                onChange={(e) => setPanelCaptions((prev) => ({ ...prev, sfx: e.target.value }))}
                                placeholder="e.g. Sonic boom, low cello crescendo"
                                className="caption-input"
                            />
                        </div>

                        <div className="caption-field-group">
                            <label className="caption-label">Camera Movement & Optics Note</label>
                            <input
                                type="text"
                                value={panelCaptions.cameraNote}
                                onChange={(e) => setPanelCaptions((prev) => ({ ...prev, cameraNote: e.target.value }))}
                                className="caption-input"
                            />
                        </div>

                        <div className="caption-guidance-box">
                            <span className="guidance-title">🎬 Multi-Panel Image-to-Video Tip:</span>
                            <p className="guidance-text">
                                Drawing <strong>Start</strong> and <strong>End</strong> frames establishes motion keyframes. When handed off to the video generator, camera and subject motion will smoothly interpolate between them.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
