import React, { useState } from 'react';
import {
    Plus,
    Trash2,
    Check,
    Film,
    Clock,
    Play,
    Copy,
    ChevronLeft,
    ChevronRight,
    SlidersHorizontal,
    GripVertical,
    Sparkles
} from 'lucide-react';
import { toast } from 'react-toastify';
import ShotCard from './ShotCard';
import SceneDetailsDialog from '../dialogs/SceneDetailsDialog';
import './SceneColumn.css';

export default function SceneColumn({
    scene,
    sceneIndex = 0,
    totalScenes = 1,
    onAddShot,
    onUpdateScene,
    onDeleteScene,
    onDuplicateScene,
    onMoveScene,
    onPlayScene,
    onPlayShot,
    onUpdateShot,
    onDuplicateShot,
    onDeleteShot,
    onMoveShot,
    onQuickGenerateShot,
    onOpenDrawCanvas,
    onOpenActionBuilder,
    generatingShotIds = {},
    continuityIssues = []
}: any) {
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState(scene.description || `Scene ${scene.scene_number || (sceneIndex + 1)}`);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const handleSaveTitle = () => {
        setIsEditingTitle(false);
        if (titleInput.trim() && titleInput !== scene.description) {
            onUpdateScene?.(scene.id, { description: titleInput.trim() });
        }
    };

    const shots = scene.shots || [];
    const totalDuration = shots.reduce((sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3), 0);

    const handleGenerateSceneVisuals = () => {
        const ungeneratedShots = shots.filter((sh: any) => !sh.image_url && !sh.video_url);
        const targetShots = ungeneratedShots.length > 0 ? ungeneratedShots : shots;
        if (targetShots.length === 0) {
            toast.info('No shots to generate');
            return;
        }
        toast.info(`Generating ${targetShots.length} shot${targetShots.length > 1 ? 's' : ''} in Scene ${scene.scene_number || (sceneIndex + 1)}...`);
        for (const sh of targetShots) {
            onQuickGenerateShot?.(sh.id);
        }
    };

    return (
        <section className="storyboard-scene-column">
            {/* Scene Header with Proper Handle & Generators */}
            <div className="storyboard-scene-header">
                {/* Row 1: Proper Scene Handle, Reordering, Title & Play Action */}
                <div className="scene-header-top-row">
                    <div className="scene-header-title-wrap">
                        {/* Proper Scene Handle with Drag affordance & Move Arrows */}
                        <div className="scene-handle-cluster" title="Scene Handle: Drag or Reorder">
                            <span className="scene-drag-handle" aria-label="Scene Drag Handle">
                                <GripVertical size={13} />
                            </span>
                            <span className="scene-number-badge">
                                SCENE {String(scene.scene_number || (sceneIndex + 1)).padStart(2, '0')}
                            </span>
                            {totalScenes > 1 && (
                                <div className="scene-reorder-controls">
                                    <button
                                        type="button"
                                        disabled={sceneIndex === 0}
                                        onClick={() => onMoveScene?.(scene.id, 'left')}
                                        className="scene-icon-btn compact"
                                        title="Move Scene Left"
                                    >
                                        <ChevronLeft size={11} />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={sceneIndex === totalScenes - 1}
                                        onClick={() => onMoveScene?.(scene.id, 'right')}
                                        className="scene-icon-btn compact"
                                        title="Move Scene Right"
                                    >
                                        <ChevronRight size={11} />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Scene Editable Title */}
                        {isEditingTitle ? (
                            <div className="scene-title-edit-wrap">
                                <input
                                    type="text"
                                    value={titleInput}
                                    onChange={(e) => setTitleInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleSaveTitle();
                                        if (e.key === 'Escape') {
                                            setTitleInput(scene.description || `Scene ${scene.scene_number || (sceneIndex + 1)}`);
                                            setIsEditingTitle(false);
                                        }
                                    }}
                                    onBlur={handleSaveTitle}
                                    autoFocus
                                    className="scene-title-edit-input"
                                />
                                <button
                                    type="button"
                                    onClick={handleSaveTitle}
                                    className="scene-icon-btn compact"
                                    style={{ color: '#106876' }}
                                    title="Save Title"
                                >
                                    <Check size={11} />
                                </button>
                            </div>
                        ) : (
                            <h3
                                className="scene-title-text"
                                onClick={() => setIsEditingTitle(true)}
                                title={`${scene.description || `Scene ${scene.scene_number || (sceneIndex + 1)}`} (Click to edit)`}
                            >
                                <span>{scene.description || `Scene ${scene.scene_number || (sceneIndex + 1)}`}</span>
                            </h3>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => onPlayScene?.(scene)}
                        className="scene-play-btn"
                        title={`Play Full Scene Sequence (${shots.length} shots • ${totalDuration.toFixed(1)}s)`}
                        disabled={shots.length === 0}
                    >
                        <Play size={10} fill="currentColor" />
                        <span>Play</span>
                    </button>
                </div>

                {/* Row 2: Scene Generators Bar (Action & Coverage + Batch Visual Gen + Add Shot) */}
                <div className="scene-header-generator-row">
                    <button
                        type="button"
                        onClick={() => onOpenActionBuilder?.(scene)}
                        className="scene-gen-action-btn coverage"
                        title="AI Action Set-Piece & Hollywood Coverage Generator"
                    >
                        <Sparkles size={11} />
                        <span>AI Coverage</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleGenerateSceneVisuals}
                        className="scene-gen-action-btn visuals"
                        title="Generate Missing AI Visuals for All Shots in Scene"
                        disabled={shots.length === 0}
                    >
                        <Sparkles size={11} />
                        <span>Gen Visuals</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onAddShot(scene.id)}
                        className="scene-gen-action-btn add-shot"
                        title="Add Shot to this Scene"
                    >
                        <Plus size={11} />
                        <span>+ Shot</span>
                    </button>
                </div>

                {/* Row 3: Metadata Strip & Utility Actions (Details, Duplicate, Delete) */}
                <div className="scene-header-sub-row">
                    <div className="scene-meta-strip">
                        <span className="scene-intext-badge">
                            {scene.int_ext || (scene.environment === 'interior' ? 'INT' : scene.environment === 'exterior' ? 'EXT' : 'INT')}
                        </span>
                        {scene.location && (
                            <span className="scene-loc-tag" title={scene.location}>
                                {scene.location}
                            </span>
                        )}
                        <span className="scene-stats-tag">
                            <Clock size={9} />
                            <span>{totalDuration.toFixed(1)}s • {shots.length} {shots.length === 1 ? 'shot' : 'shots'}</span>
                        </span>
                    </div>

                    <div className="scene-actions-strip">
                        <button
                            type="button"
                            onClick={() => setIsDetailsOpen(true)}
                            className="scene-icon-btn"
                            title="Scene Setup & Narrative Metadata"
                        >
                            <SlidersHorizontal size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDuplicateScene?.(scene.id)}
                            className="scene-icon-btn"
                            title="Duplicate Scene & Shots"
                        >
                            <Copy size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDeleteScene?.(scene.id)}
                            className="scene-icon-btn delete"
                            title="Delete Scene"
                        >
                            <Trash2 size={11} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Shots Cards List */}
            <div className="storyboard-shots-scroll">
                {shots.length === 0 ? (
                    <div className="scene-empty-shots">
                        <Film size={22} className="scene-empty-icon" style={{ color: '#94a3b8', margin: '0 auto 6px' }} />
                        <p className="scene-empty-text">No shots in this scene</p>
                        <div className="scene-empty-buttons-group">
                            <button
                                type="button"
                                onClick={() => onAddShot(scene.id)}
                                className="scene-empty-add-btn storyboard-btn storyboard-btn-ghost"
                            >
                                <Plus size={12} />
                                <span>Add Shot</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onOpenActionBuilder?.(scene)}
                                className="scene-empty-add-btn storyboard-btn storyboard-btn-primary"
                                style={{ background: '#0284c7', color: '#ffffff', border: 'none' }}
                            >
                                <Sparkles size={12} />
                                <span>Generate Coverage</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    shots.map((shot: any, shotIndex: any) => (
                        <ShotCard
                            key={shot.id}
                            shot={shot}
                            sceneId={scene.id}
                            scene={scene}
                            shotIndex={shotIndex}
                            totalShots={shots.length}
                            onPlayShot={() => onPlayShot?.(shot, scene)}
                            onMoveShot={(direction: any) => onMoveShot?.(scene.id, shot.id, direction)}
                            onDuplicate={onDuplicateShot}
                            onDelete={onDeleteShot}
                            onQuickGenerate={onQuickGenerateShot}
                            onUpdateShot={onUpdateShot}
                            onOpenDrawCanvas={onOpenDrawCanvas}
                            isGenerating={!!generatingShotIds[shot.id]}
                            continuityIssues={continuityIssues}
                        />
                    ))
                )}
            </div>

            {/* Add Shot Quick Button at Bottom */}
            {shots.length > 0 && (
                <button
                    type="button"
                    onClick={() => onAddShot(scene.id)}
                    className="scene-add-shot-bottom-btn"
                >
                    <Plus size={13} />
                    <span>Add Shot</span>
                </button>
            )}

            {/* Scene Setup Metadata Dialog */}
            <SceneDetailsDialog
                isOpen={isDetailsOpen}
                onClose={() => setIsDetailsOpen(false)}
                scene={scene}
                onUpdateScene={onUpdateScene}
            />
        </section>
    );
}
