import React, { useState } from 'react';
import {
    SHOT_TYPES_BASIC,
    SHOT_TYPES_ALL,
    CAMERA_ANGLES_FULL,
    CAMERA_MOVEMENTS_BASIC,
    CAMERA_MOVEMENTS_CINEMATIC,
    LIGHTING_PRESETS_BASIC,
    FOCAL_LENGTHS_ADVANCED,
    RIG_OPTIONS_ADVANCED,
    COMPOSITION_ADVANCED,
    CINEMA_CAMERAS,
    FOCUS_DEPTH_OPTIONS,
    WEATHER_PRESETS,
    TIME_OF_DAY_PRESETS,
    TRANSITION_PRESETS,
    FRAMING_RATIOS
} from '../../constants/storyboardConstants';
import CompositionAssistant from '../director/CompositionAssistant';
import './CameraControls.css';

export default function CameraControls({ shot, onUpdateShot }: any) {
    const [showAdvanced, setShowAdvanced] = useState(false);

    return (
        <div className="camera-controls-container">
            {/* Basic Controls */}
            <div className="camera-fields-stack">
                <div className="camera-field-group">
                    <label className="camera-label">Shot Size / Type</label>
                    <select
                        value={shot.shot_type || 'medium'}
                        onChange={(e) => onUpdateShot(shot.id, { shotType: e.target.value })}
                        className="camera-select"
                    >
                        {(showAdvanced ? SHOT_TYPES_ALL : SHOT_TYPES_BASIC).map((t) => (
                            <option key={t.id} value={t.id}>{t.label}</option>
                        ))}
                    </select>
                </div>

                <div className="camera-fields-row">
                    <div className="camera-field-group">
                        <label className="camera-label">Camera Angle</label>
                        <select
                            value={shot.camera_angle || 'eye_level'}
                            onChange={(e) => onUpdateShot(shot.id, { cameraAngle: e.target.value })}
                            className="camera-select"
                        >
                            {CAMERA_ANGLES_FULL.map((a) => (
                                <option key={a.id} value={a.id}>{a.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="camera-field-group">
                        <label className="camera-label">Movement</label>
                        <select
                            value={shot.movement || 'static'}
                            onChange={(e) => onUpdateShot(shot.id, { movement: e.target.value })}
                            className="camera-select"
                        >
                            {(showAdvanced ? CAMERA_MOVEMENTS_CINEMATIC : CAMERA_MOVEMENTS_BASIC).map((m) => (
                                <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="camera-fields-row">
                    <div className="camera-field-group">
                        <label className="camera-label">Framing Ratio</label>
                        <select
                            value={shot.metadata?.framingRatio || '16:9'}
                            onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), framingRatio: e.target.value } })}
                            className="camera-select"
                        >
                            {FRAMING_RATIOS.map((f) => (
                                <option key={f.id} value={f.id}>{f.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="camera-field-group">
                        <label className="camera-label">Lighting Setup</label>
                        <select
                            value={shot.lighting || 'natural'}
                            onChange={(e) => onUpdateShot(shot.id, { lighting: e.target.value })}
                            className="camera-select"
                        >
                            {LIGHTING_PRESETS_BASIC.map((l) => (
                                <option key={l.id} value={l.id}>{l.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Toggle Advanced Optics & Cinematic Setup */}
            <div className="camera-advanced-toggle">
                <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="camera-advanced-btn"
                >
                    {showAdvanced ? '− Hide Advanced Optics & Cinema Setup' : '+ Show Advanced Optics & Cinema Setup'}
                </button>

                {showAdvanced && (
                    <div className="camera-advanced-section">
                        <div className="camera-field-group">
                            <label className="camera-label">Cinema Camera Body</label>
                            <select
                                value={shot.metadata?.cameraBody || 'arri_alexa'}
                                onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), cameraBody: e.target.value } })}
                                className="camera-select"
                            >
                                {CINEMA_CAMERAS.map((c) => (
                                    <option key={c.id} value={c.id}>{c.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="camera-field-group">
                            <label className="camera-label">Lens / Focal Length</label>
                            <select
                                value={shot.focal_length || '35mm'}
                                onChange={(e) => onUpdateShot(shot.id, { focalLength: e.target.value })}
                                className="camera-select"
                            >
                                {FOCAL_LENGTHS_ADVANCED.map((f) => (
                                    <option key={f.id} value={f.id}>{f.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="camera-field-group">
                            <label className="camera-label">Focus & Depth of Field</label>
                            <select
                                value={shot.metadata?.focusMode || 'shallow'}
                                onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), focusMode: e.target.value } })}
                                className="camera-select"
                            >
                                {FOCUS_DEPTH_OPTIONS.map((f) => (
                                    <option key={f.id} value={f.id}>{f.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="camera-field-group">
                            <label className="camera-label">Camera Rig / Mount</label>
                            <select
                                value={shot.metadata?.rig || 'tripod'}
                                onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), rig: e.target.value } })}
                                className="camera-select"
                            >
                                {RIG_OPTIONS_ADVANCED.map((r) => (
                                    <option key={r.id} value={r.id}>{r.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="camera-field-group">
                            <label className="camera-label">Composition Framing</label>
                            <select
                                value={shot.composition || 'rule_of_thirds'}
                                onChange={(e) => onUpdateShot(shot.id, { composition: e.target.value })}
                                className="camera-select"
                            >
                                {COMPOSITION_ADVANCED.map((c) => (
                                    <option key={c.id} value={c.id}>{c.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="camera-fields-row">
                            <div className="camera-field-group">
                                <label className="camera-label">Time of Day</label>
                                <select
                                    value={shot.time_of_day || 'day'}
                                    onChange={(e) => onUpdateShot(shot.id, { time_of_day: e.target.value })}
                                    className="camera-select"
                                >
                                    {TIME_OF_DAY_PRESETS.map((t) => (
                                        <option key={t.id} value={t.id}>{t.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="camera-field-group">
                                <label className="camera-label">Weather</label>
                                <select
                                    value={shot.weather || 'clear'}
                                    onChange={(e) => onUpdateShot(shot.id, { weather: e.target.value })}
                                    className="camera-select"
                                >
                                    {WEATHER_PRESETS.map((w) => (
                                        <option key={w.id} value={w.id}>{w.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="camera-field-group">
                            <label className="camera-label">Shot Transition (To Next)</label>
                            <select
                                value={shot.metadata?.transition || 'cut'}
                                onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), transition: e.target.value } })}
                                className="camera-select"
                            >
                                {TRANSITION_PRESETS.map((tr) => (
                                    <option key={tr.id} value={tr.id}>{tr.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}
            </div>

            <CompositionAssistant shot={shot} onUpdateShot={onUpdateShot} />
        </div>
    );
}
