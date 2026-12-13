import React, { useState } from 'react';
import {
    Play,
    Plus,
    SlidersHorizontal,
    Copy,
    Trash2,
    Clock,
    Users,
    MapPin,
    CloudRain,
    Sun,
    Sparkles,
    Check
} from 'lucide-react';
import './SceneHeader.css';

export default function SceneHeader({
    scene,
    sceneIndex = 0,
    onPlayScene,
    onAddShot,
    onUpdateScene,
    onDeleteScene,
    onDuplicateScene,
    onOpenDetails,
    onOpenActionBuilder
}: any) {
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState(scene?.description || `Scene ${scene?.scene_number || (sceneIndex + 1)}`);

    const shots = scene?.shots || [];
    const totalDurationSeconds = shots.reduce((sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3), 0);
    const mins = Math.floor(totalDurationSeconds / 60);
    const secs = Math.floor(totalDurationSeconds % 60);
    const durationFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const sceneNum = String(scene?.scene_number || (sceneIndex + 1)).padStart(2, '0');
    const intExt = scene?.int_ext || (scene?.environment === 'interior' ? 'INT.' : scene?.environment === 'exterior' ? 'EXT.' : 'INT.');
    const locationName = (scene?.location || 'DETECTIVE OFFICE').toUpperCase();
    const timeOfDay = (scene?.time_of_day || 'NIGHT').toUpperCase();

    // Slugline e.g. "INT. DETECTIVE OFFICE — NIGHT"
    const slugline = `${intExt} ${locationName} — ${timeOfDay}`;

    const charactersList = Array.isArray(scene?.characters)
        ? scene.characters.map((c: any) => (typeof c === 'string' ? c : c.name)).join(', ')
        : (scene?.characters || 'Alex, Detective Ray');

    const mood = scene?.emotional_tone || scene?.mood || 'Suspenseful';
    const weather = scene?.weather || 'Rain';
    const lighting = scene?.lighting_setup || scene?.lighting || 'Low-key / warm practicals';

    const handleSaveTitle = () => {
        setIsEditingTitle(false);
        if (titleInput.trim() && titleInput !== scene?.description) {
            onUpdateScene?.(scene.id, { description: titleInput.trim() });
        }
    };

    return (
        <header className="storyboard-scene-banner">
            {/* ─── Top Row: Slugline / Title & Quick Actions ─── */}
            <div className="scene-banner-top-row">
                <div className="scene-banner-identity">
                    <span className="scene-banner-badge">
                        SCENE {sceneNum}
                    </span>

                    {isEditingTitle ? (
                        <div className="scene-banner-title-edit">
                            <input
                                type="text"
                                value={titleInput}
                                onChange={(e) => setTitleInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                                onBlur={handleSaveTitle}
                                autoFocus
                                className="scene-banner-input"
                            />
                            <button
                                type="button"
                                onClick={handleSaveTitle}
                                className="scene-banner-save-btn"
                            >
                                <Check size={12} />
                            </button>
                        </div>
                    ) : (
                        <h2
                            className="scene-banner-slugline"
                            onClick={() => setIsEditingTitle(true)}
                            title="Click to rename scene"
                        >
                            <span>{scene?.description ? `${slugline} • ${scene.description}` : slugline}</span>
                        </h2>
                    )}
                </div>

                <div className="scene-banner-actions">
                    <button
                        type="button"
                        onClick={() => onPlayScene?.(scene)}
                        className="scene-banner-btn primary"
                        title={`Play Full Scene Sequence (${shots.length} shots • ${durationFormatted})`}
                        disabled={shots.length === 0}
                    >
                        <Play size={11} fill="currentColor" />
                        <span>Play Scene</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onOpenActionBuilder?.(scene)}
                        className="scene-banner-btn secondary"
                        title="Choreograph Action Set-Piece or Hollywood Coverage"
                    >
                        <Sparkles size={11} style={{ color: '#f59e0b' }} />
                        <span>Action & Coverage</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onAddShot?.(scene.id)}
                        className="scene-banner-btn secondary"
                        title="Add Shot to this Scene"
                    >
                        <Plus size={12} />
                        <span>Add Shot</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onOpenDetails?.(scene)}
                        className="scene-banner-icon-btn"
                        title="Scene Narrative Parameters"
                    >
                        <SlidersHorizontal size={12} />
                    </button>

                    <button
                        type="button"
                        onClick={() => onDuplicateScene?.(scene.id)}
                        className="scene-banner-icon-btn"
                        title="Duplicate Scene & Shots"
                    >
                        <Copy size={12} />
                    </button>

                    <button
                        type="button"
                        onClick={() => onDeleteScene?.(scene.id)}
                        className="scene-banner-icon-btn delete"
                        title="Delete Scene"
                    >
                        <Trash2 size={12} />
                    </button>
                </div>
            </div>

            {/* ─── Compact Production Header Metadata ─── */}
            <div className="scene-banner-meta-grid">
                <div className="scene-meta-field">
                    <span className="scene-meta-label">Time:</span>
                    <span className="scene-meta-value highlight">
                        <Clock size={11} style={{ opacity: 0.8 }} />
                        <span>{durationFormatted} ({shots.length} {shots.length === 1 ? 'shot' : 'shots'})</span>
                    </span>
                </div>

                {scene?.location && (
                    <div className="scene-meta-field">
                        <span className="scene-meta-label">Location:</span>
                        <span className="scene-meta-value" title={scene.location}>
                            <MapPin size={11} style={{ opacity: 0.7 }} />
                            <span>{scene.location}</span>
                        </span>
                    </div>
                )}

                {charactersList && (
                    <div className="scene-meta-field">
                        <span className="scene-meta-label">Cast:</span>
                        <span className="scene-meta-value" title={charactersList}>
                            <Users size={11} style={{ opacity: 0.7 }} />
                            <span>{charactersList}</span>
                        </span>
                    </div>
                )}

                <div className="scene-meta-field">
                    <span className="scene-meta-label">Mood:</span>
                    <span className="scene-meta-value">
                        <Sparkles size={11} style={{ opacity: 0.7 }} />
                        <span>{mood}</span>
                    </span>
                </div>

                <div className="scene-meta-field">
                    <span className="scene-meta-label">Atmosphere:</span>
                    <span className="scene-meta-value">
                        <Sun size={11} style={{ opacity: 0.7 }} />
                        <span>{lighting}</span>
                    </span>
                </div>
            </div>
        </header>
    );
}
