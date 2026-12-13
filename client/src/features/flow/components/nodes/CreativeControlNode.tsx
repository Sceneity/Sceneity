import React from 'react';
import { Camera, Sun, Palette, Maximize2, Smile, Sliders } from 'lucide-react';

export default function CreativeControlNode({ node, config, state, onConfigChange }: any) {
    const isCamera = node.type === 'creative.camera_control';
    const isLens = node.type === 'creative.lens_dof';
    const isLighting = node.type === 'creative.lighting_environment';
    const isColor = node.type === 'creative.color_grading';
    const isFraming = node.type === 'creative.composition_framing';
    const isActing = node.type === 'creative.acting_emotion';
    const isFormat = node.type === 'creative.format_specs';

    return (
        <div className="flow-node-content-body">
            {/* ─── Camera Control ─── */}
            {isCamera && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Camera size={11} className="text-teal-600" />
                            <span>Camera Angle</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.angle || 'Low Angle Hero Shot'}
                            onChange={(e) => onConfigChange('angle', e.target.value)}
                        >
                            <option value="Low Angle Hero Shot">Low Angle Hero Shot</option>
                            <option value="Eye Level Direct">Eye Level Direct</option>
                            <option value="High Angle Birds-Eye">High Angle Birds-Eye</option>
                            <option value="Dutch Tilt Dynamic">Dutch Tilt Dynamic</option>
                            <option value="Over-the-Shoulder OTS">Over-the-Shoulder OTS</option>
                            <option value="Worm-Eye Ground Level">Worm-Eye Ground Level</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Camera Motion Trajectory</label>
                        <select
                            className="flow-select"
                            value={config.movement || 'Slow Orbiting Push-In'}
                            onChange={(e) => onConfigChange('movement', e.target.value)}
                        >
                            <option value="Slow Orbiting Push-In">Slow Orbiting Push-In</option>
                            <option value="Dolly Forward Steady">Dolly Forward Steady</option>
                            <option value="Tracking Lateral Truck">Tracking Lateral Truck</option>
                            <option value="Pedestal Crane Rise">Pedestal Crane Rise</option>
                            <option value="Handheld Shaky-Cam">Handheld Shaky-Cam</option>
                            <option value="Static Tripod Lock">Static Tripod Lock</option>
                        </select>
                    </div>
                </>
            )}

            {/* ─── Lens & Depth of Field ─── */}
            {isLens && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">Focal Length</label>
                        <select
                            className="flow-select"
                            value={config.focalLength || '50mm Prime'}
                            onChange={(e) => onConfigChange('focalLength', e.target.value)}
                        >
                            <option value="18mm Ultra-Wide">18mm Ultra-Wide</option>
                            <option value="24mm Wide Cinematic">24mm Wide Cinematic</option>
                            <option value="35mm Street / Narrative">35mm Street / Narrative</option>
                            <option value="50mm Prime Natural">50mm Prime Natural</option>
                            <option value="85mm Portrait Telephoto">85mm Portrait Telephoto</option>
                            <option value="135mm Telephoto Compression">135mm Telephoto Compression</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Aperture & Bokeh</label>
                        <select
                            className="flow-select"
                            value={config.aperture || 'f/1.8 Shallow Bokeh'}
                            onChange={(e) => onConfigChange('aperture', e.target.value)}
                        >
                            <option value="f/1.2 Extreme Dreamy Bokeh">f/1.2 Extreme Dreamy Bokeh</option>
                            <option value="f/1.8 Shallow Bokeh">f/1.8 Shallow Bokeh</option>
                            <option value="f/2.8 Moderate Focus Falloff">f/2.8 Moderate Focus Falloff</option>
                            <option value="f/5.6 Deep Environmental Focus">f/5.6 Deep Environmental Focus</option>
                            <option value="f/11 Infinite Sharpness">f/11 Infinite Sharpness</option>
                        </select>
                    </div>
                </>
            )}

            {/* ─── Lighting & Environment ─── */}
            {isLighting && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Sun size={11} className="text-amber-500" />
                            <span>Lighting Atmosphere</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.lightingScheme || 'Neon Rim Volumetric Haze'}
                            onChange={(e) => onConfigChange('lightingScheme', e.target.value)}
                        >
                            <option value="Neon Rim Volumetric Haze">Neon Rim Volumetric Haze</option>
                            <option value="Golden Hour Backlit">Golden Hour Backlit</option>
                            <option value="High-Contrast Chiaroscuro Noir">High-Contrast Chiaroscuro Noir</option>
                            <option value="Studio Softbox Commercial">Studio Softbox Commercial</option>
                            <option value="Overcast Diffused Soft">Overcast Diffused Soft</option>
                            <option value="Harsh Direct Midday Sun">Harsh Direct Midday Sun</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Time of Day & Weather</label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.timeOfDay || 'Blue Hour Dusk'}
                            placeholder="e.g. Midnight Cyber Storm, Foggy Sunrise"
                            onChange={(e) => onConfigChange('timeOfDay', e.target.value)}
                        />
                    </div>
                </>
            )}

            {/* ─── Color Grading & LUT ─── */}
            {isColor && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Palette size={11} className="text-orange-500" />
                            <span>Cinematic LUT Preset</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.lutPreset || 'Teal & Orange Blockbuster'}
                            onChange={(e) => onConfigChange('lutPreset', e.target.value)}
                        >
                            <option value="Teal & Orange Blockbuster">Teal & Orange Blockbuster</option>
                            <option value="Kodak 5219 Warm 35mm">Kodak 5219 Warm 35mm</option>
                            <option value="Fuji Eterna Muted Green">Fuji Eterna Muted Green</option>
                            <option value="Bleach Bypass Gritty War">Bleach Bypass Gritty War</option>
                            <option value="Monochrome High-Contrast Silver">Monochrome High-Contrast Silver</option>
                            <option value="Vibrant Technicolor Vintage">Vibrant Technicolor Vintage</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <div className="flow-node-slider-header">
                            <span className="flow-field-label">Saturation Multiplier</span>
                            <span className="flow-node-slider-val">{config.saturation ?? 1.05}x</span>
                        </div>
                        <input
                            type="range"
                            min="0.5"
                            max="2.0"
                            step="0.05"
                            value={config.saturation ?? 1.05}
                            onChange={(e) => onConfigChange('saturation', parseFloat(e.target.value))}
                            className="flow-slider"
                        />
                    </div>
                </>
            )}

            {/* ─── Composition & Framing ─── */}
            {isFraming && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Maximize2 size={11} className="text-cyan-600" />
                            <span>Framing Principle</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.framing || 'Rule of Thirds Cinematic'}
                            onChange={(e) => onConfigChange('framing', e.target.value)}
                        >
                            <option value="Rule of Thirds Cinematic">Rule of Thirds Cinematic</option>
                            <option value="Center Symmetric Hero">Center Symmetric Hero</option>
                            <option value="Golden Ratio Spiral">Golden Ratio Spiral</option>
                            <option value="Extreme Low Horizon Wide">Extreme Low Horizon Wide</option>
                            <option value="Intimate Macro Close-up">Intimate Macro Close-up</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Shot Distance</label>
                        <select
                            className="flow-select"
                            value={config.distance || 'Medium Close-Up'}
                            onChange={(e) => onConfigChange('distance', e.target.value)}
                        >
                            <option value="Extreme Wide Shot (EWS)">Extreme Wide Shot (EWS)</option>
                            <option value="Wide Establishing Shot (WS)">Wide Establishing Shot (WS)</option>
                            <option value="Medium Full Shot (MFS)">Medium Full Shot (MFS)</option>
                            <option value="Medium Close-Up (MCU)">Medium Close-Up (MCU)</option>
                            <option value="Extreme Close-Up (ECU)">Extreme Close-Up (ECU)</option>
                        </select>
                    </div>
                </>
            )}

            {/* ─── Acting & Emotion ─── */}
            {isActing && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Smile size={11} className="text-rose-500" />
                            <span>Emotional Directives</span>
                        </label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.emotion || 'Intense Resolute Focus'}
                            placeholder="e.g. Stunned awe, Subtle smirk, Melancholic grief"
                            onChange={(e) => onConfigChange('emotion', e.target.value)}
                        />
                    </div>

                    <div className="flow-field-group">
                        <div className="flow-node-slider-header">
                            <span className="flow-field-label">Emotion Intensity</span>
                            <span className="flow-node-slider-val">{Math.round((config.intensity ?? 0.85) * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min="0.1"
                            max="1.0"
                            step="0.05"
                            value={config.intensity ?? 0.85}
                            onChange={(e) => onConfigChange('intensity', parseFloat(e.target.value))}
                            className="flow-slider"
                        />
                    </div>
                </>
            )}

            {/* ─── Format Specs ─── */}
            {isFormat && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Sliders size={11} className="text-indigo-500" />
                            <span>Master Aspect Ratio</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.aspectRatio || '16:9'}
                            onChange={(e) => onConfigChange('aspectRatio', e.target.value)}
                        >
                            <option value="16:9">16:9 Landscape (Cinema / YouTube)</option>
                            <option value="9:16">9:16 Vertical (TikTok / Reels / Shorts)</option>
                            <option value="21:9">21:9 Ultra-Wide Anamorphic</option>
                            <option value="1:1">1:1 Square (Instagram Grid)</option>
                            <option value="4:5">4:5 Portrait Social</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Target Framerate (FPS)</label>
                        <select
                            className="flow-select"
                            value={config.fps || 24}
                            onChange={(e) => onConfigChange('fps', parseInt(e.target.value, 10))}
                        >
                            <option value={24}>24 FPS (Hollywood Standard)</option>
                            <option value={30}>30 FPS (Broadcast / Web)</option>
                            <option value={60}>60 FPS (Ultra-Smooth Motion)</option>
                        </select>
                    </div>
                </>
            )}
        </div>
    );
}
