import React, { useState, useEffect } from 'react';
import {
    X,
    Save,
    Film,
    MapPin,
    Clock,
    CloudRain,
    Smile,
    BookOpen,
    Sliders,
    Palette,
    Sun,
    Users,
    Package,
    Volume2,
    Sparkles
} from 'lucide-react';
import {
    TIME_OF_DAY_PRESETS,
    WEATHER_PRESETS,
    MOOD_PRESETS,
    LIGHTING_SETUPS_FULL
} from '../../constants/storyboardConstants';
import './SceneDetailsDialog.css';

export default function SceneDetailsDialog({
    isOpen,
    onClose,
    scene,
    onUpdateScene
}: any) {
    const [title, setTitle] = useState('');
    const [sceneNumber, setSceneNumber] = useState(1);
    const [intExt, setIntExt] = useState('INT');
    const [location, setLocation] = useState('');
    const [timeOfDay, setTimeOfDay] = useState('night');
    const [weather, setWeather] = useState('rain');
    const [emotionalTone, setEmotionalTone] = useState('tense');
    const [storyPurpose, setStoryPurpose] = useState('');
    const [duration, setDuration] = useState(45.0);

    // Extended Scene Controls
    const [visualStyle, setVisualStyle] = useState('cinematic');
    const [colorPalette, setColorPalette] = useState('teal_orange');
    const [lightingStyle, setLightingStyle] = useState('low_key_dramatic');
    const [characters, setCharacters] = useState('Alex, Detective Ray');
    const [props, setProps] = useState('Desk lamp, Locked drawer, Manila dossier, Glass tumbler');
    const [ambience, setAmbience] = useState('Rain drumming on window, distant city sirens, low clock ticking');
    const [shotDensity, setShotDensity] = useState(6); // shots per minute

    useEffect(() => {
        if (scene) {
            setTitle(scene.description || `Scene ${scene.scene_number || 1}`);
            setSceneNumber(scene.scene_number || 1);
            setIntExt(scene.int_ext || (scene.environment === 'interior' ? 'INT' : scene.environment === 'exterior' ? 'EXT' : 'INT'));
            setLocation(scene.location || scene.location_name || 'Detective Office');
            setTimeOfDay(scene.time_of_day || 'night');
            setWeather(scene.weather || 'rain');
            setEmotionalTone(scene.emotional_tone || scene.emotionalBeat || 'tense');
            setStoryPurpose(scene.story_purpose || scene.objective || '');
            setDuration(parseFloat(scene.duration) || 45.0);
            setVisualStyle(scene.visual_style || 'cinematic');
            setColorPalette(scene.color_palette || 'teal_orange');
            setLightingStyle(scene.lighting_style || 'low_key_dramatic');
            setCharacters(scene.characters_text || (Array.isArray(scene.characters) ? scene.characters.map( (c: any) => c.name || c).join(', ') : 'Alex, Detective Ray'));
            setProps(scene.props_text || (Array.isArray(scene.props) ? scene.props.map( (p: any) => p.name || p).join(', ') : 'Desk lamp, Locked drawer, Manila dossier'));
            setAmbience(scene.ambience || 'Rain drumming on window, low clock ticking');
            setShotDensity(scene.shot_density || 6);
        }
    }, [scene]);

    if (!isOpen || !scene) return null;

    const calculatedShotsTarget = Math.max(3, Math.round((parseFloat(String(duration)) / 60) * shotDensity));

    const handleSave = () => {
        onUpdateScene(scene.id, {
            description: title.trim(),
            scene_number: parseInt(String(sceneNumber), 10) || scene.scene_number,
            int_ext: intExt,
            location: location.trim(),
            time_of_day: timeOfDay,
            weather: weather,
            emotional_tone: emotionalTone,
            emotionalBeat: emotionalTone,
            story_purpose: storyPurpose.trim(),
            objective: storyPurpose.trim(),
            duration: parseFloat(String(duration)) || 45.0,
            visual_style: visualStyle,
            color_palette: colorPalette,
            lighting_style: lightingStyle,
            characters_text: characters.trim(),
            props_text: props.trim(),
            ambience: ambience.trim(),
            shot_density: shotDensity,
            target_shot_count: calculatedShotsTarget
        });
        onClose();
    };

    return (
        <div className="scene-details-overlay">
            <div className="scene-details-modal">
                {/* Header */}
                <div className="scene-details-header">
                    <div className="scene-details-header-left">
                        <Film size={17} style={{ color: '#0284c7' }} />
                        <div>
                            <h3 className="scene-details-title">Scene Director Controls</h3>
                            <span className="scene-details-subtitle">
                                Configure scene environment, cinematic look, characters & shot density
                            </span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="scene-details-close-btn"
                        aria-label="Close"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="scene-details-body custom-scrollbar">
                    {/* Scene Number & Title */}
                    <div className="scene-form-row">
                        <div className="scene-form-field" style={{ flex: '0 0 90px' }}>
                            <label className="scene-field-label">Scene #</label>
                            <input
                                type="number"
                                min={1}
                                value={sceneNumber}
                                onChange={(e) => setSceneNumber(Number(e.target.value) || 1)}
                                className="scene-field-input"
                            />
                        </div>
                        <div className="scene-form-field" style={{ flex: 1 }}>
                            <label className="scene-field-label">Scene Slug / Heading</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="INT. DETECTIVE OFFICE — NIGHT"
                                className="scene-field-input font-mono"
                            />
                        </div>
                    </div>

                    {/* INT / EXT & Location */}
                    <div className="scene-form-row">
                        <div className="scene-form-field" style={{ flex: '0 0 140px' }}>
                            <label className="scene-field-label">Environment</label>
                            <div className="scene-intext-toggle">
                                {['INT', 'EXT', 'INT/EXT'].map((opt) => (
                                    <button
                                        key={opt}
                                        type="button"
                                        onClick={() => setIntExt(opt)}
                                        className={`intext-btn ${intExt === opt ? 'active' : ''}`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="scene-form-field" style={{ flex: 1 }}>
                            <label className="scene-field-label">
                                <MapPin size={11} style={{ color: '#0284c7' }} />
                                <span>Location Name</span>
                            </label>
                            <input
                                type="text"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="Detective Office"
                                className="scene-field-input"
                            />
                        </div>
                    </div>

                    {/* Time, Weather & Mood */}
                    <div className="scene-form-row">
                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Clock size={11} style={{ color: '#0284c7' }} />
                                <span>Time of Day</span>
                            </label>
                            <select
                                value={timeOfDay}
                                onChange={(e) => setTimeOfDay(e.target.value)}
                                className="scene-field-select"
                            >
                                {TIME_OF_DAY_PRESETS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <CloudRain size={11} style={{ color: '#0284c7' }} />
                                <span>Weather</span>
                            </label>
                            <select
                                value={weather}
                                onChange={(e) => setWeather(e.target.value)}
                                className="scene-field-select"
                            >
                                {WEATHER_PRESETS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Smile size={11} style={{ color: '#0284c7' }} />
                                <span>Scene Mood</span>
                            </label>
                            <select
                                value={emotionalTone}
                                onChange={(e) => setEmotionalTone(e.target.value)}
                                className="scene-field-select"
                            >
                                {MOOD_PRESETS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Visual Look & Lighting */}
                    <div className="scene-form-row">
                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Palette size={11} style={{ color: '#0284c7' }} />
                                <span>Visual Style</span>
                            </label>
                            <select
                                value={visualStyle}
                                onChange={(e) => setVisualStyle(e.target.value)}
                                className="scene-field-select"
                            >
                                <option value="cinematic">Cinematic 35mm Realism</option>
                                <option value="neo_noir">Neo-Noir High Contrast</option>
                                <option value="sci_fi">Sci-Fi Anamorphic</option>
                                <option value="retro">Vintage 70s Kodak 5247</option>
                                <option value="anime">Anime Feature Film</option>
                            </select>
                        </div>

                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Palette size={11} style={{ color: '#0284c7' }} />
                                <span>Color Palette</span>
                            </label>
                            <select
                                value={colorPalette}
                                onChange={(e) => setColorPalette(e.target.value)}
                                className="scene-field-select"
                            >
                                <option value="teal_orange">Teal & Warm Orange (Cinematic)</option>
                                <option value="amber_shadow">Amber Practicals & Deep Shadow</option>
                                <option value="neon_cyber">Cyberpunk Neon Cyan & Magenta</option>
                                <option value="monochrome">Classic Chiaroscuro Monochrome</option>
                                <option value="desaturated_grit">Desaturated Bleach Bypass</option>
                            </select>
                        </div>

                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Sun size={11} style={{ color: '#0284c7' }} />
                                <span>Lighting Style</span>
                            </label>
                            <select
                                value={lightingStyle}
                                onChange={(e) => setLightingStyle(e.target.value)}
                                className="scene-field-select"
                            >
                                {LIGHTING_SETUPS_FULL.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Characters & Props */}
                    <div className="scene-form-row">
                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Users size={11} style={{ color: '#0284c7' }} />
                                <span>Characters Present</span>
                            </label>
                            <input
                                type="text"
                                value={characters}
                                onChange={(e) => setCharacters(e.target.value)}
                                placeholder="Alex, Detective Ray"
                                className="scene-field-input"
                            />
                        </div>

                        <div className="scene-form-field">
                            <label className="scene-field-label">
                                <Package size={11} style={{ color: '#0284c7' }} />
                                <span>Key Scene Props</span>
                            </label>
                            <input
                                type="text"
                                value={props}
                                onChange={(e) => setProps(e.target.value)}
                                placeholder="Desk lamp, Locked drawer, Manila dossier"
                                className="scene-field-input"
                            />
                        </div>
                    </div>

                    {/* Ambience & Audio */}
                    <div className="scene-form-field">
                        <label className="scene-field-label">
                            <Volume2 size={11} style={{ color: '#0284c7' }} />
                            <span>Audio Ambience & Cues</span>
                        </label>
                        <input
                            type="text"
                            value={ambience}
                            onChange={(e) => setAmbience(e.target.value)}
                            placeholder="Rain drumming on window, distant city sirens, low clock ticking"
                            className="scene-field-input"
                        />
                    </div>

                    {/* Shot Density & Scene Pacing */}
                    <div className="scene-density-card">
                        <div className="density-header-row">
                            <div className="density-title-wrap">
                                <Sliders size={13} style={{ color: '#0284c7' }} />
                                <span className="density-card-title">Shot Density & Cinematic Pacing</span>
                            </div>
                            <span className="density-badge">
                                {shotDensity} shots/min • AI estimates ~{calculatedShotsTarget} shots
                            </span>
                        </div>

                        <div className="scene-form-row align-center" style={{ marginTop: 8 }}>
                            <div className="scene-form-field" style={{ flex: '0 0 130px' }}>
                                <label className="scene-field-label">Scene Duration (s)</label>
                                <input
                                    type="number"
                                    min={5}
                                    max={600}
                                    step={5}
                                    value={duration}
                                    onChange={(e) => setDuration(parseFloat(e.target.value) || 30)}
                                    className="scene-field-input font-mono"
                                />
                            </div>

                            <div className="scene-form-field" style={{ flex: 1 }}>
                                <div className="density-slider-labels">
                                    <span>Low (3/min)</span>
                                    <span style={{ color: '#0284c7', fontWeight: 700 }}>● {shotDensity} shots/min</span>
                                    <span>High (12/min)</span>
                                </div>
                                <input
                                    type="range"
                                    min={3}
                                    max={12}
                                    step={1}
                                    value={shotDensity}
                                    onChange={(e) => setShotDensity(parseInt(e.target.value, 10))}
                                    className="density-range-input"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Story Purpose & Narrative Goal */}
                    <div className="scene-form-field">
                        <label className="scene-field-label">
                            <BookOpen size={11} style={{ color: '#0284c7' }} />
                            <span>Story Purpose / Narrative Goal</span>
                        </label>
                        <textarea
                            rows={2}
                            value={storyPurpose}
                            onChange={(e) => setStoryPurpose(e.target.value)}
                            placeholder="Detective enters the dark office to retrieve incriminating photographs before the syndicate arrives."
                            className="scene-field-textarea"
                        />
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="scene-details-footer">
                    <button
                        type="button"
                        onClick={onClose}
                        className="storyboard-btn storyboard-btn-ghost"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className="storyboard-btn storyboard-btn-primary"
                    >
                        <Save size={13} />
                        <span>Save Scene Controls</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
