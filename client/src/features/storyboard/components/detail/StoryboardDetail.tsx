import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Sparkles, ChevronLeft, ChevronRight, Camera, Clock, Workflow } from 'lucide-react';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import ShotThumbnail from '../canvas/ShotThumbnail';
import './StoryboardDetail.css';

export default function StoryboardDetail({ storyboard, onGenerateShot, isGenerating }: any) {
    const navigate = useNavigate();
    const { selectedShotId, setSelectedShotId } = useStoryboardUIStore();
    const scenes = storyboard?.scenes || [];

    // Collect all shots
    const allShots = [];
    for (const sc of scenes) {
        for (const sh of sc.shots || []) {
            allShots.push({ ...sh, sceneNumber: sc.scene_number });
        }
    }

    const currentIndex = allShots.findIndex((sh) => sh.id === selectedShotId);
    const activeShot = allShots[currentIndex] || allShots[0];

    const prevShot = currentIndex > 0 ? allShots[currentIndex - 1] : null;
    const nextShot = currentIndex < allShots.length - 1 ? allShots[currentIndex + 1] : null;

    const handleGenerateInFlow = () => {
        if (!activeShot) return;
        navigate('/flow/new', {
            state: {
                templateId: 'tpl_storyboard_shot_multi_take',
                shot: {
                    id: activeShot.id,
                    shot_number: activeShot.shot_number || '08',
                    sceneNumber: activeShot.sceneNumber || '1',
                    visual_prompt: activeShot.visual_prompt || '',
                    camera_angle: activeShot.camera_angle || 'Low Angle Hero',
                    focal_length: activeShot.focal_length || '50mm Anamorphic',
                    duration: activeShot.duration || 5
                }
            }
        });
    };

    if (!activeShot) {
        return (
            <div className="detail-empty-state">
                <Film size={28} style={{ color: '#cbd5e1' }} />
                <p>No shots available to view in detail.</p>
            </div>
        );
    }

    return (
        <div className="storyboard-detail-view">
            {/* View Header with Prev / Next Navigation */}
            <div className="storyboard-detail-header">
                <div className="detail-header-left">
                    <span className="detail-scene-badge">
                        Scene {activeShot.sceneNumber} • Shot {activeShot.shot_number}
                    </span>
                    <h2 className="detail-shot-title">
                        {activeShot.title || `Shot ${activeShot.shot_number}`}
                    </h2>
                </div>

                <div className="detail-nav-group">
                    <button
                        type="button"
                        disabled={!prevShot}
                        onClick={() => prevShot && setSelectedShotId(prevShot.id)}
                        className="detail-nav-btn"
                    >
                        <ChevronLeft size={14} />
                        <span>Previous</span>
                    </button>
                    <button
                        type="button"
                        disabled={!nextShot}
                        onClick={() => nextShot && setSelectedShotId(nextShot.id)}
                        className="detail-nav-btn"
                    >
                        <span>Next</span>
                        <ChevronRight size={14} />
                    </button>
                </div>
            </div>

            {/* Main High-Res Preview Canvas */}
            <div className="storyboard-detail-stage">
                <div className="detail-preview-frame">
                    <ShotThumbnail shot={activeShot} isGenerating={isGenerating} />

                    {/* Quick overlay controls */}
                    <div className="detail-overlay-actions-cluster">
                        <button
                            type="button"
                            onClick={() => onGenerateShot(activeShot.id, 'image')}
                            className="detail-generate-overlay-btn"
                        >
                            <Sparkles size={13} />
                            <span>Generate Take</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleGenerateInFlow}
                            className="detail-flow-overlay-btn"
                            title="Generate shot in Sceneity Flow Studio multi-take pipeline"
                        >
                            <Workflow size={13} />
                            <span>Generate in Flow Studio</span>
                        </button>
                    </div>

                    {/* Bottom overlay parameters */}
                    <div className="detail-meta-overlay">
                        <p className="detail-prompt-caption">
                            {activeShot.visual_prompt || 'No visual prompt specified.'}
                        </p>

                        <div className="detail-specs-cluster">
                            <span className="detail-spec-item">
                                <Camera size={12} style={{ color: '#106876' }} />
                                {activeShot.camera_angle} • {activeShot.focal_length}
                            </span>
                            <span>•</span>
                            <span className="detail-spec-item">
                                <Clock size={12} />
                                {activeShot.duration}s
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Filmstrip */}
            <div className="storyboard-filmstrip-strip custom-scrollbar">
                {allShots.map((shot) => {
                    const isSelected = shot.id === activeShot.id;
                    const mediaUrl = shot.linked_assets?.[0]?.url || shot.image_url || shot.video_url;

                    return (
                        <div
                            key={shot.id}
                            onClick={() => setSelectedShotId(shot.id)}
                            className={`filmstrip-thumb-item ${isSelected ? 'selected' : ''}`}
                        >
                            {mediaUrl ? (
                                <img
                                    src={mediaUrl}
                                    alt={shot.title || 'Shot'}
                                    className="filmstrip-thumb-img"
                                />
                            ) : (
                                <div className="filmstrip-empty-placeholder">
                                    {shot.sceneNumber}.{shot.shot_number}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
