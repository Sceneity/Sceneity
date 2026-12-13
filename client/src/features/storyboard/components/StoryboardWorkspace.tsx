import React, { useMemo, useState } from 'react';
import { useStoryboardUIStore } from '../state/useStoryboardUIStore';
import { ChevronDown, ChevronUp, Sparkles, ShieldCheck } from 'lucide-react';
import StoryboardHeader from './StoryboardHeader';
import StoryboardCanvas from './canvas/StoryboardCanvas';
import StoryboardDetail from './detail/StoryboardDetail';
import ShotInspector from './inspector/ShotInspector';
import ProductionBiblesDialog from './bibles/ProductionBiblesDialog';
import ScriptBreakdownDialog from './dialogs/ScriptBreakdownDialog';
import GenerateDialog from './dialogs/GenerateDialog';
import ExportDialog from './dialogs/ExportDialog';
import VersionDialog from './dialogs/VersionDialog';
import AnimaticPlayerDialog from './dialogs/AnimaticPlayerDialog';
import VisualBibleDialog from './dialogs/VisualBibleDialog';
import ProductionBreakdownDialog from './dialogs/ProductionBreakdownDialog';
import ContinuityDialog from './dialogs/ContinuityDialog';
import VFXHandoffDialog from './vfx/VFXHandoffDialog';
import CollaborationReviewDialog from './dialogs/CollaborationReviewDialog';
import CreateStoryboardModal from './CreateStoryboardModal';
import ShotFrameCanvasModal from './canvas/ShotFrameCanvasModal';
import StoryboardPresentationMode from './presentation/StoryboardPresentationMode';
import StoryScriptView from './script/StoryScriptView';
import ScenePlannerView from './scenes/ScenePlannerView';
import CinemaView from './cinema/CinemaView';
import ProductionReviewView from './review/ProductionReviewView';
import AIDirectorPanel from './director/AIDirectorPanel';
import StoryboardErrorBoundary from './StoryboardErrorBoundary';
import './StoryboardWorkspace.css';

