import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
    Plus,
    Sparkles,
    Film,
    Search,
    X,
    Filter,
    ChevronDown,
    Check
} from 'lucide-react';
import SceneColumn from './SceneColumn';
import SceneDetailsDialog from '../dialogs/SceneDetailsDialog';
import ShotFrameCanvasModal from './ShotFrameCanvasModal';
import ActionSequenceBuilderModal from './ActionSequenceBuilderModal';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import './StoryboardCanvas.css';

const FILTER_OPTIONS = [
    { id: 'all', label: 'All Statuses', color: '#64748b' },
    { id: 'draft', label: 'Draft', color: '#94a3b8' },
    { id: 'generated', label: 'Generated', color: '#0284c7' },
    { id: 'approved', label: 'Approved', color: '#10b981' },
    { id: 'locked', label: 'Locked', color: '#6366f1' },
    { id: 'revision', label: 'Needs Revision', color: '#ea580c' }
];

export default function StoryboardCanvas({
    storyboard,
    onAddScene,
    onUpdateScene,
    onDeleteScene,
    onDuplicateScene,
    onMoveScene,
    onPlayScene,
    onPlayShot,
    onAddShot,
    onUpdateShot,
    onDuplicateShot,
    onDeleteShot,
    onMoveShot,
    onQuickGenerateShot,
    activeJobs = {},
    continuityIssues = []
}: any) {
    const { setOpenedDialog, filterSceneId } = useStoryboardUIStore();
    const [activeEditingScene, setActiveEditingScene] = useState<any>(null);
    const [activeDrawingShot, setActiveDrawingShot] = useState<any>(null); // { shot, scene }
    const [activeActionScene, setActiveActionScene] = useState<any>(null); // scene
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'draft' | 'generated' | 'approved' | 'locked' | 'revision'
    const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
    const filterDropdownRef = useRef<any>(null);

    useEffect(() => {
        const handleClickOutside = (e: any) => {
            if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target)) {
                setIsFilterDropdownOpen(false);
            }
        };
        const handleKeyDown = (e: any) => {
            if (e.key === 'Escape') setIsFilterDropdownOpen(false);
        };
        if (isFilterDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isFilterDropdownOpen]);

    const scenes = storyboard?.scenes || [];

    const displayedScenes = useMemo(() => {
        let base = filterSceneId ? scenes.filter((s: any) => s.id === filterSceneId) : scenes;
        if (!searchQuery.trim() && statusFilter === 'all') return base;

        const q = searchQuery.toLowerCase().trim();
        return base.map((sc: any) => {
            const matchingShots = (sc.shots || []).filter((sh: any) => {
                if (statusFilter !== 'all' && (sh.status || 'draft').toLowerCase() !== statusFilter) {
                    return false;
                }
                if (!q) return true;
                const text = `${sh.title || ''} ${sh.dialogue || ''} ${sh.visual_prompt || ''} ${sh.action?.description || sh.action || ''}`.toLowerCase();
                return text.includes(q);
            });
            return { ...sc, shots: matchingShots };
        }).filter((sc: any) => sc.shots.length > 0 || (!q && statusFilter === 'all'));
    }, [scenes, filterSceneId, searchQuery, statusFilter]);

    const generatingShotIds: Record<string, boolean> = {};
    for (const job of Object.values(activeJobs) as any[]) {
        if (job.shotId && ['QUEUED', 'PROCESSING'].includes(job.status)) {
            generatingShotIds[job.shotId] = true;
        }
    }

    const allFlattenedShots: any[] = [];
    for (const sc of scenes) {
        for (const sh of sc.shots || []) {
            allFlattenedShots.push({ ...sh, sceneNumber: sc.scene_number, sceneId: sc.id });
        }
    }

    const activeFilterOption = FILTER_OPTIONS.find((f) => f.id === statusFilter) || FILTER_OPTIONS[0]!;

    const statusCounts = useMemo<Record<string, number>>(() => {
        const counts: Record<string, number> = { all: allFlattenedShots.length };
        for (const sh of allFlattenedShots) {
            const st = (sh.status || 'draft').toLowerCase();
            counts[st] = (counts[st] || 0) + 1;
        }
        return counts;
    }, [allFlattenedShots]);

    if (scenes.length === 0) {
        return (
            <div className="canvas-empty-state">
                <div className="canvas-empty-icon">
                    <Film size={26} />
                </div>
                <h2 className="canvas-empty-title">Ready to Sequence Your Film</h2>
                <p className="canvas-empty-desc">
                    Turn a screenplay or creative prompt into scenes, generate visual keyframes for each shot, and preview the full animatic film.
                </p>

                <div className="canvas-empty-actions">
                    <button
                        type="button"
                        onClick={() => setOpenedDialog('breakdown')}
                        className="storyboard-btn storyboard-btn-primary"
                    >
                        <Sparkles size={14} />
                        <span>Prompt / Script to Storyboard</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onAddScene({ description: 'Scene 1: Establishing' })}
                        className="storyboard-btn storyboard-btn-secondary"
                    >
                        <Plus size={14} />
                        <span>Add Scene Manually</span>
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="storyboard-canvas-container">
            {/* Canvas Toolbar with Search, Filter & Scene Action */}
            <div className="storyboard-canvas-toolbar">
                {/* Global Search & Filter Bar */}
                <div className="canvas-search-filter-group">
                    <div className="canvas-search-box">
                        <Search size={13} className="canvas-search-icon" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search shots by dialogue, action, prompt..."
                            className="canvas-search-input"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="canvas-search-clear-btn"
                                title="Clear search"
                            >
                                <X size={11} />
                            </button>
                        )}
                    </div>

                    {/* Custom Styled Filter Dropdown */}
                    <div className="canvas-filter-dropdown-wrap" ref={filterDropdownRef}>
                        <button
                            type="button"
                            className={`canvas-filter-dropdown-btn ${isFilterDropdownOpen ? 'active' : ''} ${statusFilter !== 'all' ? 'has-filter' : ''}`}
                            onClick={() => setIsFilterDropdownOpen((prev) => !prev)}
                            title="Filter shots by status"
                        >
                            <Filter size={12} className="canvas-filter-icon" />
                            <span
                                className="canvas-filter-dot"
                                style={{ backgroundColor: activeFilterOption.color }}
                            />
                            <span className="canvas-filter-label">{activeFilterOption.label}</span>
                            {statusFilter !== 'all' && (
                                <span className="canvas-filter-count-badge">
                                    {statusCounts[statusFilter] || 0}
                                </span>
                            )}
                            <ChevronDown
                                size={12}
                                className={`canvas-filter-chevron ${isFilterDropdownOpen ? 'open' : ''}`}
                            />
                        </button>

                        {isFilterDropdownOpen && (
                            <div className="canvas-filter-dropdown-menu">
                                <div className="canvas-filter-menu-header">
                                    <span>Filter by Status</span>
                                    {statusFilter !== 'all' && (
                                        <button
                                            type="button"
                                            className="canvas-filter-reset-link"
                                            onClick={() => {
                                                setStatusFilter('all');
                                                setIsFilterDropdownOpen(false);
                                            }}
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                <div className="canvas-filter-options-list">
                                    {FILTER_OPTIONS.map((opt) => {
                                        const isSelected = statusFilter === opt.id;
                                        const count = statusCounts[opt.id] ?? 0;
                                        return (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                className={`canvas-filter-option ${isSelected ? 'selected' : ''}`}
                                                onClick={() => {
                                                    setStatusFilter(opt.id);
                                                    setIsFilterDropdownOpen(false);
                                                }}
                                            >
                                                <div className="canvas-filter-opt-left">
                                                    <span
                                                        className="canvas-filter-opt-dot"
                                                        style={{ backgroundColor: opt.color }}
                                                    />
                                                    <span className="canvas-filter-opt-label">{opt.label}</span>
                                                </div>
                                                <div className="canvas-filter-opt-right">
                                                    <span className="canvas-filter-opt-count">{count}</span>
                                                    {isSelected && <Check size={12} className="canvas-filter-check" />}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="canvas-toolbar-actions">
                    <span className="canvas-stats-pill">
                        {allFlattenedShots.length} Shots • {scenes.length} Scenes
                    </span>

                    <button
                        type="button"
                        onClick={() => onAddScene()}
                        className="canvas-add-scene-btn"
                        title="Add a new Scene to the Storyboard"
                    >
                        <Plus size={13} strokeWidth={2.5} />
                        <span>New Scene</span>
                    </button>
                </div>
            </div>

            {/* Columns Layout */}
            <div className="storyboard-canvas">
                {displayedScenes.map((scene: any, sceneIndex: any) => (
                    <SceneColumn
                        key={scene.id}
                        scene={scene}
                        sceneIndex={sceneIndex}
                        totalScenes={scenes.length}
                        onAddShot={onAddShot}
                        onUpdateScene={onUpdateScene}
                        onDeleteScene={onDeleteScene}
                        onDuplicateScene={onDuplicateScene}
                        onMoveScene={onMoveScene}
                        onPlayScene={onPlayScene}
                        onPlayShot={onPlayShot}
                        onDuplicateShot={onDuplicateShot}
                        onDeleteShot={onDeleteShot}
                        onMoveShot={onMoveShot}
                        onQuickGenerateShot={onQuickGenerateShot}
                        onUpdateShot={onUpdateShot}
                        onOpenDrawCanvas={(sh: any, sc: any) => setActiveDrawingShot({ shot: sh, scene: sc || scene })}
                        onOpenActionBuilder={(sc: any) => setActiveActionScene(sc || scene)}
                        generatingShotIds={generatingShotIds}
                        continuityIssues={continuityIssues}
                    />
                ))}

                <button
                    type="button"
                    onClick={() => onAddScene()}
                    className="storyboard-add-scene-col"
                    title="Add a new Scene to the Storyboard"
                >
                    <Plus size={20} />
                    <span style={{ fontSize: '11px', fontWeight: 600 }}>New Scene</span>
                </button>
            </div>

            {/* Scene Setup Metadata Dialog */}
            {activeEditingScene && (
                <SceneDetailsDialog
                    isOpen={!!activeEditingScene}
                    onClose={() => setActiveEditingScene(null)}
                    scene={activeEditingScene}
                    onUpdateScene={onUpdateScene}
                />
            )}

            {/* Interactive Frame Drawing & Annotation Studio Modal */}
            {activeDrawingShot && (
                <ShotFrameCanvasModal
                    isOpen={!!activeDrawingShot}
                    onClose={() => setActiveDrawingShot(null)}
                    shot={activeDrawingShot.shot}
                    scene={activeDrawingShot.scene}
                    onUpdateShot={onUpdateShot}
                    onQuickGenerate={onQuickGenerateShot}
                />
            )}

            {/* Action Set-Piece & Coverage Choreographer Modal */}
            {activeActionScene && (
                <ActionSequenceBuilderModal
                    isOpen={!!activeActionScene}
                    onClose={() => setActiveActionScene(null)}
                    scene={activeActionScene}
                    onCreateShot={onAddShot}
                />
            )}
        </div>
    );
}
