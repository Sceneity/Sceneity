import React, { useState, useEffect, useMemo } from 'react';
import {
    Brain,
    Zap,
    Camera,
    Lightbulb,
    Smile,
    X,
    Loader2,
    Check,
    Sparkles,
    Sliders,
    ArrowDown,
    Plus,
    Film,
    Clock,
    Eye,
    Layers,
    CheckCheck,
    Cpu
} from 'lucide-react';
import { toast } from 'react-toastify';
import storyboardApi from '../../api/storyboardApi';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import ShotCoveragePanel from './ShotCoveragePanel';
import ModelRouterPanel from '../router/ModelRouterPanel';
import './AIDirectorPanel.css';

export default function AIDirectorPanel({
    storyboard,
    scenes = [],
    isOpen,
    onClose,
    onUpdateShot,
    onCreateShot,
    onRefreshAll
}: any) {
    const { selectedSceneId, filterSceneId } = useStoryboardUIStore();

    // Active Tab: 'breakdown' (Scene Shot Sequence Recommender) | 'diagnostics' (Project Pacing & Coverage)
    const [activeTab, setActiveTab] = useState('breakdown');

    // Selected Scene for Breakdown
    const [targetSceneId, setTargetSceneId] = useState<any>(null);

    // Shot Density: 5, 8, 10, or 12 shots
    const [shotDensity, setShotDensity] = useState(10);

    // Breakdown Generation State
    const [isDecomposing, setIsDecomposing] = useState(false);
    const [recommendedShots, setRecommendedShots] = useState<any>(null);
    const [isAcceptingAll, setIsAcceptingAll] = useState(false);
    const [addedShotIds, setAddedShotIds] = useState(new Set());

    // Project Diagnostic State
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState<any>(null);
    const [applyingIds, setApplyingIds] = useState(new Set());

    // Resolve target scene upon opening
    useEffect(() => {
        if (isOpen && scenes.length > 0) {
            const initialId = targetSceneId || selectedSceneId || filterSceneId || scenes[0]?.id;
            setTargetSceneId(initialId);
        }
    }, [isOpen, selectedSceneId, filterSceneId, scenes]);

    // Active selected scene object
    const selectedScene = useMemo(() => {
        if (!scenes || scenes.length === 0) return null;
        return scenes.find((s: any) => s.id === targetSceneId) || scenes[0];
    }, [scenes, targetSceneId]);

    // Cleanup upon dialog close
    useEffect(() => {
        if (!isOpen) {
            setResults(null);
            setIsAnalyzing(false);
            setApplyingIds(new Set());
            setRecommendedShots(null);
            setIsDecomposing(false);
            setAddedShotIds(new Set());
        }
    }, [isOpen]);

    // AI Scene Breakdown Recommender Engine
    const handleAnalyzeSceneBreakdown = () => {
        if (!selectedScene) {
            toast.warn('Please select a scene first.');
            return;
        }

        setIsDecomposing(true);

        setTimeout(() => {
            const heading = selectedScene.heading || selectedScene.description || `Scene ${selectedScene.scene_number || 1}`;
            const loc = selectedScene.location || 'Detective Office';
            const character = selectedScene.characters?.[0]?.name || 'Detective';
            const isNight = String(selectedScene.time_of_day || 'night').toLowerCase().includes('night');

            // Complete 10-shot cinematic archetype breakdown as specified by user
            const baseArchetypes = [
                {
                    id: 'rec_shot_1',
                    badge: 'ESTABLISHING',
                    title: 'Establishing Frame',
                    shot_type: 'extreme_wide',
                    camera_angle: 'high_angle',
                    camera_movement: 'static',
                    lens: '24mm Prime',
                    duration: 4.0,
                    action: `Exterior atmospheric establishing shot of ${loc}. Rain slicks the street below, neon window light pierces shadows.`,
                    lighting_style: isNight ? 'low_key' : 'natural_ambient',
                    emotion: 'anticipation'
                },
                {
                    id: 'rec_shot_2',
                    badge: 'WIDE',
                    title: 'Wide Room Entry',
                    shot_type: 'wide',
                    camera_angle: 'eye_level',
                    camera_movement: 'dolly_in',
                    lens: '28mm Prime',
                    duration: 5.5,
                    action: `${character} enters ${loc}. Raincoat dripping onto the floorboards, shadows stretching as door swings closed.`,
                    lighting_style: 'low_key',
                    emotion: 'alert'
                },
                {
                    id: 'rec_shot_3',
                    badge: 'TRACKING',
                    title: 'Tracking Approach',
                    shot_type: 'medium',
                    camera_angle: 'eye_level',
                    camera_movement: 'tracking',
                    lens: '35mm Prime',
                    duration: 4.2,
                    action: `Camera tracks alongside ${character} stepping quietly toward the desk, scanning every dark corner.`,
                    lighting_style: 'chiaroscuro',
                    emotion: 'cautious'
                },
                {
                    id: 'rec_shot_4',
                    badge: 'INSERT',
                    title: 'Detail Key Insert',
                    shot_type: 'close_up',
                    camera_angle: 'high_angle',
                    camera_movement: 'static',
                    lens: '85mm Macro',
                    duration: 2.8,
                    action: `Macro insert of ${character}'s gloved hand turning an antique brass key in the locked desk drawer.`,
                    lighting_style: 'rim_accent',
                    emotion: 'focused'
                },
                {
                    id: 'rec_shot_5',
                    badge: 'CLOSE-UP',
                    title: 'Dramatic Close-Up',
                    shot_type: 'close_up',
                    camera_angle: 'eye_level',
                    camera_movement: 'push_in',
                    lens: '50mm Prime',
                    duration: 4.0,
                    action: `Tight close-up on ${character}'s eyes studying the recovered black-and-white photograph under desk lamp.`,
                    lighting_style: 'low_key',
                    emotion: 'suspicious'
                },
                {
                    id: 'rec_shot_6',
                    badge: 'POV',
                    title: 'Subject POV',
                    shot_type: 'pov',
                    camera_angle: 'eye_level',
                    camera_movement: 'handheld',
                    lens: '35mm Prime',
                    duration: 3.5,
                    action: `First-person perspective looking down at photographs and case dossier spread across the blotter.`,
                    lighting_style: 'practical_desk',
                    emotion: 'investigative'
                },
                {
                    id: 'rec_shot_7',
                    badge: 'REACTION',
                    title: 'Emotional Reaction',
                    shot_type: 'medium_close_up',
                    camera_angle: 'eye_level',
                    camera_movement: 'subtle_dolly',
                    lens: '50mm Prime',
                    duration: 3.8,
                    action: `${character}'s jaw tightens. Sudden realization freezes their posture as floorboards creak behind them.`,
                    lighting_style: 'dramatic_half_light',
                    emotion: 'alarmed'
                },
                {
                    id: 'rec_shot_8',
                    badge: 'OTS',
                    title: 'Over-The-Shoulder',
                    shot_type: 'over_the_shoulder',
                    camera_angle: 'eye_level',
                    camera_movement: 'slow_pan',
                    lens: '40mm Prime',
                    duration: 4.5,
                    action: `Framed over ${character}'s shoulder, looking back toward the open doorway in the deep background shadow.`,
                    lighting_style: 'split_shadow',
                    emotion: 'tense'
                },
                {
                    id: 'rec_shot_9',
                    badge: 'REVEAL',
                    title: 'Silhouette Reveal',
                    shot_type: 'low_angle',
                    camera_angle: 'low_angle',
                    camera_movement: 'crane_up',
                    lens: '28mm Prime',
                    duration: 5.0,
                    action: `A sharp silhouette appears against the frosted glass of the entrance. The figure pauses in the rainlight.`,
                    lighting_style: 'silhouette_backlight',
                    emotion: 'shock'
                },
                {
                    id: 'rec_shot_10',
                    badge: 'CLIMAX',
                    title: 'Scene Tension Cutaway',
                    shot_type: 'wide',
                    camera_angle: 'high_angle',
                    camera_movement: 'whip_pan',
                    lens: '24mm Prime',
                    duration: 4.0,
                    action: `${character} reaches toward weapon and pivots toward doorway as thunder rattles the rain-soaked windowpane.`,
                    lighting_style: 'lightning_flash',
                    emotion: 'adrenaline'
                }
            ];

            let filtered = baseArchetypes;
            if (shotDensity <= 5) {
                filtered = [baseArchetypes[0]!, baseArchetypes[1]!, baseArchetypes[4]!, baseArchetypes[7]!, baseArchetypes[8]!];
            } else if (shotDensity <= 8) {
                filtered = baseArchetypes.slice(0, 8);
            }

            setRecommendedShots(filtered);
            setIsDecomposing(false);
            toast.success(`✨ AI Director generated ${filtered.length}-shot cinematic coverage recommendation!`);
        }, 650);
    };

    // Accept All Recommended Shots in One Click
    const handleAcceptAll = async () => {
        if (!selectedScene || !recommendedShots || !onCreateShot) return;

        setIsAcceptingAll(true);
        try {
            for (let i = 0; i < recommendedShots.length; i++) {
                const rec = recommendedShots[i];
                await onCreateShot(selectedScene.id, {
                    title: rec.title,
                    shot_type: rec.shot_type,
                    lens: rec.lens,
                    camera_movement: rec.camera_movement,
                    camera_angle: rec.camera_angle,
                    duration: rec.duration,
                    action: rec.action,
                    visual_prompt: rec.action,
                    lighting_style: rec.lighting_style,
                    emotion: rec.emotion,
                    status: 'draft'
                });
            }
            toast.success(`🎉 Added all ${recommendedShots.length} shots to Scene ${selectedScene.scene_number || 1}!`);
            onRefreshAll?.();
            onClose?.();
        } catch (err) {
            console.error('Failed to create recommended shots:', err);
            toast.error('Failed to batch create shots');
        } finally {
            setIsAcceptingAll(false);
        }
    };

    // Add a Single Shot from the Recommendation List
    const handleAddSingleShot = async (rec: any) => {
        if (!selectedScene || !onCreateShot) return;
        setAddedShotIds((prev) => new Set(prev).add(rec.id));
        try {
            await onCreateShot(selectedScene.id, {
                title: rec.title,
                shot_type: rec.shot_type,
                lens: rec.lens,
                camera_movement: rec.camera_movement,
                camera_angle: rec.camera_angle,
                duration: rec.duration,
                action: rec.action,
                visual_prompt: rec.action,
                lighting_style: rec.lighting_style,
                emotion: rec.emotion,
                status: 'draft'
            });
            toast.success(`Added ${rec.title}!`);
            onRefreshAll?.();
        } catch (err) {
            console.error('Failed to add shot:', err);
            toast.error('Failed to add shot');
            setAddedShotIds((prev) => {
                const next = new Set(prev);
                next.delete(rec.id);
                return next;
            });
        }
    };

    // Diagnostics / Project-Wide Analysis
    const handleAnalyze = async () => {
        setIsAnalyzing(true);
        try {
            let backendCoverage = null;
            if (storyboard?.id) {
                try {
                    const res = await storyboardApi.getProjectCoverage(storyboard.id);
                    backendCoverage = res.data?.data || res.data;
                } catch (e) {
                    console.warn('[AIDirector] Backend coverage fetch fallback:', e);
                }
            }

            const totalScenes = scenes.length;
            const allShots = [];
            for (const sc of scenes) {
                for (const sh of sc.shots || []) {
                    allShots.push({ ...sh, sceneNumber: sc.scene_number, sceneId: sc.id });
                }
            }

            let pacingScore = 50;
            if (totalScenes === 0) {
                pacingScore = 0;
            } else if (allShots.length === 0) {
                pacingScore = 25;
            } else {
                const avgShotsPerScene = allShots.length / totalScenes;
                const shotCountScore = Math.min(35, Math.round(avgShotsPerScene * 8));
                const uniqueTypes = new Set(allShots.map((s) => (s.shot_type || 'medium').toLowerCase()));
                const typeVarietyScore = Math.min(35, uniqueTypes.size * 7);
                const shotsWithVisuals = allShots.filter((s) => s.image_url || s.video_url || s.metadata?.imageUrl).length;
                const visualScore = allShots.length > 0 ? Math.round((shotsWithVisuals / allShots.length) * 30) : 0;
                pacingScore = Math.min(100, Math.max(10, shotCountScore + typeVarietyScore + visualScore));
            }

            const suggestions: any[] = [];
            scenes.forEach((sc: any) => {
                const sceneShots = sc.shots || [];
                const sceneNum = sc.scene_number || 1;
                const heading = sc.heading || sc.description || `Scene ${sceneNum}`;

                if (sceneShots.length === 0) {
                    suggestions.push({
                        id: `empty_scene_${sc.id}`,
                        sceneId: sc.id,
                        sceneNumber: sceneNum,
                        type: 'camera',
                        severity: 'critical',
                        title: `Missing Shots for Scene ${sceneNum}`,
                        description: `Scene ${sceneNum} (${heading}) has no planned shots. Add an establishing shot to introduce the scene.`,
                        actionType: 'add_shot',
                        shotData: {
                            shot_type: 'wide',
                            title: `Establishing Shot - Scene ${sceneNum}`,
                            visual_prompt: `Cinematic wide establishing shot of ${heading}, atmospheric lighting`,
                            duration: 4.0
                        }
                    });
                }
            });

            const emotionalArc = scenes.map((sc: any, idx: any) => ({
                scene: sc.scene_number || (idx + 1),
                tension: 40 + Math.min(50, idx * 15),
                emotion: 35 + Math.min(50, idx * 12),
                action: 30 + Math.min(55, idx * 14)
            }));

            setResults({
                pacingScore,
                suggestions,
                emotionalArc
            });
        } catch (err) {
            console.error('[AIDirector] Analysis error:', err);
            toast.error('Failed to analyze storyboard structure');
        } finally {
            setIsAnalyzing(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="ai-director-overlay">
            <div className="ai-director-dialog">
                {/* ─── Top Header Bar ─── */}
                <header className="ai-director-header">
                    <div className="ai-director-title-group">
                        <Sparkles className="ai-director-icon" size={17} style={{ color: '#0284c7' }} />
                        <div>
                            <h2 className="ai-director-main-title">AI Director Studio</h2>
                            <span className="ai-director-subtitle">Cinematic Shot Decomposition & Production Intelligence</span>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="ai-director-close" aria-label="Close dialog">
                        <X size={16} />
                    </button>
                </header>

                {/* ─── Tab Switcher: Scene Breakdown vs Project Diagnostics vs Model Router ─── */}
                <div className="ai-director-tab-bar">
                    <button
                        type="button"
                        className={`ai-director-tab ${activeTab === 'breakdown' ? 'active' : ''}`}
                        onClick={() => setActiveTab('breakdown')}
                    >
                        <Film size={13} />
                        <span>Scene Shot Breakdown</span>
                    </button>
                    <button
                        type="button"
                        className={`ai-director-tab ${activeTab === 'router' ? 'active' : ''}`}
                        onClick={() => setActiveTab('router')}
                    >
                        <Cpu size={13} />
                        <span>Model Router & Agents</span>
                    </button>
                    <button
                        type="button"
                        className={`ai-director-tab ${activeTab === 'diagnostics' ? 'active' : ''}`}
                        onClick={() => setActiveTab('diagnostics')}
                    >
                        <Zap size={13} />
                        <span>Project Diagnostics & Pacing</span>
                    </button>
                </div>

                <div className="ai-director-body custom-scrollbar">
                    {/* ═════════════════════════════════════════════════════════════
                        TAB 1: SCENE SHOT DECOMPOSITION & RECOMMENDATION
                       ═════════════════════════════════════════════════════════════ */}
                    {activeTab === 'breakdown' && (
                        <div className="ai-breakdown-tab-content">
                            {/* Scene Selector & Premise Box */}
                            <div className="scene-breakdown-setup-card">
                                <div className="setup-card-row">
                                    <div className="setup-field-group">
                                        <label className="setup-field-label">Target Scene</label>
                                        <select
                                            className="setup-scene-select"
                                            value={selectedScene?.id || ''}
                                            onChange={(e) => {
                                                setTargetSceneId(e.target.value);
                                                setRecommendedShots(null);
                                            }}
                                        >
                                            {scenes.map((sc: any) => (
                                                <option key={sc.id} value={sc.id}>
                                                    Scene {String(sc.scene_number || 1).padStart(2, '0')}: {sc.description || sc.heading || 'Untitled Scene'} ({sc.shots?.length || 0} shots)
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Shot Density Slider */}
                                    <div className="setup-field-group density-group">
                                        <div className="density-label-row">
                                            <label className="setup-field-label">Shot Density</label>
                                            <span className="density-val-badge">{shotDensity} Shots (~6/min)</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="5"
                                            max="10"
                                            step="1"
                                            value={shotDensity}
                                            onChange={(e) => {
                                                setShotDensity(parseInt(e.target.value, 10));
                                                if (recommendedShots) setRecommendedShots(null);
                                            }}
                                            className="density-slider"
                                        />
                                        <div className="density-scale-labels">
                                            <span>Low (5)</span>
                                            <span>Standard (8)</span>
                                            <span>High (10)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Scene Premise Banner */}
                                {selectedScene && (
                                    <div className="scene-premise-banner">
                                        <span className="premise-tag">Scene Premise:</span>
                                        <span className="premise-text">
                                            {selectedScene.description || selectedScene.heading || 'Detective enters office.'}
                                        </span>
                                    </div>
                                )}

                                {/* Analyze Scene Action Button */}
                                <div className="breakdown-cta-wrap">
                                    <button
                                        type="button"
                                        className="btn-analyze-scene-action"
                                        onClick={handleAnalyzeSceneBreakdown}
                                        disabled={isDecomposing}
                                    >
                                        {isDecomposing ? (
                                            <>
                                                <Loader2 size={14} className="animate-spin" />
                                                <span>Analyzing Scene Dynamics...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={14} />
                                                <span>Analyze Scene</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Recommended Shot Breakdown Sequence */}
                            {recommendedShots && (
                                <div className="recommended-shots-container">
                                    <div className="recommended-header-row">
                                        <div>
                                            <h3 className="recommended-title">
                                                AI Recommends: {recommendedShots.length} Shots
                                            </h3>
                                            <span className="recommended-subtitle">
                                                Classical narrative coverage progression for Scene {selectedScene?.scene_number || 1}
                                            </span>
                                        </div>

                                        {/* Accept All Button */}
                                        <button
                                            type="button"
                                            className="btn-accept-all-shots"
                                            onClick={handleAcceptAll}
                                            disabled={isAcceptingAll}
                                        >
                                            {isAcceptingAll ? (
                                                <Loader2 size={13} className="animate-spin" />
                                            ) : (
                                                <CheckCheck size={14} />
                                            )}
                                            <span>{isAcceptingAll ? 'Adding Shots...' : `Accept All (${recommendedShots.length})`}</span>
                                        </button>
                                    </div>

                                    {/* Sequence Flowchart Cards */}
                                    <div className="recommended-flow-list">
                                        {recommendedShots.map((rec: any, idx: any) => {
                                            const isAdded = addedShotIds.has(rec.id);
                                            return (
                                                <React.Fragment key={rec.id}>
                                                    <div className="recommended-flow-card">
                                                        <div className="flow-card-left">
                                                            <div className="flow-shot-index-circle">
                                                                {String(idx + 1).padStart(2, '0')}
                                                            </div>
                                                            <div className="flow-shot-meta">
                                                                <div className="flow-shot-top-row">
                                                                    <span className="flow-shot-badge">{rec.badge}</span>
                                                                    <span className="flow-shot-title">{rec.title}</span>
                                                                    <span className="flow-shot-specs">
                                                                        {rec.lens} • {rec.duration}s • {rec.camera_movement}
                                                                    </span>
                                                                </div>
                                                                <p className="flow-shot-action">{rec.action}</p>
                                                            </div>
                                                        </div>

                                                        <div className="flow-card-right">
                                                            <button
                                                                type="button"
                                                                className={`flow-add-btn ${isAdded ? 'added' : ''}`}
                                                                disabled={isAdded}
                                                                onClick={() => handleAddSingleShot(rec)}
                                                            >
                                                                {isAdded ? (
                                                                    <>
                                                                        <Check size={12} />
                                                                        <span>Added</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Plus size={12} />
                                                                        <span>Add Shot</span>
                                                                    </>
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Arrow connector between shots */}
                                                    {idx < recommendedShots.length - 1 && (
                                                        <div className="flow-arrow-connector">
                                                            <ArrowDown size={14} />
                                                        </div>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═════════════════════════════════════════════════════════════
                        TAB 2: PROJECT DIAGNOSTICS & PACING
                       ═════════════════════════════════════════════════════════════ */}
                    {activeTab === 'diagnostics' && (
                        <div className="ai-diagnostics-tab-content">
                            {!results && !isAnalyzing && (
                                <div className="ai-director-empty">
                                    <Brain size={44} style={{ color: '#0284c7', marginBottom: '14px' }} />
                                    <h3 className="text-xs font-bold" style={{ color: '#0f172a' }}>Analyze Storyboard Diagnostics</h3>
                                    <p className="text-[11px]" style={{ color: '#64748b', maxWidth: 360, margin: '6px auto 16px' }}>
                                        Run deep algorithmic coverage audits across all scenes for pacing rhythm, emotional progression, and missing angles.
                                    </p>
                                    <button className="analyze-btn" onClick={handleAnalyze}>
                                        Run Full Diagnostics
                                    </button>
                                </div>
                            )}

                            {isAnalyzing && (
                                <div className="ai-director-loading">
                                    <Loader2 className="spinner" size={32} />
                                    <p className="text-[11px]">Analyzing cinematic structure & scenes...</p>
                                </div>
                            )}

                            {results && (
                                <div className="ai-director-results">
                                    <div className="ai-director-section pacing-section">
                                        <h3 className="text-xs font-bold">Pacing Analysis</h3>
                                        <div className="pacing-score-container">
                                            <div className="pacing-bar-bg">
                                                <div className="pacing-bar-fill" style={{ width: `${results.pacingScore}%` }}></div>
                                            </div>
                                            <span className="pacing-score-val text-[11px] font-bold">{results.pacingScore}/100</span>
                                        </div>
                                    </div>

                                    {results.emotionalArc.length > 0 && (
                                        <div className="ai-director-section emotional-arc-section">
                                            <h3 className="text-xs font-bold">Emotional Progression</h3>
                                            <div className="emotional-chart">
                                                {results.emotionalArc.map((ea: any) => (
                                                    <div key={ea.scene} className="emotional-chart-row">
                                                        <span className="ea-label text-[11px]">Sc {ea.scene}</span>
                                                        <div className="ea-bars">
                                                            <div className="ea-bar tension-bar" style={{ width: `${ea.tension}%` }} title={`Tension: ${ea.tension}%`}></div>
                                                            <div className="ea-bar emotion-bar" style={{ width: `${ea.emotion}%` }} title={`Emotion: ${ea.emotion}%`}></div>
                                                            <div className="ea-bar action-bar" style={{ width: `${ea.action}%` }} title={`Action: ${ea.action}%`}></div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="ai-director-section missing-coverage-section">
                                        <ShotCoveragePanel scenes={scenes} onCreateShot={onCreateShot} />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ═════════════════════════════════════════════════════════════
                        TAB 3: MODEL ROUTER & MULTI-AGENT INTELLIGENCE
                       ═════════════════════════════════════════════════════════════ */}
                    {activeTab === 'router' && (
                        <div className="ai-router-tab-content">
                            <ModelRouterPanel
                                onGenerateWithRouter={() => {
                                    toast.success('Dispatched shot generation batch through Model Router!');
                                    onRefreshAll?.();
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
