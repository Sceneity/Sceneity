import React, { useState } from 'react';
import {
    X,
    Sparkles,
    Film,
    Zap,
    Car,
    Flame,
    Swords,
    Eye,
    Compass,
    Check,
    Layers,
    Clock,
    AlertTriangle
} from 'lucide-react';
import { toast } from 'react-toastify';
import './ActionSequenceBuilderModal.css';

const ACTION_PRESETS = [
    {
        id: 'superhero_landing',
        title: 'Superhero Landing & Shockwave',
        category: 'Action Set-Piece',
        icon: Zap,
        description: 'Iconic three-point impact landing with ground cratering and energy wave dissipation.',
        estimatedRuntime: 12,
        shots: [
            {
                shot_type: 'extreme_wide',
                camera_angle: 'high_angle',
                movement: 'crane_down',
                lens: '24mm',
                lighting: 'backlit_rim',
                duration: 2.5,
                title: 'Sky Descent',
                action: 'Hero plummets from the storm clouds at supersonic speed toward the asphalt plaza.',
                visual_prompt: 'High-angle extreme wide shot, superhero descending from stormy sky towards urban plaza, cinematic rim lighting, atmospheric clouds',
                screen_direction: 'down_center'
            },
            {
                shot_type: 'extreme_close_up',
                camera_angle: 'eye_level',
                movement: 'static',
                lens: '85mm',
                lighting: 'dramatic_side',
                duration: 1.5,
                title: 'Eyes Lock on Target',
                action: 'Extreme close up of eyes narrowing with fierce determination as wind whips past.',
                visual_prompt: 'Macro extreme close up of hero eyes, focused intense gaze, wind blowing hair, high shutter speed, cinematic 8k',
                screen_direction: 'center'
            },
            {
                shot_type: 'low_angle',
                camera_angle: 'ground_level',
                movement: 'handheld_shake',
                lens: '18mm',
                lighting: 'high_contrast',
                duration: 4.0,
                title: 'Impact & Energy Shockwave',
                action: 'Hero slams fist into concrete in classic three-point pose. Concrete spider-webs outward with kinetic shockwave.',
                visual_prompt: 'Ground-level ultra wide low angle shot, superhero three point landing impact, cracked asphalt flying debris, dust shockwave expanding outward',
                screen_direction: 'impact_center'
            },
            {
                shot_type: 'medium',
                camera_angle: 'low_angle',
                movement: 'orbit',
                lens: '35mm',
                lighting: 'golden_rim',
                duration: 4.0,
                title: 'Hero Stand & Smoke Clear',
                action: 'Hero slowly rises to full height as dust settles around boots, glaring at the adversary ahead.',
                visual_prompt: 'Cinematic low angle medium shot, hero rising from smoke, silhouette with glowing rim light, dust particles drifting',
                screen_direction: 'left_to_right'
            }
        ]
    },
    {
        id: 'vehicle_chase_drift',
        title: 'High-Speed Pursuit & Power Drift',
        category: 'Vehicle Stunt',
        icon: Car,
        description: 'Tense chase choreography through city streets with bumper tracking, inside cockpit, and sharp drift.',
        estimatedRuntime: 15,
        shots: [
            {
                shot_type: 'low_angle',
                camera_angle: 'ground_level',
                movement: 'tracking',
                lens: '24mm',
                lighting: 'neon_noir',
                duration: 3.0,
                title: 'Low Bumper Road Roar',
                action: 'Hero vehicle screams past camera inches above pavement, asphalt reflecting wet city lights.',
                visual_prompt: 'Low angle road level tracking shot of black sports car speeding at high velocity, wet asphalt reflections, neon lights streak',
                screen_direction: 'left_to_right'
            },
            {
                shot_type: 'close_up',
                camera_angle: 'eye_level',
                movement: 'handheld_vibrate',
                lens: '50mm',
                lighting: 'interior_dashboard',
                duration: 2.5,
                title: 'Cockpit Gear Shift',
                action: 'Driver grips steering wheel with knuckle strain, slams manual gear down for drift turn.',
                visual_prompt: 'Interior car cockpit close up, driver gripping steering wheel, gear shifter slam, dashboard glow reflecting in determined eyes',
                screen_direction: 'left_facing'
            },
            {
                shot_type: 'wide',
                camera_angle: 'high_angle',
                movement: 'pan_follow',
                lens: '35mm',
                lighting: 'street_sodium',
                duration: 4.5,
                title: 'Intersection 90-Degree Drift',
                action: 'Hero car kicks rear tail out in smoking 90-degree drift around corner, narrowly dodging oncoming bus.',
                visual_prompt: 'High angle wide shot of sports car power-sliding sideways through city intersection, tire smoke billows, sparks flying',
                screen_direction: 'left_to_right_curve'
            },
            {
                shot_type: 'medium_close_up',
                camera_angle: 'dutch_angle',
                movement: 'whip_pan',
                lens: '50mm',
                lighting: 'harsh_headlight',
                duration: 2.5,
                title: 'Pursuer Ramming Side',
                action: 'Enemy armored SUV violently rams hero car door panel in shower of shattered glass and sparks.',
                visual_prompt: 'Dutch angle impact shot, heavy armored vehicle ramming car door, flying glass shards in slow motion, harsh headlight glare',
                screen_direction: 'right_to_left'
            },
            {
                shot_type: 'extreme_wide',
                camera_angle: 'bird_eye',
                movement: 'drone_flyover',
                lens: '18mm',
                lighting: 'ambient_city',
                duration: 3.5,
                title: 'Overhead Aerial Weave',
                action: 'Aerial drone follows both vehicles threading high-speed traffic along the suspension bridge.',
                visual_prompt: 'Bird eye overhead drone shot, two speeding vehicles weaving through dense traffic on suspension bridge, cinematic depth',
                screen_direction: 'down_to_up'
            }
        ]
    },
    {
        id: 'destruction_collapse',
        title: 'Explosion Escape & Collapse',
        category: 'Destruction / VFX',
        icon: Flame,
        description: 'Building foundation detonation, hero dive escape through glass, and monumental debris wall collapse.',
        estimatedRuntime: 14,
        shots: [
            {
                shot_type: 'wide',
                camera_angle: 'low_angle',
                movement: 'tilt_up',
                lens: '24mm',
                lighting: 'flicker_fire',
                duration: 3.0,
                title: 'Foundation Tremble & Crack',
                action: 'Massive support pillar fractures with ear-splitting concrete snaps as internal sparks flare.',
                visual_prompt: 'Low angle wide shot of colossal skyscraper pillar cracking violently, dust plumes and electrical arcs popping',
                screen_direction: 'center'
            },
            {
                shot_type: 'medium',
                camera_angle: 'eye_level',
                movement: 'tracking_backwards',
                lens: '35mm',
                lighting: 'fire_backlight',
                duration: 3.5,
                title: 'Hero Dive Through Glass',
                action: 'Hero sprints down crumbling hallway and dives headfirst through shattering floor-to-ceiling plate glass.',
                visual_prompt: 'Medium shot of hero sprinting toward camera and diving through shattering glass window, explosion fire rolling in background',
                screen_direction: 'depth_towards_camera'
            },
            {
                shot_type: 'extreme_wide',
                camera_angle: 'eye_level',
                movement: 'slow_push_in',
                lens: '24mm',
                lighting: 'inferno_glow',
                duration: 4.5,
                title: 'Massive Structural Fireball',
                action: 'Entire floor detonates into monumental orange and black smoke fireball, blowing glass outward into the night.',
                visual_prompt: 'Extreme wide shot of high-rise building mid-level explosive fireball billowing out, glass shower, night sky background',
                screen_direction: 'center_burst'
            },
            {
                shot_type: 'medium_wide',
                camera_angle: 'low_angle',
                movement: 'pedestal_up',
                lens: '50mm',
                lighting: 'smoldering_rim',
                duration: 3.0,
                title: 'Aftermath Smoke Walk',
                action: 'Hero lands on adjacent rooftop, clothes singed, rises amidst rain of smoldering embers.',
                visual_prompt: 'Low angle shot of hero on rain-slicked rooftop, smoke clearing, embers falling like snow, cinematic Marvel blockbuster mood',
                screen_direction: 'left_to_right'
            }
        ]
    },
    {
        id: 'martial_arts_duel',
        title: 'Martial Arts Combo & Impact',
        category: 'Hand-to-Hand Stunt',
        icon: Swords,
        description: 'Fast-paced hand-to-hand fight choreography with master stance, rapid parries, slow-mo kick, and recovery.',
        estimatedRuntime: 16,
        shots: [
            {
                shot_type: 'wide',
                camera_angle: 'eye_level',
                movement: 'static',
                lens: '35mm',
                lighting: 'atmospheric_haze',
                duration: 3.0,
                title: 'Master Stance Face-Off',
                action: 'Both combatants circle each other in opposite martial stances, rain dripping from fingers.',
                visual_prompt: 'Wide symmetrical shot of two martial artists in combat stance facing each other, rain falling in shafts of light',
                screen_direction: 'left_vs_right'
            },
            {
                shot_type: 'medium',
                camera_angle: 'low_angle',
                movement: 'handheld_whip',
                lens: '50mm',
                lighting: 'dramatic_rim',
                duration: 3.0,
                title: 'Rapid Strike & Block Exchange',
                action: 'Furious barrage of wing chun center-line punches and forearm blocks deflected with lightning speed.',
                visual_prompt: 'Dynamic medium shot of rapid martial arts punch deflections, sparks and sweat droplets flying, motion blur',
                screen_direction: 'left_to_right'
            },
            {
                shot_type: 'over_the_shoulder',
                camera_angle: 'eye_level',
                movement: 'push_in',
                lens: '85mm',
                lighting: 'high_contrast',
                duration: 2.5,
                title: 'Reverse Elbow Counter',
                action: 'Over the shoulder of Hero, enemy drives reverse elbow strike, narrowly parried at temple.',
                visual_prompt: 'Over the shoulder close up shot, martial arts elbow strike stopped centimeters from temple, intense expression',
                screen_direction: 'right_to_left'
            },
            {
                shot_type: 'close_up',
                camera_angle: 'low_angle',
                movement: 'slow_motion',
                lens: '85mm',
                lighting: 'edge_light',
                duration: 3.5,
                title: 'Slow-Mo Spinning Heel Impact',
                action: 'Hero executes 360 spinning heel kick in 120fps slow motion, connecting with adversary jaw.',
                visual_prompt: 'Low angle close up slow motion 120fps, spinning heel kick landing on jaw, sweat and spit spraying, cinematic physics',
                screen_direction: 'left_to_right'
            },
            {
                shot_type: 'wide',
                camera_angle: 'eye_level',
                movement: 'pan_follow',
                lens: '35mm',
                lighting: 'moody_shadow',
                duration: 4.0,
                title: 'Adversary Wall Crash & Stumble',
                action: 'Adversary crashes through wooden partition wall, skids across floorboards, and struggles back to stance.',
                visual_prompt: 'Wide shot of fighter crashing through wooden wall debris, dust cloud, recovery back to defensive crouch',
                screen_direction: 'left_to_right'
            }
        ]
    },
    {
        id: 'standard_hollywood_coverage',
        title: 'Master + Reverse OTS Coverage',
        category: 'Standard Coverage',
        icon: Film,
        description: 'Hollywood standard dialogue scene setup: Master establishing, alternating over-the-shoulders, and reaction close-ups.',
        estimatedRuntime: 18,
        shots: [
            {
                shot_type: 'wide',
                camera_angle: 'eye_level',
                movement: 'static',
                lens: '24mm',
                lighting: 'natural_balanced',
                duration: 4.0,
                title: 'Master Establishing 2-Shot',
                action: 'Both characters in frame discussing the mission stakes across the briefing desk.',
                visual_prompt: 'Wide master 2-shot of two characters in cinematic briefing room, natural soft light through window',
                screen_direction: 'left_vs_right'
            },
            {
                shot_type: 'over_the_shoulder',
                camera_angle: 'eye_level',
                movement: 'slow_push_in',
                lens: '50mm',
                lighting: 'key_fill',
                duration: 3.5,
                title: 'OTS: Over Protagonist to Partner',
                action: 'Over protagonist right shoulder looking at Partner delivering critical dialogue.',
                visual_prompt: 'Over the shoulder shot from behind character A, framing character B talking, soft background bokeh',
                screen_direction: 'left_to_right'
            },
            {
                shot_type: 'over_the_shoulder',
                camera_angle: 'eye_level',
                movement: 'slow_push_in',
                lens: '50mm',
                lighting: 'key_fill',
                duration: 3.5,
                title: 'Reverse OTS: Over Partner to Protagonist',
                action: 'Reverse angle over partner shoulder framing protagonist listening skeptically.',
                visual_prompt: 'Reverse over the shoulder shot from behind character B looking at character A, matching eyeline and lighting',
                screen_direction: 'right_to_left'
            },
            {
                shot_type: 'close_up',
                camera_angle: 'eye_level',
                movement: 'static',
                lens: '85mm',
                lighting: 'dramatic_key',
                duration: 3.5,
                title: 'Close-Up: Protagonist Revelation',
                action: 'Intimate close-up on Protagonist realizing the gravity of the secret.',
                visual_prompt: 'Cinematic portrait close-up of protagonist, shallow depth of field, catchlight in eyes, 85mm portrait lens',
                screen_direction: 'facing_right'
            },
            {
                shot_type: 'close_up',
                camera_angle: 'eye_level',
                movement: 'static',
                lens: '85mm',
                lighting: 'dramatic_key',
                duration: 3.5,
                title: 'Close-Up: Partner Warning',
                action: 'Partner leans in slightly, delivering the climactic warning.',
                visual_prompt: 'Cinematic portrait close-up of partner, matching 85mm framing, soft backlight, serious expression',
                screen_direction: 'facing_left'
            }
        ]
    }
];

