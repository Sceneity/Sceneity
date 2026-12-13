import React, { useState } from 'react';
import { X, Sparkles, Image, Video, Mic, Play, Loader2 } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './GenerateDialog.css';

export default function GenerateDialog({ storyboardId, scenes = [], isOpen, onClose, onQueueBatch }: any) {
    const [scope, setScope] = useState('missing'); // 'missing' | 'all' | 'scene'
    const [targetSceneId, setTargetSceneId] = useState(scenes[0]?.id || '');
    const [assetType, setAssetType] = useState('image'); // 'image' | 'video' | 'voice'
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [isGenerating, setIsGenerating] = useState(false);

    if (!isOpen) return null;

    // Collect shots to generate based on scope
    const getTargetShots = () => {
        let allShots = [];
        if (scope === 'scene') {
            const sc = scenes.find((s: any) => s.id === targetSceneId);
            allShots = sc?.shots || [];
        } else {
            allShots = scenes.flatMap((s: any) => s.shots || []);
        }

        if (scope === 'missing') {
            if (assetType === 'image') {
                return allShots.filter((shot: any) => !shot.image_url && !shot.media_url);
            }
            if (assetType === 'video') {
                return allShots.filter((shot: any) => !shot.video_url);
            }
            if (assetType === 'voice') {
                return allShots.filter((shot: any) => shot.dialogue && !shot.audio_url);
            }
        }
        return allShots;
    };

    const targetShots = getTargetShots();
    const costPerItem = assetType === 'video' ? 10 : assetType === 'voice' ? 2 : 5;
    const totalCredits = targetShots.length * costPerItem;

    const handleRunBatch = async () => {
        if (targetShots.length === 0) {
            toast.info('No shots match the generation criteria.');
            return;
        }

        setIsGenerating(true);
        try {
            // Use batch endpoint for efficient server-side queuing
            if (storyboardId) {
                await storyboardApi.batchGenerate(storyboardId, {
                    outputType: assetType,
                    scope,
                    targetSceneId: scope === 'scene' ? targetSceneId : undefined,
                    aspectRatio,
                    shotIds: targetShots.map((s: any) => s.id)
                });
            } else {
                // Fallback: parallel individual calls
                await Promise.all(
                    targetShots.map((shot: any) =>
                        storyboardApi.createGenerationJob(shot.id, {
                            outputType: assetType,
                            prompt: shot.visual_prompt || shot.title || 'Cinematic shot',
                            aspectRatio
                        })
                    )
                );
            }

            toast.success(`Queued ${targetShots.length} generation jobs!`);
            onQueueBatch?.();
            onClose();
        } catch (err) {
            console.error('Failed to queue batch jobs:', err);
            toast.error('Failed to dispatch generation batch');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="generate-dialog-overlay">
            <div className="generate-dialog-modal">
                {/* Header */}
                <div className="generate-dialog-header">
                    <div className="generate-header-left">
                        <div className="generate-header-icon">
                            <Sparkles size={18} />
                        </div>
                        <div>
                            <h2 className="generate-header-title">Batch AI Generation</h2>
                            <p className="generate-header-desc">
                                Asynchronously render visuals, video clips, and voices with continuity locking.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="generate-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form Controls Content */}
                <div className="generate-dialog-content">
                    {/* Media Type Selector */}
                    <div className="generate-section">
                        <label className="generate-section-label">Generation Asset Type</label>
                        <div className="generate-asset-grid">
                            <button
                                type="button"
                                onClick={() => setAssetType('image')}
                                className={`generate-asset-btn ${assetType === 'image' ? 'active' : ''}`}
                            >
                                <Image size={18} />
                                <span>Keyframe (Image)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setAssetType('video')}
                                className={`generate-asset-btn ${assetType === 'video' ? 'active' : ''}`}
                            >
                                <Video size={18} />
                                <span>Motion (Video)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setAssetType('voice')}
                                className={`generate-asset-btn ${assetType === 'voice' ? 'active' : ''}`}
                            >
                                <Mic size={18} />
                                <span>Dialogue (Voice)</span>
                            </button>
                        </div>
                    </div>

                    {/* Scope Selector */}
                    <div className="generate-section">
                        <label className="generate-section-label">Target Scope</label>
                        <div className="generate-scope-list">
                            <label className="generate-scope-option">
                                <input
                                    type="radio"
                                    name="scope"
                                    className="generate-scope-radio"
                                    checked={scope === 'missing'}
                                    onChange={() => setScope('missing')}
                                />
                                <div className="generate-scope-text">
                                    <span className="generate-scope-title">Only shots without {assetType}</span>
                                    <p className="generate-scope-subtitle">Skips shots that already have rendered assets</p>
                                </div>
                            </label>

                            <label className="generate-scope-option">
                                <input
                                    type="radio"
                                    name="scope"
                                    className="generate-scope-radio"
                                    checked={scope === 'all'}
                                    onChange={() => setScope('all')}
                                />
                                <div className="generate-scope-text">
                                    <span className="generate-scope-title">All shots in project</span>
                                    <p className="generate-scope-subtitle">Regenerates and overwrites all {assetType}s</p>
                                </div>
                            </label>

                            {scenes.length > 0 && (
                                <label className="generate-scope-option">
                                    <input
                                        type="radio"
                                        name="scope"
                                        className="generate-scope-radio"
                                        checked={scope === 'scene'}
                                        onChange={() => setScope('scene')}
                                    />
                                    <div className="generate-scope-text">
                                        <span className="generate-scope-title">Specific Scene only</span>
                                        {scope === 'scene' && (
                                            <select
                                                value={targetSceneId}
                                                onChange={(e) => setTargetSceneId(e.target.value)}
                                                className="generate-scene-select"
                                            >
                                                {scenes.map((sc: any, i: any) => (
                                                    <option key={sc.id} value={sc.id}>
                                                        Scene {sc.scene_number || i + 1}: {sc.description || sc.title || 'Untitled'}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                </label>
                            )}
                        </div>
                    </div>

                    {/* Cost summary */}
                    <div className="generate-summary-card">
                        <div className="generate-summary-left">
                            <span className="generate-summary-title">Queue Summary</span>
                            <span className="generate-summary-subtitle">
                                {targetShots.length} shot{targetShots.length === 1 ? '' : 's'} queued
                            </span>
                        </div>
                        <div className="generate-summary-credits">
                            <span className="generate-summary-amount">{totalCredits} Credits</span>
                            <span className="generate-summary-note">Deducted only on success</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="generate-dialog-footer">
                    <button
                        onClick={onClose}
                        disabled={isGenerating}
                        className="generate-cancel-btn"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleRunBatch}
                        disabled={isGenerating || targetShots.length === 0}
                        className="generate-submit-btn"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 size={14} className="animate-spin" />
                                <span>Dispatching Jobs...</span>
                            </>
                        ) : (
                            <>
                                <Play size={14} />
                                <span>Queue {targetShots.length} Generation{targetShots.length === 1 ? '' : 's'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
