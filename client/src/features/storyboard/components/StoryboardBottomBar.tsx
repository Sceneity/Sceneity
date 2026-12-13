import React, { useMemo } from 'react';
import { Film, Clock, Loader2, PanelRight, Sparkles, CheckCircle2, CircleDashed, Camera, ShieldCheck, ShieldAlert } from 'lucide-react';
import { useStoryboardUIStore } from '../state/useStoryboardUIStore';
import './StoryboardBottomBar.css';

export default function StoryboardBottomBar({
    storyboard,
    scenes = [],
    selectedShot,
    activeJobs = {},
    continuityScore = 100,
    continuityIssues = []
}: any) {
    const { inspectorOpen, toggleInspector, setOpenedDialog, filterSceneId, selectedSceneId } = useStoryboardUIStore();

    // Resolve active scene (focused from filter, or containing selected shot, or first scene)
    const activeScene = useMemo(() => {
        if (!scenes || scenes.length === 0) return null;
        if (filterSceneId) {
            const found = scenes.find((s: any) => s.id === filterSceneId);
            if (found) return found;
        }
        if (selectedShot) {
            const found = scenes.find((s: any) => (s.shots || []).some((sh: any) => sh.id === selectedShot.id));
            if (found) return found;
        }
        if (selectedSceneId) {
            const found = scenes.find((s: any) => s.id === selectedSceneId);
            if (found) return found;
        }
        return scenes[0];
    }, [scenes, filterSceneId, selectedShot, selectedSceneId]);

    // Active scene metrics
    const sceneShots = activeScene?.shots || [];
    const sceneDuration = sceneShots.reduce((sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3), 0);
    const approvedCount = sceneShots.filter((sh: any) => sh.status === 'approved').length;
    const draftCount = sceneShots.filter((sh: any) => !sh.status || sh.status === 'draft').length;
    const sceneNumberFormatted = activeScene ? `Scene ${String(activeScene.scene_number || 1).padStart(2, '0')}` : 'All Scenes';

    // Selected shot information
    const shotNumFormatted = selectedShot ? `Shot ${String(selectedShot.shot_number || 1).padStart(2, '0')}` : null;
    const shotCamera = selectedShot?.camera_movement ? selectedShot.camera_movement.replace('_', ' ') : 'Static';
    const shotLens = selectedShot?.lens || selectedShot?.focal_length || '50mm';
    const shotType = selectedShot?.shot_type ? selectedShot.shot_type.replace('_', ' ').toUpperCase() : 'CU';
    const shotDuration = selectedShot ? `${parseFloat(selectedShot.duration || 6.2).toFixed(1)} sec` : null;

    const runningJobs = Object.values(activeJobs).filter((j: any) =>
        ['QUEUED', 'PROCESSING'].includes(j.status)
    );

    return (
        <footer className="storyboard-bottom-bar">
            {/* Left: Active Scene Stats (Scene 03 • 6 Shots • 42.5 sec • 4 Approved • 2 Draft) */}
            <div className="storyboard-metrics-group">
                <span className="storyboard-metric-pill scene-tag">
                    <Film size={12} style={{ color: '#106876' }} />
                    <strong style={{ color: '#0f172a' }}>{sceneNumberFormatted}</strong>
                </span>

                <span className="storyboard-metric-divider">•</span>
                <span className="storyboard-metric-pill">{sceneShots.length} Shots</span>

                <span className="storyboard-metric-divider">•</span>
                <span className="storyboard-metric-pill runtime">
                    <Clock size={11} />
                    <span>{sceneDuration.toFixed(1)} sec</span>
                </span>

                <span className="storyboard-metric-divider">•</span>
                <span className="storyboard-metric-pill approved">
                    <CheckCircle2 size={11} style={{ color: '#16a34a' }} />
                    <span>{approvedCount} Approved</span>
                </span>

                <span className="storyboard-metric-divider">•</span>
                <span className="storyboard-metric-pill draft">
                    <CircleDashed size={11} style={{ color: '#94a3b8' }} />
                    <span>{draftCount} Draft</span>
                </span>

                <span className="storyboard-metric-divider">•</span>
                <button
                    type="button"
                    className="storyboard-metric-pill continuity-status"
                    onClick={() => setOpenedDialog('continuity')}
                    title={continuityIssues.length > 0 ? `${continuityIssues.length} continuity issue(s) detected. Click to audit.` : `Continuity Score: ${continuityScore}% — All rules verified`}
                    style={{
                        background: continuityIssues.length > 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(22, 163, 74, 0.08)',
                        color: continuityIssues.length > 0 ? '#dc2626' : '#15803d',
                        borderColor: continuityIssues.length > 0 ? 'rgba(239, 68, 68, 0.25)' : 'rgba(22, 163, 74, 0.25)',
                        cursor: 'pointer'
                    }}
                >
                    {continuityIssues.length > 0 ? (
                        <>
                            <ShieldAlert size={11} style={{ color: '#dc2626' }} />
                            <span>Continuity ⚠ {continuityIssues.length}</span>
                        </>
                    ) : (
                        <>
                            <ShieldCheck size={11} style={{ color: '#16a34a' }} />
                            <span>Continuity ✓</span>
                        </>
                    )}
                </button>

                {/* Active Shot Specifications Strip */}
                {selectedShot && (
                    <>
                        <span className="storyboard-metric-divider sep-strong">|</span>
                        <div className="storyboard-active-shot-strip">
                            <span className="active-shot-id">{shotNumFormatted}</span>
                            <span className="active-shot-meta">Camera: {shotCamera}</span>
                            <span className="storyboard-metric-divider">•</span>
                            <span className="active-shot-meta">{shotLens}</span>
                            <span className="storyboard-metric-divider">•</span>
                            <span className="active-shot-meta">{shotType}</span>
                            <span className="storyboard-metric-divider">•</span>
                            <span className="active-shot-meta">{shotDuration}</span>
                        </div>
                    </>
                )}
            </div>

            {/* Right: Active Generation Jobs Counter & Inspector Toggle */}
            <div className="storyboard-bottom-right">
                {runningJobs.length > 0 ? (
                    <div className="storyboard-job-pulse">
                        <Loader2 size={12} className="animate-spin" />
                        <span>{runningJobs.length} AI Job{runningJobs.length === 1 ? '' : 's'} Processing...</span>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setOpenedDialog('generate')}
                        className="storyboard-batch-link"
                    >
                        <Sparkles size={11} />
                        <span>Batch Generate</span>
                    </button>
                )}

                <div className="bottom-bar-sep" />

                <button
                    type="button"
                    onClick={toggleInspector}
                    className={`inspector-toggle-btn ${inspectorOpen ? 'active' : ''}`}
                    title="Toggle Inspector Drawer"
                >
                    <PanelRight size={15} />
                </button>
            </div>
        </footer>
    );
}