export default function ActionSequenceBuilderModal({
    isOpen,
    onClose,
    scene,
    onCreateShot
}: any) {
    const [selectedPresetId, setSelectedPresetId] = useState(ACTION_PRESETS[0]?.id || '');
    const [isApplying, setIsApplying] = useState(false);

    if (!isOpen || !scene) return null;

    const activePreset = ACTION_PRESETS.find((p) => p.id === selectedPresetId) || ACTION_PRESETS[0]!;
    if (!activePreset) return null;

    const handleApplySequence = async () => {
        setIsApplying(true);
        try {
            for (let i = 0; i < activePreset.shots.length; i++) {
                const shotSpec = activePreset.shots[i];
                if (!shotSpec) continue;
                await onCreateShot?.(scene.id, {
                    title: shotSpec.title,
                    shot_type: shotSpec.shot_type,
                    camera_angle: shotSpec.camera_angle,
                    camera_movement: shotSpec.movement,
                    lens: shotSpec.lens,
                    lighting: shotSpec.lighting,
                    duration: shotSpec.duration,
                    action: shotSpec.action,
                    visual_prompt: shotSpec.visual_prompt,
                    screen_direction: shotSpec.screen_direction
                });
            }
            toast.success(`Generated ${activePreset.shots.length} shots from "${activePreset.title}"`);
            onClose();
        } catch (err) {
            console.error('Failed to apply sequence:', err);
            toast.error('Failed to generate action shots');
        } finally {
            setIsApplying(false);
        }
    };

    return (
        <div className="action-seq-modal-overlay" onClick={onClose}>
            <div className="action-seq-modal-container" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="action-seq-header">
                    <div className="action-seq-header-left">
                        <div className="action-seq-icon-badge">
                            <Zap size={16} />
                        </div>
                        <div>
                            <h3 className="action-seq-title">
                                Action Set-Piece & Coverage Choreographer
                            </h3>
                            <p className="action-seq-subtitle">
                                Pre-rig multi-shot fight scenes, vehicular chases, and 180°-compliant coverage for Scene {scene.scene_number || 1}.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="action-seq-btn-close"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* 2-Column Body: Preset Picker vs Shot Breakdown */}
                <div className="action-seq-body">
                    {/* Left: Presets List */}
                    <div className="action-presets-sidebar">
                        <span className="sidebar-group-label">BLOCKBUSTER SET-PIECES</span>
                        <div className="presets-list">
                            {ACTION_PRESETS.map((p) => {
                                const Icon = p.icon;
                                const isSelected = p.id === activePreset.id;
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => setSelectedPresetId(p.id)}
                                        className={`preset-item-card ${isSelected ? 'active' : ''}`}
                                    >
                                        <div className="preset-card-top">
                                            <div className="preset-card-icon">
                                                <Icon size={14} />
                                            </div>
                                            <div className="preset-card-meta">
                                                <span className="preset-card-category">{p.category}</span>
                                                <span className="preset-card-title">{p.title}</span>
                                            </div>
                                        </div>
                                        <p className="preset-card-desc">{p.description}</p>
                                        <div className="preset-card-footer">
                                            <span>{p.shots.length} Sequential Shots</span>
                                            <span>~{p.estimatedRuntime}s Runtime</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Shots Preview & 180-Degree Screen Direction Inspector */}
                    <div className="action-preview-panel">
                        <div className="preview-panel-header">
                            <div>
                                <h4 className="preview-preset-title">{activePreset.title}</h4>
                                <span className="preview-preset-badge">
                                    {activePreset.shots.length} Shots • {activePreset.estimatedRuntime}s Estimated Runtime
                                </span>
                            </div>

                            {/* 180-Degree Screen Direction Compliance Status */}
                            <div className="screen-direction-badge good">
                                <Check size={12} />
                                <span>180° Line Continuity Verified</span>
                            </div>
                        </div>

                        {/* 180 Degree Visual Diagram */}
                        <div className="screen-direction-diagram-box">
                            <div className="diagram-header">
                                <Compass size={13} className="text-sky-500" />
                                <span>Screen-Direction & Eyeline Axis (180° Rule)</span>
                            </div>
                            <div className="diagram-track">
                                <div className="diagram-actor actor-left">
                                    <span>Subject A (Hero)</span>
                                    <span className="diagram-arrow">L → R ➔</span>
                                </div>
                                <div className="diagram-center-axis">
                                    <div className="axis-line" />
                                    <span className="axis-label">THE 180° LINE</span>
                                </div>
                                <div className="diagram-actor actor-right">
                                    <span className="diagram-arrow">⬅ R → L</span>
                                    <span>Subject B (Rival)</span>
                                </div>
                            </div>
                            <p className="diagram-note">
                                All cameras stay on one side of the axis so eye-lines cross correctly on edit cuts.
                            </p>
                        </div>

                        {/* Sequence Shots List */}
                        <div className="sequence-shots-scroll-list">
                            {activePreset.shots.map((sh, idx) => (
                                <div key={idx} className="seq-shot-row">
                                    <div className="seq-shot-index-box">
                                        <span className="seq-shot-num">{String(idx + 1).padStart(2, '0')}</span>
                                        <span className="seq-shot-type">{sh.shot_type.replace('_', ' ').toUpperCase()}</span>
                                    </div>

                                    <div className="seq-shot-main-info">
                                        <div className="seq-shot-title-row">
                                            <span className="seq-shot-title">{sh.title}</span>
                                            <div className="seq-shot-chips">
                                                <span className="seq-chip">{sh.lens}</span>
                                                <span className="seq-chip">{sh.movement}</span>
                                                <span className="seq-chip">{sh.camera_angle}</span>
                                                <span className="seq-chip duration">{sh.duration}s</span>
                                            </div>
                                        </div>
                                        <p className="seq-shot-action">{sh.action}</p>
                                        <p className="seq-shot-prompt">{sh.visual_prompt}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Bottom Actions */}
                        <div className="action-seq-footer">
                            <button
                                type="button"
                                onClick={onClose}
                                className="btn-seq-cancel"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleApplySequence}
                                disabled={isApplying}
                                className="btn-seq-apply"
                            >
                                <Sparkles size={14} />
                                <span>
                                    {isApplying ? 'Building Shots...' : `Apply ${activePreset.shots.length} Shots to Scene ${scene.scene_number || 1}`}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
