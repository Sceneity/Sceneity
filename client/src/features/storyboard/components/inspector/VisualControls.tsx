import React from 'react';
import { Sparkles, Palette, Clapperboard, Video } from 'lucide-react';
import { CREATIVE_PRESETS, MOOD_PRESETS } from '../../constants/storyboardConstants';
import './VisualControls.css';

export default function VisualControls({ shot, onUpdateShot, onComposePrompt }: any) {
    const handleApplyPreset = (presetId: any) => {
        const preset = CREATIVE_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;

        const updates = {
            stylePreset: preset.id,
            cameraAngle: preset.camera?.angle || shot.camera_angle,
            movement: preset.camera?.movement || shot.movement,
            focalLength: preset.camera?.lens || shot.focal_length,
            shotType: preset.camera?.shotType || shot.shot_type,
            lighting: preset.lighting?.setup || shot.lighting,
            composition: preset.composition || shot.composition
        };
        onUpdateShot(shot.id, updates);
    };

    const handleAutoCompose = () => {
        const parts = [];
        
        // 1. Core Optics
        const typeStr = shot.shot_type ? shot.shot_type.replace(/_/g, ' ') : '';
        if (typeStr) parts.push(`${typeStr} shot`);
        if (shot.camera_angle) parts.push(`${shot.camera_angle.replace(/_/g, ' ')} angle`);
        if (shot.focal_length) parts.push(`shot on ${shot.focal_length} lens`);
        
        // 2. Action / Subject
        parts.push(shot.title || 'cinematic scene');
        
        // 3. Lighting & Environment
        if (shot.lighting) parts.push(`${shot.lighting.replace(/_/g, ' ')} lighting`);
        if (shot.weather) parts.push(`${shot.weather.replace(/_/g, ' ')} weather`);
        if (shot.time_of_day) parts.push(`${shot.time_of_day.replace(/_/g, ' ')} time`);
        
        // 4. Style & Composition
        if (shot.composition) parts.push(`${shot.composition.replace(/_/g, ' ')} composition`);
        if (shot.metadata?.mood) parts.push(`${shot.metadata.mood} atmosphere`);
        if (shot.style_preset) parts.push(`${shot.style_preset.replace(/_/g, ' ')} aesthetic`);
        if (shot.metadata?.cameraBody) parts.push(`shot on ${shot.metadata.cameraBody.replace(/_/g, ' ')}`);
        
        parts.push('8k resolution, photorealistic, cinematic lighting, masterpiece');
        
        const generatedPrompt = parts.map(p => p.trim()).filter(Boolean).join(', ');
        
        onUpdateShot(shot.id, { visualPrompt: generatedPrompt });
    };

    return (
        <div className="visual-controls-container">
            {/* Creative Preset Selector */}
            <div className="visual-field-group">
                <label className="visual-label">
                    <Palette size={12} style={{ color: '#106876' }} />
                    <span>Creative Preset</span>
                </label>
                <select
                    value={shot.style_preset || 'cinematic'}
                    onChange={(e) => handleApplyPreset(e.target.value)}
                    className="visual-select"
                >
                    {CREATIVE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                </select>
            </div>

            {/* Mood / Emotional Tone Selector */}
            <div className="visual-field-group">
                <label className="visual-label">
                    <Clapperboard size={12} style={{ color: '#106876' }} />
                    <span>Cinematic Mood</span>
                </label>
                <select
                    value={shot.metadata?.mood || 'tense'}
                    onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), mood: e.target.value } })}
                    className="visual-select"
                >
                    {MOOD_PRESETS.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                </select>
            </div>

            {/* Visual Prompt Input */}
            <div className="visual-field-group">
                <div className="visual-field-header">
                    <label className="visual-label">Visual Frame Prompt</label>
                    <button
                        type="button"
                        onClick={handleAutoCompose}
                        className="visual-auto-compose-btn"
                    >
                        <Sparkles size={10} />
                        <span>Auto-Compose</span>
                    </button>
                </div>
                <textarea
                    rows={4}
                    value={shot.visual_prompt || ''}
                    onChange={(e) => onUpdateShot(shot.id, { visualPrompt: e.target.value })}
                    placeholder="Describe scene action, environment, atmosphere, character appearance..."
                    className="visual-prompt-textarea"
                />
            </div>

            {/* Motion Prompt for Image-to-Video Generation */}
            <div className="visual-field-group">
                <div className="visual-field-header">
                    <label className="visual-label">
                        <Video size={11} style={{ color: '#106876' }} />
                        <span>Motion Prompt (Image-to-Video)</span>
                    </label>
                </div>
                <textarea
                    rows={2}
                    value={shot.metadata?.motionPrompt || ''}
                    onChange={(e) => onUpdateShot(shot.id, { metadata: { ...(shot.metadata || {}), motionPrompt: e.target.value } })}
                    placeholder="e.g. Slow dolly-in toward character, subtle head turn, realistic rain falling in foreground, controlled cinematic motion..."
                    className="visual-prompt-textarea"
                />
            </div>

            {/* Negative Prompt */}
            <div className="visual-field-group">
                <label className="visual-label">Negative Prompt (Avoid)</label>
                <input
                    type="text"
                    value={shot.negative_prompt || ''}
                    onChange={(e) => onUpdateShot(shot.id, { negativePrompt: e.target.value })}
                    placeholder="blurry, distorted, extra limbs, bad anatomy"
                    className="visual-input"
                />
            </div>

            {/* Shot Duration */}
            <div className="visual-field-group">
                <label className="visual-label">Duration (Seconds)</label>
                <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="60"
                    value={shot.duration || 3.0}
                    onChange={(e) => onUpdateShot(shot.id, { duration: parseFloat(e.target.value) || 3.0 })}
                    className="visual-input visual-duration-input"
                />
            </div>
        </div>
    );
}
