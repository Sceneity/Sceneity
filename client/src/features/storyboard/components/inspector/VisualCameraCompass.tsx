import React from 'react';
import { Camera, Compass } from 'lucide-react';
import './VisualCameraCompass.css';

/**
 * 8-way directional orbit angles relative to subject:
 * N: Back, NE: Back-Left, E: Left, SE: Front-Left, S: Front (Facing), SW: Front-Right, W: Right, NW: Back-Right
 */
const ORBIT_DIRECTIONS = [
    { id: 'NW', label: 'NW', angle: 315, desc: 'Back-Right' },
    { id: 'N',  label: 'N',  angle: 0,   desc: 'Back (Reverse)' },
    { id: 'NE', label: 'NE', angle: 45,  desc: 'Back-Left' },
    { id: 'W',  label: 'W',  angle: 270, desc: 'Profile Right' },
    { id: 'CENTER', label: '●', angle: null, desc: 'Subject Center' },
    { id: 'E',  label: 'E',  angle: 90,  desc: 'Profile Left' },
    { id: 'SW', label: 'SW', angle: 225, desc: 'Front-Right 45°' },
    { id: 'S',  label: 'S',  angle: 180, desc: 'Frontal (Facing)' },
    { id: 'SE', label: 'SE', angle: 135, desc: 'Front-Left 45°' },
];

export default function VisualCameraCompass({
    orbitAngle = 'S',
    distance = 3.5, // meters
    heightAngle = 0, // degrees (-30 to +60)
    onChange
}: any) {
    const activeOrbit = orbitAngle || 'S';

    const handleSelectDirection = (dirId: any) => {
        if (dirId === 'CENTER') return;
        onChange?.({
            camera_orbit_direction: dirId,
            camera_position: dirId
        });
    };

    const handleDistanceChange = (e: any) => {
        const val = parseFloat(e.target.value);
        onChange?.({ camera_distance: val });
    };

    const handleHeightChange = (e: any) => {
        const val = parseInt(e.target.value, 10);
        onChange?.({ camera_height_angle: val });
    };

    return (
        <div className="visual-camera-compass-widget">
            <div className="compass-widget-header">
                <span className="compass-widget-title">
                    <Compass size={13} style={{ color: '#0ea5e9', marginRight: 4, verticalAlign: 'text-bottom' }} />
                    Virtual Camera Orbit & 3D Space
                </span>
                <span className="compass-active-readout">
                    {activeOrbit} • {distance}m • {heightAngle > 0 ? `+${heightAngle}°` : `${heightAngle}°`}
                </span>
            </div>

            {/* 3D Orbit Compass Grid */}
            <div className="compass-grid-viewport">
                <div className="compass-grid">
                    {ORBIT_DIRECTIONS.map((dir) => {
                        const isCenter = dir.id === 'CENTER';
                        const isActive = activeOrbit === dir.id;
                        return (
                            <button
                                key={dir.id}
                                type="button"
                                className={`compass-node ${isCenter ? 'node-subject' : 'node-camera'} ${isActive ? 'active' : ''}`}
                                onClick={() => handleSelectDirection(dir.id)}
                                title={dir.desc}
                            >
                                {isCenter ? (
                                    <span className="subject-icon">●</span>
                                ) : (
                                    <>
                                        {isActive && <Camera size={11} className="active-cam-indicator" />}
                                        <span className="compass-dir-text">{dir.label}</span>
                                    </>
                                )}
                            </button>
                        );
                    })}
                </div>
                <div className="compass-axis-lines">
                    <div className="axis-horizontal" />
                    <div className="axis-vertical" />
                </div>
            </div>

            {/* Interactive Sliders: Distance & Height */}
            <div className="compass-sliders-group">
                <div className="compass-slider-row">
                    <div className="compass-slider-labels">
                        <span className="slider-param-name">Distance</span>
                        <span className="slider-value-badge">{distance}m ({distance < 1.5 ? 'Macro/Close' : distance < 5 ? 'Medium' : 'Far/Wide'})</span>
                    </div>
                    <div className="compass-range-container">
                        <span className="range-edge-label">Near (0.5m)</span>
                        <input
                            type="range"
                            min="0.5"
                            max="15"
                            step="0.5"
                            value={distance}
                            onChange={handleDistanceChange}
                            className="compass-range-slider"
                        />
                        <span className="range-edge-label">Far (15m)</span>
                    </div>
                </div>

                <div className="compass-slider-row">
                    <div className="compass-slider-labels">
                        <span className="slider-param-name">Elevation / Height</span>
                        <span className="slider-value-badge">
                            {heightAngle < -15 ? "Worm's Eye / Low" : heightAngle > 30 ? "High / Bird's Eye" : "Eye-Level"} ({heightAngle}°)
                        </span>
                    </div>
                    <div className="compass-range-container">
                        <span className="range-edge-label">Low (-30°)</span>
                        <input
                            type="range"
                            min="-30"
                            max="60"
                            step="5"
                            value={heightAngle}
                            onChange={handleHeightChange}
                            className="compass-range-slider"
                        />
                        <span className="range-edge-label">High (+60°)</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
