import React, { useState } from 'react';
import {
    Clapperboard, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
    ZoomIn, ZoomOut, RotateCw, RotateCcw, Orbit,
    Eye, Maximize2, MoveUp, CircleDot, Sliders, ChevronDown
} from 'lucide-react';
import './CameraMotionControl.css';

export const CAMERA_PRESETS = [
    { id: 'none', label: 'Auto / None', icon: Clapperboard, desc: 'Model decides natural camera movement' },
    { id: 'pan-left', label: 'Pan Left', icon: ArrowLeft, desc: 'Smooth horizontal pan to the left' },
    { id: 'pan-right', label: 'Pan Right', icon: ArrowRight, desc: 'Smooth horizontal pan to the right' },
    { id: 'tilt-up', label: 'Tilt Up', icon: ArrowUp, desc: 'Cinematic tilt upward revealing scene' },
    { id: 'tilt-down', label: 'Tilt Down', icon: ArrowDown, desc: 'Downward tilt focusing on subject' },
    { id: 'zoom-in', label: 'Zoom In', icon: ZoomIn, desc: 'Slow cinematic push-in' },
    { id: 'zoom-out', label: 'Zoom Out', icon: ZoomOut, desc: 'Pull-back establishing wide shot' },
    { id: 'roll-cw', label: 'Roll CW', icon: RotateCw, desc: 'Clockwise barrel roll' },
    { id: 'roll-ccw', label: 'Roll CCW', icon: RotateCcw, desc: 'Counter-clockwise roll' },
    { id: 'orbit', label: '360° Orbit', icon: Orbit, desc: 'Continuous orbit arc around subject' },
    { id: 'drone', label: 'FPV Drone', icon: Eye, desc: 'Sweeping aerial panoramic flyover' },
    { id: 'dolly-zoom', label: 'Dolly Zoom', icon: Maximize2, desc: 'Vertigo background depth warp' },
    { id: 'crane', label: 'Crane Shot', icon: MoveUp, desc: 'Boom crane rising above scene' },
    { id: 'static', label: 'Static Tripod', icon: CircleDot, desc: 'Locked-off stable tripod frame' },
];

export default function CameraMotionControl({
    selectedCameraMotion,
    setSelectedCameraMotion,
    motionStrength,
    setMotionStrength
}: any) {
    const [isExpanded, setIsExpanded] = useState(false);

    const activePreset = CAMERA_PRESETS.find(p => p.id === selectedCameraMotion) ?? CAMERA_PRESETS[0]!;
    const ActiveIcon = activePreset.icon;

    const getStrengthLabel = (val: any) => {
        if (val <= 0.5) return 'Subtle (0.5x)';
        if (val <= 0.9) return 'Gentle (0.8x)';
        if (val <= 1.2) return 'Standard (1.0x)';
        if (val <= 1.6) return 'Dynamic (1.5x)';
        return 'Hyper-Action (2.0x)';
    };

    return (
        <div className="cam-motion-container">
            <div className="cam-motion-header">
                <span className="v-controls-label">Camera Motion & Trajectory</span>
                <span className="cam-motion-badge">{activePreset.label}</span>
            </div>

            {/* Quick Presets Carousel / Grid */}
            <div className="cam-presets-grid">
                {CAMERA_PRESETS.slice(0, 6).map((preset) => {
                    const Icon = preset.icon;
                    const isSelected = selectedCameraMotion === preset.id;
                    return (
                        <button
                            key={preset.id}
                            type="button"
                            className={`cam-preset-btn ${isSelected ? 'active' : ''}`}
                            onClick={() => setSelectedCameraMotion(preset.id)}
                            title={preset.desc}
                        >
                            <Icon size={14} className="cam-preset-icon" />
                            <span>{preset.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Expand / Collapse All 14 Movements */}
            {isExpanded && (
                <div className="cam-presets-grid expanded">
                    {CAMERA_PRESETS.slice(6).map((preset) => {
                        const Icon = preset.icon;
                        const isSelected = selectedCameraMotion === preset.id;
                        return (
                            <button
                                key={preset.id}
                                type="button"
                                className={`cam-preset-btn ${isSelected ? 'active' : ''}`}
                                onClick={() => setSelectedCameraMotion(preset.id)}
                                title={preset.desc}
                            >
                                <Icon size={14} className="cam-preset-icon" />
                                <span>{preset.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            <button
                type="button"
                className="cam-more-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <span>{isExpanded ? 'Show fewer camera angles' : `+${CAMERA_PRESETS.length - 6} more camera angles`}</span>
                <ChevronDown size={14} className={`cam-toggle-icon ${isExpanded ? 'open' : ''}`} />
            </button>

            {/* Motion Intensity Slider */}
            <div className="cam-strength-section">
                <div className="cam-strength-header">
                    <span className="cam-strength-title">Motion Speed & Intensity</span>
                    <span className="cam-strength-value">{getStrengthLabel(motionStrength)}</span>
                </div>
                <div className="cam-slider-wrap">
                    <input
                        type="range"
                        min="0.2"
                        max="2.0"
                        step="0.1"
                        value={motionStrength}
                        onChange={(e) => setMotionStrength(parseFloat(e.target.value))}
                        className="cam-slider"
                    />
                    <div className="cam-slider-ticks">
                        <span>Subtle</span>
                        <span>Normal</span>
                        <span>Hyper</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
