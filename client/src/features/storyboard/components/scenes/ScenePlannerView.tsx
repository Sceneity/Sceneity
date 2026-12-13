import React, { useState, useEffect } from 'react';
import './ScenePlannerView.css';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import {
    ChevronDown, ChevronRight, Sparkles, Loader2,
    CheckCircle2, MapPin, Clock, Users, Crosshair, Camera, Film
} from 'lucide-react';

export default function ScenePlannerView({ storyboard, scenes = [], onUpdateScene, onCreateShot, onRefreshAll }: any) {
    const [expandedSceneId, setExpandedSceneId] = useState<any>(null);

    const toggleScene = (id: any) => {
        setExpandedSceneId( (prev: any) => prev === id ? null : id);
    };

    return (
        <div className="scene-planner-view">
            <div className="planner-header">
                <div className="planner-title-block">
                    <h2>Scene Planner</h2>
                    <p>AI-assisted shot planning and scene breakdown</p>
                </div>
                <div className="scene-count-badge">
                    {scenes.length} {scenes.length === 1 ? 'Scene' : 'Scenes'}
                </div>
            </div>

            <div className="scene-accordion-list">
                {scenes.map((scene: any, index: any) => (
                    <SceneAccordion
                        key={scene.id || index}
                        scene={scene}
                        index={index}
                        isExpanded={expandedSceneId === scene.id}
                        onToggle={() => toggleScene(scene.id)}
                        storyboardId={storyboard?.id}
                        onUpdateScene={onUpdateScene}
                        onRefreshAll={onRefreshAll}
                    />
                ))}
                {scenes.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#64748b', fontSize: '12px' }}>
                        No scenes available to plan. Generate or add scenes first.
                    </div>
                )}
            </div>
        </div>
    );
}

