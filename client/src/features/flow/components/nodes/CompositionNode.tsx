import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Play, Pause, Film, Mic, Video, ExternalLink, Plus, 
    ArrowRight, Archive, LayoutTemplate, Loader2, Sparkles 
} from 'lucide-react';
import { useFlowStore } from '../../state/useFlowStore';
import useFlowUIStore from '../../state/useFlowUIStore';
import flowService from '../../services/flowService';
import { toast } from 'react-toastify';

export default function CompositionNode({ node, config, state, onConfigChange }: any) {
    const navigate = useNavigate();
    const { flowId } = useFlowStore();
    const { toggleStoryboardImport } = useFlowUIStore();

    const [isPlaying, setIsPlaying] = useState(false);
    const [exportingTimeline, setExportingTimeline] = useState(false);
    const [exportingStoryboard, setExportingStoryboard] = useState(false);
    const [savingVault, setSavingVault] = useState(false);

    const outputs = state.outputs || {};
    const previewImage = outputs.image || outputs.video || config.imageUrl || null;

    const handleSendToTimeline = async () => {
        if (!flowId) {
            toast.error('Please save your workflow draft first');
            return;
        }
        setExportingTimeline(true);
        try {
            const res = await flowService.exportToTimeline(flowId, {
                title: `${node.title || 'Composition'} Timeline Project`
            });
            if (res.data?.success) {
                toast.success('Converted to Timeline Project! Opening editor...');
                navigate(`/video-editor/${res.data.projectId}`);
            }
        } catch (err: any) {
            console.error('Timeline export failed:', err);
            toast.error(err.response?.data?.error || 'Failed to export to Timeline Studio');
        } finally {
            setExportingTimeline(false);
        }
    };

    const handleSendToStoryboard = async () => {
        if (!flowId) {
            toast.error('Please save your workflow draft first');
            return;
        }
        setExportingStoryboard(true);
        try {
            const res = await flowService.exportToStoryboard(flowId, {
                title: `${node.title || 'Composition'} Storyboard`
            });
            if (res.data?.success) {
                toast.success('Converted to Storyboard! Opening studio...');
                navigate(`/storyboard/${res.data.storyboardId}`);
            }
        } catch (err: any) {
            console.error('Storyboard export failed:', err);
            toast.error(err.response?.data?.error || 'Failed to export to Storyboard Studio');
        } finally {
            setExportingStoryboard(false);
        }
    };

    const handleSaveToVault = async () => {
        if (!previewImage) {
            toast.error('No output media to save');
            return;
        }
        setSavingVault(true);
        try {
            const res = await flowService.saveToVault(flowId, {
                url: previewImage,
                type: previewImage.endsWith('.mp4') || outputs.video ? 'video' : 'image',
                title: `${node.title || 'Composition'} Render`
            });
            if (res.data?.success) {
                toast.success('Media asset saved to your Sceneity Media Vault!');
            }
        } catch (err: any) {
            console.error('Save to vault failed:', err);
            toast.error(err.response?.data?.error || 'Failed to save to Media Vault');
        } finally {
            setSavingVault(false);
        }
    };

    return (
        <div className="flow-node-content-body">
            {/* Main Stage Media Monitor */}
            <div className="flow-comp-monitor-box">
                {previewImage ? (
                    <>
                        <img 
                            src={previewImage} 
                            alt="Composition Master Preview" 
                            className="flow-comp-monitor-img"
                        />
                        <div className="flow-comp-monitor-overlay">
                            <button 
                                type="button" 
                                className="flow-comp-overlay-btn"
                                onClick={() => setIsPlaying(!isPlaying)}
                            >
                                {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                            </button>
                            <button 
                                type="button" 
                                className="flow-comp-overlay-btn"
                                onClick={handleSendToTimeline}
                                title="Open in Timeline Studio"
                            >
                                <ExternalLink size={14} />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flow-comp-monitor-empty">
                        <Film size={22} className="text-slate-300" />
                        <span className="flow-comp-monitor-empty-title">Composition Master</span>
                        <span className="flow-comp-monitor-empty-desc">Connect video/audio nodes & click Run to render preview</span>
                    </div>
                )}
            </div>

            {/* Timeline Timecode Ruler (0:02 to 0:20) */}
            <div className="flow-comp-time-ruler">
                <span>0:00</span>
                <span>0:02</span>
                <span>0:04</span>
                <span>0:06</span>
                <span>0:08</span>
                <span>0:10</span>
                <span>0:12</span>
                <span>0:14</span>
                <span>0:16</span>
                <span>0:18</span>
                <span>0:20</span>
            </div>

            {/* Multi-Track Timeline Visualizer */}
            <div className="flow-comp-track-list">
                {/* Track 1: Video Track with Dedicated Input Socket */}
                <div className="flow-comp-track-row video-track">
                    <div 
                        className="flow-port-badge-wrapper input flow-comp-socket"
                        data-node-id={node.id} 
                        data-handle="video" 
                        data-type="video"
                        title="Input: Video Track (video)"
                    >
                        <div className="flow-port-circular-badge port-badge-video input">
                            <Video size={10} />
                        </div>
                    </div>

                    <div className="flow-comp-track-thumb">
                        {previewImage ? (
                            <img src={previewImage} alt="Clip thumb" />
                        ) : (
                            <Film size={11} className="text-purple-600" />
                        )}
                    </div>
                    <span>Video</span>
                </div>

                {/* Track 2: Text to Speech Audio Track with Dedicated Input Socket */}
                <div className="flow-comp-track-row audio-track">
                    <div 
                        className="flow-port-badge-wrapper input flow-comp-socket"
                        data-node-id={node.id} 
                        data-handle="audio" 
                        data-type="audio"
                        title="Input: Text to Speech Track (audio)"
                    >
                        <div className="flow-port-circular-badge port-badge-audio input">
                            <Mic size={10} />
                        </div>
                    </div>

                    <span>Text to Speech</span>
                </div>

                {/* Add Audio Track Button */}
                <button
                    type="button"
                    className="flow-comp-action-btn"
                    onClick={() => toast.info('Additional audio track added')}
                >
                    <Plus size={10} />
                    <span>Add audio track</span>
                </button>
            </div>

            {/* Sceneity Ecosystem Quick Actions */}
            <div className="flow-comp-actions-grid">
                <button
                    type="button"
                    disabled={exportingTimeline}
                    onClick={handleSendToTimeline}
                    className="flow-comp-action-btn theme-purple"
                    title="Send composition directly to Timeline Video Editor"
                >
                    {exportingTimeline ? <Loader2 size={10} className="animate-spin" /> : <Film size={10} />}
                    <span>Timeline Editor</span>
                </button>

                <button
                    type="button"
                    disabled={exportingStoryboard}
                    onClick={handleSendToStoryboard}
                    className="flow-comp-action-btn theme-amber"
                    title="Send composition shots to Storyboard Studio"
                >
                    {exportingStoryboard ? <Loader2 size={10} className="animate-spin" /> : <LayoutTemplate size={10} />}
                    <span>Storyboard</span>
                </button>

                <button
                    type="button"
                    disabled={savingVault}
                    onClick={handleSaveToVault}
                    className="flow-comp-action-btn"
                    title="Save master render to Media Vault"
                >
                    {savingVault ? <Loader2 size={10} className="animate-spin" /> : <Archive size={10} />}
                    <span>Save to Vault</span>
                </button>

                <button
                    type="button"
                    onClick={toggleStoryboardImport}
                    className="flow-comp-action-btn theme-teal"
                    title="Import scenes & shots from an existing Storyboard project"
                >
                    <Sparkles size={10} />
                    <span>Import Storyboard</span>
                </button>
            </div>
        </div>
    );
}

