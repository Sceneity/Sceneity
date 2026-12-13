import React, { useState, useMemo } from 'react';
import {
    FileText,
    Users,
    MapPin,
    Package,
    ChevronDown,
    ChevronRight,
    ChevronLeft,
    Plus,
    Film,
    Clock,
    Layers,
    Sparkles,
    Eye,
    Shirt,
    Globe,
    Palette,
    Database,
    Cpu,
    Car,
    Box,
    MessageSquare,
    X
} from 'lucide-react';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import './StoryboardNavigationSidebar.css';

export default function StoryboardNavigationSidebar({
    storyboard,
    scenes = [],
    onCreateScene,
    onClose,
    isDropdown = false
}: any) {
    const {
        activeView,
        setActiveView,
        filterSceneId,
        setFilterSceneId,
        selectedSceneId,
        setSelectedSceneId,
        openedDialog,
        setOpenedDialog,
        bibleTab,
        setBibleTab,
        navigationSidebarOpen,
        toggleNavigationSidebar
    } = useStoryboardUIStore();

    // Group scenes into sequences (either by sequence_number/sequence_name or default chunks of 3)
    const sequences = useMemo(() => {
        if (!scenes || scenes.length === 0) return [];

        const hasCustomSeq = scenes.some((s: any) => s.sequence_name || s.sequence_number);
        if (hasCustomSeq) {
            const map = new Map();
            scenes.forEach((sc: any, idx: any) => {
                const seqKey = sc.sequence_name || `Sequence ${String(sc.sequence_number || 1).padStart(2, '0')}`;
                if (!map.has(seqKey)) {
                    map.set(seqKey, { title: seqKey, scenes: [] });
                }
                map.get(seqKey).scenes.push({ ...sc, index: idx });
            });
            return Array.from(map.values());
        }

        // Automatic sequences: chunk scenes 3 per sequence
        const chunkSize = 3;
        const result = [];
        for (let i = 0; i < scenes.length; i += chunkSize) {
            const seqIndex = Math.floor(i / chunkSize) + 1;
            result.push({
                title: `Sequence ${String(seqIndex).padStart(2, '0')}`,
                scenes: scenes.slice(i, i + chunkSize).map((sc: any, offset: any) => ({ ...sc, index: i + offset }))
            });
        }
        return result;
    }, [scenes]);

    // Keep track of collapsed sequences
    const [collapsedSeqs, setCollapsedSeqs] = useState<Record<string, any>>({});

    const toggleSequence = (seqTitle: any) => {
        setCollapsedSeqs((prev) => ({
            ...prev,
            [seqTitle]: !prev[seqTitle]
        }));
    };

    const handleClose = () => {
        if (onClose) {
            onClose();
        } else {
            toggleNavigationSidebar();
        }
    };

    const handleSelectScene = (sceneId: any) => {
        setSelectedSceneId(sceneId);
        setFilterSceneId(sceneId);
        // Switch to grid view if in another view
        if (!['grid', 'canvas', 'script_storyboard'].includes(activeView)) {
            setActiveView('grid');
        }
        if (isDropdown) onClose?.();
    };

    const handleViewAllScenes = () => {
        setSelectedSceneId(null);
        setFilterSceneId(null);
        if (!['grid', 'canvas', 'script_storyboard'].includes(activeView)) {
            setActiveView('grid');
        }
        if (isDropdown) onClose?.();
    };

    const handleOpenScript = () => {
        setActiveView('script');
        if (isDropdown) onClose?.();
    };

    const handleOpenBible = (tab: any) => {
        setBibleTab(tab);
        setOpenedDialog('bibles');
        if (isDropdown) onClose?.();
    };

    const handleOpenDialog = (dialogName: any) => {
        setOpenedDialog(dialogName);
        if (isDropdown) onClose?.();
    };

    if (!isDropdown && !navigationSidebarOpen) {
        return null;
    }

    return (
        <aside className={`storyboard-nav-sidebar ${isDropdown ? 'in-dropdown' : ''}`}>
            {/* 0. Top Sidebar Header with Collapse / Close Button */}
            <div className="nav-sidebar-header-bar">
                <div className="nav-sidebar-header-title">
                    <Film size={13} className="nav-sidebar-header-icon" />
                    <span>STORY & PROJECT MENU</span>
                </div>
                <button
                    type="button"
                    onClick={handleClose}
                    className="nav-sidebar-collapse-btn"
                    title={isDropdown ? 'Close Menu' : 'Collapse Navigator'}
                    aria-label="Close navigation"
                >
                    {isDropdown ? <X size={13} /> : <ChevronLeft size={14} />}
                </button>
            </div>
            {/* 1. PROJECT LEVEL ENTITIES */}
            <div className="nav-sidebar-section">
                <div className="nav-section-header">
                    <span className="nav-section-title">PROJECT</span>
                    <button
                        type="button"
                        onClick={() => {
                            setOpenedDialog('create_storyboard');
                            if (isDropdown) onClose?.();
                        }}
                        className="nav-add-scene-btn"
                        title="Create New Storyboard (+)"
                    >
                        <Plus size={10} />
                        <span>New</span>
                    </button>
                </div>
                <nav className="nav-links-list">
                    <button
                        type="button"
                        onClick={handleOpenScript}
                        className={`nav-link-item ${activeView === 'script' ? 'active' : ''}`}
                    >
                        <FileText size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Script</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('characters')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'characters' ? 'active' : ''}`}
                    >
                        <Users size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Characters</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('locations')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'locations' ? 'active' : ''}`}
                    >
                        <MapPin size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Locations</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('props')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'props' ? 'active' : ''}`}
                    >
                        <Package size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Props</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('vehicles')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'vehicles' ? 'active' : ''}`}
                    >
                        <Car size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Vehicles</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('creatures')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'creatures' ? 'active' : ''}`}
                    >
                        <Sparkles size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Creatures & VFX</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('costumes')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'costumes' ? 'active' : ''}`}
                    >
                        <Shirt size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Costumes</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('world')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'world' ? 'active' : ''}`}
                    >
                        <Globe size={14} className="nav-link-icon" />
                        <span className="nav-link-label">World Bible</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('style')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'style' ? 'active' : ''}`}
                    >
                        <Palette size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Style Bible</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenBible('library')}
                        className={`nav-link-item ${openedDialog === 'bibles' && bibleTab === 'library' ? 'active' : ''}`}
                    >
                        <Database size={14} className="nav-link-icon" />
                        <span className="nav-link-label">Asset Library</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenDialog('director')}
                        className={`nav-link-item highlight-intelligence ${openedDialog === 'director' ? 'active' : ''}`}
                    >
                        <Cpu size={14} className="nav-link-icon text-teal-400" />
                        <span className="nav-link-label">Model Router & AI</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenDialog('vfx_handoff')}
                        className={`nav-link-item ${openedDialog === 'vfx_handoff' ? 'active' : ''}`}
                        title="3D Previs, USD camera schemas & VFX simulations"
                    >
                        <Box size={14} className="nav-link-icon text-sky-400" />
                        <span className="nav-link-label">3D & VFX Handoff</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleOpenDialog('collab_review')}
                        className={`nav-link-item ${openedDialog === 'collab_review' ? 'active' : ''}`}
                        title="Pinned frame feedback, Director sign-offs & review links"
                    >
                        <MessageSquare size={14} className="nav-link-icon text-purple-400" />
                        <span className="nav-link-label">Review & Approvals</span>
                    </button>
                </nav>
            </div>

            {/* 2. STORY STRUCTURE (SEQUENCES & SCENES) */}
            <div className="nav-sidebar-section story-section">
                <div className="nav-section-header">
                    <div className="nav-section-title-wrap">
                        <span className="nav-section-title">STORY</span>
                        <span className="nav-scenes-counter">{scenes.length}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            onCreateScene?.();
                            if (isDropdown) onClose?.();
                        }}
                        className="nav-add-scene-btn"
                        title="Add New Scene"
                    >
                        <Plus size={13} />
                        <span>Scene</span>
                    </button>
                </div>

                {/* View All Scenes button */}
                <button
                    type="button"
                    onClick={handleViewAllScenes}
                    className={`nav-all-scenes-btn ${filterSceneId === null ? 'active' : ''}`}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Layers size={13} />
                        <span>All Scenes</span>
                    </div>
                    <span className="nav-total-shots-pill">
                        {scenes.reduce((sum: any, sc: any) => sum + (sc.shots?.length || 0), 0)} shots
                    </span>
                </button>

                {/* Sequences Tree */}
                <div className="nav-sequences-tree">
                    {sequences.map((seq) => {
                        const isCollapsed = !!collapsedSeqs[seq.title];
                        const seqShotsCount = seq.scenes.reduce((sum: any, sc: any) => sum + (sc.shots?.length || 0), 0);
                        const seqDuration = seq.scenes.reduce(
                            (sum: any, sc: any) => sum + (sc.shots || []).reduce((s: any, sh: any) => s + (parseFloat(sh.duration) || 3), 0),
                            0
                        );

                        return (
                            <div key={seq.title} className="nav-sequence-group">
                                <div
                                    className="nav-sequence-header"
                                    onClick={() => toggleSequence(seq.title)}
                                >
                                    <div className="nav-seq-title-left">
                                        {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                                        <span className="nav-seq-title">{seq.title}</span>
                                    </div>
                                    <span className="nav-seq-meta">
                                        {seqShotsCount}s • {seqDuration.toFixed(0)}s
                                    </span>
                                </div>

                                {!isCollapsed && (
                                    <div className="nav-scenes-list">
                                        {seq.scenes.map((scene: any) => {
                                            const isActive = filterSceneId === scene.id || selectedSceneId === scene.id;
                                            const sceneShots = scene.shots || [];
                                            const sceneDuration = sceneShots.reduce(
                                                (sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3),
                                                0
                                            );
                                            const sceneNum = scene.scene_number || (scene.index + 1);

                                            return (
                                                <button
                                                    key={scene.id}
                                                    type="button"
                                                    onClick={() => handleSelectScene(scene.id)}
                                                    className={`nav-scene-item ${isActive ? 'active' : ''}`}
                                                    title={scene.description || `Scene ${sceneNum}`}
                                                >
                                                    <div className="nav-scene-item-left">
                                                        <span className="nav-scene-indicator">
                                                            {isActive ? '●' : '○'}
                                                        </span>
                                                        <span className="nav-scene-label">
                                                            Scene {String(sceneNum).padStart(2, '0')}
                                                        </span>
                                                        {scene.int_ext && (
                                                            <span className="nav-scene-intext-mini">
                                                                {scene.int_ext}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="nav-scene-item-right">
                                                        <span className="nav-scene-shots-count">
                                                            {sceneShots.length}
                                                        </span>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </aside>
    );
}