export default function StoryboardWorkspace({
    storyboard,
    scenes = [],
    activeJobs = {},
    continuityIssues = [],
    continuityScore = 100,
    onUpdateStoryboard,
    onCreateScene,
    onUpdateScene,
    onDeleteScene,
    onDuplicateScene,
    onReorderScenes,
    onCreateShot,
    onUpdateShot,
    onDeleteShot,
    onDuplicateShot,
    onReorderShots,
    onMoveShot,
    onRunGeneration,
    onCheckContinuity,
    onAutoFixIssue,
    onAutoFixAll,
    isCheckingContinuity = false,
    isFixingContinuity = false,
    onRefreshAll,
    onToggleSidebar
}: any) {
    const {
        activeView,
        setActiveView,
        inspectorOpen,
        selectedShotId,
        openedDialog,
        setOpenedDialog,
        closeDialog,
        setInspectorOpen
    } = useStoryboardUIStore();

    // Dedicated Playback State for Single Shot, Scene, or All Shots
    const [playerConfig, setPlayerConfig] = useState<Record<string, any>>({
        isOpen: false,
        shots: [],
        title: 'Screening Preview',
        subtitle: '',
        initialIndex: 0,
        mode: 'all' // 'all' | 'scene' | 'shot'
    });
    const [drawingShotModal, setDrawingShotModal] = useState<any>(null); // { shot, scene }

    // Close inspector on Escape key press
    React.useEffect(() => {
        const handleKeyDown = (e: any) => {
            if (e.key === 'Escape' && inspectorOpen) {
                setInspectorOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [inspectorOpen, setInspectorOpen]);

    // Flatten all shots to find the selected shot and for animatic playback
    const allShots = useMemo(() => {
        const shots = [];
        for (const sc of scenes) {
            for (const sh of sc.shots || []) {
                shots.push({ ...sh, sceneNumber: sc.scene_number });
            }
        }
        return shots;
    }, [scenes]);

    const selectedShot = useMemo(() => {
        if (!selectedShotId) return null;
        return allShots.find((s) => s.id === selectedShotId) || null;
    }, [allShots, selectedShotId]);

    // Play a specific scene in sequence
    const handlePlayScene = (scene: any) => {
        const sceneShots = (scene.shots || []).map((s: any) => ({ ...s, sceneNumber: scene.scene_number }));
        if (sceneShots.length === 0) return;
        setPlayerConfig({
            isOpen: true,
            shots: sceneShots,
            title: `Scene ${scene.scene_number || 1}: ${scene.description || 'Scene'}`,
            subtitle: `${sceneShots.length} Shots • Full Scene Playback`,
            initialIndex: 0,
            mode: 'scene'
        });
    };

    // Play an individual shot
    const handlePlayShot = (shot: any, scene: any) => {
        const shotWithContext = {
            ...shot,
            sceneNumber: scene?.scene_number || shot.sceneNumber || 1
        };
        setPlayerConfig({
            isOpen: true,
            shots: [shotWithContext],
            title: `Shot ${shot.shot_number || 1}: ${shot.title || 'Untitled'}`,
            subtitle: `Scene ${scene?.scene_number || 1} • Shot Inspection Playback`,
            initialIndex: 0,
            mode: 'shot'
        });
    };

    // Move scene left or right
    const handleMoveScene = (sceneId: any, direction: any) => {
        const idx = scenes.findIndex((s: any) => s.id === sceneId);
        if (idx === -1) return;
        const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= scenes.length) return;
        const reordered = [...scenes];
        const [removed] = reordered.splice(idx, 1);
        reordered.splice(targetIdx, 0, removed);
        onReorderScenes?.(reordered.map((s) => s.id));
    };

    // Move shot up or down within a scene
    const handleMoveShot = (sceneId: any, shotId: any, direction: any) => {
        const targetScene = scenes.find((s: any) => s.id === sceneId);
        if (!targetScene) return;
        const shotsList = targetScene.shots || [];
        const idx = shotsList.findIndex((sh: any) => sh.id === shotId);
        if (idx === -1) return;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= shotsList.length) return;
        const reordered = [...shotsList];
        const [removed] = reordered.splice(idx, 1);
        reordered.splice(targetIdx, 0, removed);
        onReorderShots?.(sceneId, reordered.map((sh) => sh.id));
    };

    // Filter continuity issues for the selected shot
    const selectedShotIssues = useMemo(() => {
        if (!selectedShotId) return [];
        return continuityIssues.filter((iss: any) => iss.shot_id === selectedShotId);
    }, [continuityIssues, selectedShotId]);

    const shotContinuityData = useMemo(() => ({
        score: continuityScore,
        issues: selectedShotIssues
    }), [continuityScore, selectedShotIssues]);

    // Determine if inspector should be visible (only when a shot is selected, never directly open on load)
    const showInspector = inspectorOpen && !!selectedShot && (activeView === 'grid' || activeView === 'canvas' || activeView === 'detail');

    return (
        <div className="storyboard-workspace">
            {/* 1. Header with Pipeline View Tabs, Production Status, and Export */}
            <StoryboardHeader
                storyboard={storyboard}
                scenes={scenes}
                allShots={allShots}
                continuityScore={continuityScore}
                continuityIssues={continuityIssues}
                isCheckingContinuity={isCheckingContinuity}
                onCheckContinuity={onCheckContinuity}
                onUpdateStoryboard={onUpdateStoryboard}
                onCreateScene={onCreateScene}
                onToggleSidebar={onToggleSidebar}
                onExportPdf={() => setOpenedDialog('export')}
                onExportJson={() => setOpenedDialog('export')}
                onExportTimeline={() => setOpenedDialog('export')}
                onConvertFlow={() => setOpenedDialog('export')}
                onPlayFullFilm={() => {
                    if (allShots.length === 0) return;
                    setPlayerConfig({
                        isOpen: true,
                        shots: allShots,
                        title: `${storyboard?.title || 'Film'} • Complete Screening`,
                        subtitle: `${scenes.length} Scenes • ${allShots.length} Sequential Shots`,
                        initialIndex: 0,
                        mode: 'all'
                    });
                }}
            />

            {/* 2. Main Workspace Body: Views + Inspector */}
            <div className="storyboard-main-stage">
                {/* Pipeline Views Switcher */}
                <main className="storyboard-view-container">
                    <StoryboardErrorBoundary
                        key={activeView}
                        title={`Error loading ${activeView} view`}
                        onSwitchToGrid={() => setActiveView('grid')}
                    >
                        {/* Script & Story View */}
                        {activeView === 'script' && (
                            <StoryScriptView
                                storyboard={storyboard}
                                scenes={scenes}
                                onUpdateStoryboard={onUpdateStoryboard}
                                onPlayShot={handlePlayShot}
                                onUpdateShot={onUpdateShot}
                                onQuickGenerateShot={(shotId: any) => onRunGeneration(shotId, { outputType: 'image' })}
                            />
                        )}

                        {/* Scene Planner View */}
                        {activeView === 'planner' && (
                            <ScenePlannerView
                                storyboard={storyboard}
                                scenes={scenes}
                                onUpdateScene={onUpdateScene}
                                onCreateShot={onCreateShot}
                                onRefreshAll={onRefreshAll}
                            />
                        )}

                        {/* Storyboard Grid & Canvas View (Default Film Layout) */}
                        {(activeView === 'grid' || activeView === 'canvas') && (
                            <StoryboardCanvas
                                storyboard={{ ...storyboard, scenes }}
                                continuityIssues={continuityIssues}
                                onAddScene={onCreateScene}
                                onUpdateScene={onUpdateScene}
                                onDeleteScene={onDeleteScene}
                                onDuplicateScene={onDuplicateScene}
                                onMoveScene={handleMoveScene}
                                onPlayScene={handlePlayScene}
                                onPlayShot={handlePlayShot}
                                onAddShot={onCreateShot}
                                onUpdateShot={onUpdateShot}
                                onDuplicateShot={onDuplicateShot}
                                onDeleteShot={onDeleteShot}
                                onMoveShot={handleMoveShot}
                                onQuickGenerateShot={(shotId: any) => onRunGeneration(shotId, { outputType: 'image' })}
                                activeJobs={activeJobs}
                            />
                        )}

                        {/* Detail Shot View */}
                        {activeView === 'detail' && (
                            <StoryboardDetail
                                storyboard={{ ...storyboard, scenes }}
                                onGenerateShot={(shotId: any, opts: any) => onRunGeneration(shotId, opts)}
                                isGenerating={false}
                            />
                        )}


                        {/* Cinema Fullscreen Preview */}
                        {activeView === 'cinema' && (
                            <CinemaView
                                storyboard={storyboard}
                                scenes={scenes}
                            />
                        )}

                        {/* Production Review Dashboard */}
                        {activeView === 'review' && (
                            <ProductionReviewView
                                storyboard={storyboard}
                                scenes={scenes}
                                onUpdateStoryboard={onUpdateStoryboard}
                                onRefreshAll={onRefreshAll}
                            />
                        )}
                    </StoryboardErrorBoundary>
                </main>

                {/* Shot Inspector Docked Right Panel (Professional Film Studio Layout - No Overlapping) */}
                {showInspector && (
                    <aside className="storyboard-inspector-docked-panel">
                        <ShotInspector
                            shot={selectedShot}
                            continuityData={shotContinuityData}
                            onUpdateShot={onUpdateShot}
                            onPlayShot={() => selectedShot && handlePlayShot(selectedShot, scenes.find((s: any) => (s.shots || []).some( (sh: any) => sh.id === selectedShot.id)))}
                            onComposePrompt={(p: any) => selectedShot && onUpdateShot(selectedShot.id, { visual_prompt: p })}
                            onGenerateShot={(shotId: any, opts: any) => onRunGeneration(shotId, opts)}
                            onOpenDrawCanvas={(sh: any) => setDrawingShotModal({ shot: sh, scene: scenes.find((s: any) => (s.shots || []).some( (item: any) => item.id === sh.id)) })}
                            onCheckContinuity={onCheckContinuity}
                            onAutoFixIssue={onAutoFixIssue}
                            onAutoFixAll={onAutoFixAll}
                            isCheckingContinuity={isCheckingContinuity}
                            isFixingContinuity={isFixingContinuity}
                            isGenerating={false}
                        />
                    </aside>
                )}
            </div>

            {/* Presentation Mode (Pitch Deck) Overlay */}
            <StoryboardPresentationMode
                storyboard={storyboard}
                scenes={scenes}
            />

            {/* 5. Production Dialogs */}
            <ProductionBiblesDialog
                storyboardId={storyboard?.id}
                storyboard={storyboard}
                scenes={scenes}
                onUpdateShot={onUpdateShot}
                onUpdateStoryboard={onUpdateStoryboard}
                isOpen={openedDialog === 'bibles'}
                onClose={closeDialog}
            />

            <VisualBibleDialog
                storyboard={storyboard}
                isOpen={openedDialog === 'visualBible'}
                onClose={closeDialog}
                onUpdateStoryboard={onUpdateStoryboard}
            />

            <ProductionBreakdownDialog
                storyboard={storyboard}
                scenes={scenes}
                isOpen={openedDialog === 'production'}
                onClose={closeDialog}
            />

            <ScriptBreakdownDialog
                storyboardId={storyboard?.id}
                isOpen={openedDialog === 'breakdown'}
                onClose={closeDialog}
                onBreakdownComplete={onRefreshAll}
            />

            <GenerateDialog
                storyboardId={storyboard?.id}
                scenes={scenes}
                isOpen={openedDialog === 'generate'}
                onClose={closeDialog}
                onQueueBatch={onRefreshAll}
            />

            <ExportDialog
                storyboardId={storyboard?.id}
                isOpen={openedDialog === 'export'}
                onClose={closeDialog}
            />

            <VersionDialog
                storyboardId={storyboard?.id}
                isOpen={openedDialog === 'version'}
                onClose={closeDialog}
                onRefreshAll={onRefreshAll}
            />

            {/* Collaboration & Review Hub Dialog */}
            <CollaborationReviewDialog
                storyboardId={storyboard?.id}
                storyboard={storyboard}
                scenes={scenes}
                isOpen={openedDialog === 'collab_review'}
                onClose={closeDialog}
                onUpdateShot={onUpdateShot}
            />

            {/* Cinematic Screening & Animatic Player for Single Shot, Scene, or Full Project */}
            <AnimaticPlayerDialog
                isOpen={playerConfig.isOpen || openedDialog === 'animatic'}
                onClose={() => {
                    setPlayerConfig((prev) => ({ ...prev, isOpen: false }));
                    closeDialog();
                }}
                shots={playerConfig.isOpen ? playerConfig.shots : allShots}
                title={playerConfig.isOpen ? playerConfig.title : `${storyboard?.title || 'Film'} • Full Screening Preview`}
                subtitle={playerConfig.isOpen ? playerConfig.subtitle : `${scenes.length} Scenes • ${allShots.length} Shots`}
                initialIndex={playerConfig.initialIndex}
                mode={playerConfig.isOpen ? playerConfig.mode : 'all'}
                storyboardId={storyboard?.id}
                onSelectTake={(shotId: any, takeId: any) => onUpdateShot?.(shotId, { selectedTakeId: takeId })}
                onUpdateShotDuration={(shotId: any, newDuration: any) => onUpdateShot?.(shotId, { duration: newDuration })}
            />

            {/* 3D & VFX Handoff Studio Dialog */}
            <VFXHandoffDialog
                storyboardId={storyboard?.id}
                storyboardTitle={storyboard?.title}
                isOpen={openedDialog === 'vfx_handoff'}
                onClose={closeDialog}
            />

            <ContinuityDialog
                storyboard={storyboard}
                scenes={scenes}
                isOpen={openedDialog === 'continuity'}
                onClose={closeDialog}
                continuityData={shotContinuityData ? { score: continuityScore, issues: continuityIssues } : undefined}
                onCheckContinuity={onCheckContinuity}
                onAutoFixIssue={onAutoFixIssue}
                onAutoFixAll={onAutoFixAll}
                isChecking={isCheckingContinuity}
                isFixing={isFixingContinuity}
            />

            <AIDirectorPanel
                storyboard={storyboard}
                scenes={scenes}
                isOpen={openedDialog === 'director'}
                onClose={closeDialog}
                onUpdateShot={onUpdateShot}
                onCreateShot={onCreateShot}
                onRefreshAll={onRefreshAll}
            />

            {/* Create New Storyboard Dialog */}
            <CreateStoryboardModal
                isOpen={openedDialog === 'create_storyboard'}
                onClose={closeDialog}
            />

            {/* Frame Drawing & Annotation Studio Modal (Triggered from Inspector) */}
            {drawingShotModal && (
                <ShotFrameCanvasModal
                    isOpen={!!drawingShotModal}
                    onClose={() => setDrawingShotModal(null)}
                    shot={drawingShotModal.shot}
                    scene={drawingShotModal.scene}
                    onUpdateShot={onUpdateShot}
                    onQuickGenerate={(shotId: any) => onRunGeneration(shotId, { outputType: 'image' })}
                />
            )}
        </div>
    );
}