function SceneAccordion({ scene, index, isExpanded, onToggle, storyboardId, onUpdateScene, onRefreshAll }: any) {
    const [generating, setGenerating] = useState(false);
    const [shotPlan, setShotPlan] = useState<any>(null);
    const [applying, setApplying] = useState(false);
    
    // Editable fields
    const [objective, setObjective] = useState(scene.objective || '');
    const [emotionalBeat, setEmotionalBeat] = useState(scene.emotionalBeat || '');

    useEffect(() => {
        setObjective(scene.objective || '');
        setEmotionalBeat(scene.emotionalBeat || '');
    }, [scene]);

    const handleSaveDetails = async () => {
        if (!scene.id) return;
        try {
            if (onUpdateScene) {
                await onUpdateScene(scene.id, {
                    objective,
                    emotionalBeat
                });
            }
        } catch (err) {
            console.error('Failed to update scene details', err);
        }
    };

    const handleGeneratePlan = async () => {
        if (!storyboardId || !scene.id) return;
        setGenerating(true);
        setShotPlan(null);
        try {
            const res = await storyboardApi.planSceneShots(storyboardId, scene.id);
            setShotPlan(res.data?.shots || []);
            toast.success("Shot plan generated successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to generate shot plan.");
        } finally {
            setGenerating(false);
        }
    };

    const handleApplyPlan = async () => {
        if (!scene.id || !shotPlan) return;
        setApplying(true);
        try {
            await storyboardApi.applyShotPlan(scene.id, { shots: shotPlan });
            toast.success("Shot plan applied!");
            setShotPlan(null);
            if (onRefreshAll) onRefreshAll();
        } catch (err) {
            console.error(err);
            toast.error("Failed to apply shot plan.");
        } finally {
            setApplying(false);
        }
    };

    const handleShotPlanChange = (index: any, field: any, value: any) => {
        const newPlan = [...shotPlan];
        newPlan[index] = { ...newPlan[index], [field]: value };
        setShotPlan(newPlan);
    };

    const formatSceneNumber = (idx: any) => {
        return `Scene ${String(idx + 1).padStart(2, '0')}`;
    };

    const sceneShots = scene.shots || [];

    return (
        <div className="scene-accordion-card">
            <div className="scene-accordion-header" onClick={onToggle}>
                <div className="scene-number-badge">
                    {formatSceneNumber(index)}
                </div>
                <h3 className="scene-header-title">
                    {scene.title || scene.heading || 'Untitled Scene'}
                </h3>
                <div className="scene-tags">
                    {(scene.location || scene.setting) && (
                        <span className="scene-tag">
                            <MapPin size={12} /> {scene.location || scene.setting}
                        </span>
                    )}
                    {scene.timeOfDay && (
                        <span className="scene-tag">
                            <Clock size={12} /> {scene.timeOfDay}
                        </span>
                    )}
                </div>
                <div className="scene-expand-icon">
                    {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </div>
            </div>

            {isExpanded && (
                <div className="scene-accordion-body">
                    <div className="scene-details-grid">
                        <div className="detail-field">
                            <label className="detail-label">Scene Objective</label>
                            <textarea 
                                className="detail-textarea"
                                placeholder="What is the narrative goal of this scene?"
                                value={objective}
                                onChange={e => setObjective(e.target.value)}
                                onBlur={handleSaveDetails}
                            />
                        </div>
                        <div className="detail-field">
                            <label className="detail-label">Emotional Beat</label>
                            <textarea 
                                className="detail-textarea"
                                placeholder="What is the emotional shift in this scene?"
                                value={emotionalBeat}
                                onChange={e => setEmotionalBeat(e.target.value)}
                                onBlur={handleSaveDetails}
                            />
                        </div>
                        
                        <div className="detail-field">
                            <label className="detail-label"><Users size={12} style={{marginRight: '4px', verticalAlign: 'middle'}}/>Characters in Scene</label>
                            <div className="detail-list">
                                {scene.characters && scene.characters.length > 0 ? (
                                    scene.characters.join(', ')
                                ) : (
                                    <span style={{color: '#94a3b8'}}>No characters identified</span>
                                )}
                            </div>
                        </div>

                        <div className="detail-field">
                            <label className="detail-label"><Film size={12} style={{marginRight: '4px', verticalAlign: 'middle'}}/>Dialogue Summary</label>
                            <div className="detail-list">
                                {scene.dialogueSummary ? (
                                    scene.dialogueSummary
                                ) : (
                                    <span style={{color: '#94a3b8'}}>No dialogue found</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="shot-plan-section">
                        {!shotPlan && (
                            <button 
                                className="btn-generate-plan"
                                onClick={handleGeneratePlan}
                                disabled={generating}
                            >
                                {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                {generating ? 'Planning Shots...' : 'AI Generate Shot Plan'}
                            </button>
                        )}

                        {shotPlan && (
                            <>
                                <h4 style={{fontSize: '13px', fontWeight: 700, margin: '0 0 12px 0', color: '#1e293b'}}>Proposed Shot Plan</h4>
                                <div className="shot-plan-table-container">
                                    <table className="shot-plan-table">
                                        <thead>
                                            <tr>
                                                <th style={{ width: 40 }}>#</th>
                                                <th style={{ width: '20%' }}>Purpose</th>
                                                <th style={{ width: '15%' }}>Shot Type</th>
                                                <th style={{ width: '15%' }}>Lens</th>
                                                <th style={{ width: '15%' }}>Movement</th>
                                                <th style={{ width: '10%' }}>Duration</th>
                                                <th>Dialogue</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {shotPlan.map((shot: any, idx: any) => (
                                                <tr key={idx}>
                                                    <td>{idx + 1}</td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.purpose || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'purpose', e.target.value)}
                                                            placeholder="Establishing, reaction..."
                                                        />
                                                    </td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.shotType || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'shotType', e.target.value)}
                                                            placeholder="WS, MCU..."
                                                        />
                                                    </td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.lens || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'lens', e.target.value)}
                                                            placeholder="50mm, wide..."
                                                        />
                                                    </td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.movement || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'movement', e.target.value)}
                                                            placeholder="Static, pan..."
                                                        />
                                                    </td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.duration || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'duration', e.target.value)}
                                                            placeholder="3s"
                                                        />
                                                    </td>
                                                    <td>
                                                        <input 
                                                            className="shot-input" 
                                                            value={shot.dialogue || ''} 
                                                            onChange={e => handleShotPlanChange(idx, 'dialogue', e.target.value)}
                                                            placeholder="Any spoken words"
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div style={{display: 'flex', gap: '12px', marginTop: '16px'}}>
                                    <button 
                                        className="btn-apply-plan"
                                        onClick={handleApplyPlan}
                                        disabled={applying}
                                    >
                                        {applying ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                        {applying ? 'Applying...' : 'Approve & Apply Plan'}
                                    </button>
                                    <button 
                                        className="btn-apply-plan"
                                        style={{backgroundColor: '#e2e8f0', color: '#475569', boxShadow: 'none'}}
                                        onClick={() => setShotPlan(null)}
                                        disabled={applying}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </>
                        )}

                        {!shotPlan && sceneShots.length > 0 && (
                            <div style={{marginTop: '24px'}}>
                                <h4 style={{fontSize: '11px', textTransform: 'uppercase', color: '#64748b', margin: '0 0 8px 0'}}>Existing Shots</h4>
                                <div className="existing-shots-list">
                                    {sceneShots.map( (shot: any) => (
                                        <div key={shot.id} className="existing-shot-thumb">
                                            {shot.imageUrl ? (
                                                <img src={shot.imageUrl} alt={shot.shotType || 'Shot'} />
                                            ) : (
                                                <div className="no-img">
                                                    <Camera size={16} style={{marginBottom: '4px', opacity: 0.5}}/>
                                                    <span>No Image</span>
                                                </div>
                                            )}
                                            <div className="existing-shot-info">
                                                {shot.shotType || 'Shot'} - {shot.movement || 'Static'}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
