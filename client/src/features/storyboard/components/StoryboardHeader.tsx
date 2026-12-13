import React, { useState, useRef, useEffect } from 'react';
import {
    Sparkles,
    Layers,
    Clock,
    Tv,
    BookOpen,
    Download,
    Play,
    ChevronDown,
    Clapperboard,
    Palette,
    ClipboardList,
    ShieldCheck,
    Sliders,
    PanelLeft,
    Film,
    Menu
} from 'lucide-react';
import MenuIcon from '../../../assets/icons/Menu';
import StoryboardNavigationSidebar from './navigation/StoryboardNavigationSidebar';
import { useStoryboardUIStore } from '../state/useStoryboardUIStore';
import './StoryboardHeader.css';

export default function StoryboardHeader({
    storyboard,
    scenes = [],
    allShots = [],
    continuityScore = 100,
    continuityIssues = [],
    isCheckingContinuity = false,
    onCheckContinuity,
    onUpdateStoryboard,
    onCreateScene,
    onExportPdf,
    onExportJson,
    onExportTimeline,
    onConvertFlow,
    onPlayFullFilm,
    onToggleSidebar
}: any) {
    const {
        setPresentationMode,
        setOpenedDialog,
        toggleNavigationSidebar,
        navigationSidebarOpen,
        setNavigationSidebarOpen,
        activeView,
        setActiveView
    } = useStoryboardUIStore();

    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState(storyboard?.title || 'Untitled Storyboard');
    const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
    const exportMenuRef = useRef<any>(null);
    const [isStudioMenuOpen, setIsStudioMenuOpen] = useState(false);
    const studioMenuRef = useRef<any>(null);
    const [isPipelineDropdownOpen, setIsPipelineDropdownOpen] = useState(false);
    const pipelineMenuRef = useRef<any>(null);
    const navMenuRef = useRef<any>(null);

    useEffect(() => {
        const handleClickOutside = (e: any) => {
            if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
                setIsExportMenuOpen(false);
            }
            if (studioMenuRef.current && !studioMenuRef.current.contains(e.target)) {
                setIsStudioMenuOpen(false);
            }
            if (navMenuRef.current && !navMenuRef.current.contains(e.target)) {
                setNavigationSidebarOpen(false);
            }
            if (pipelineMenuRef.current && !pipelineMenuRef.current.contains(e.target)) {
                setIsPipelineDropdownOpen(false);
            }
        };
        const handleKeyDown = (e: any) => {
            if (e.key === 'Escape') {
                setIsPipelineDropdownOpen(false);
                setIsExportMenuOpen(false);
                setIsStudioMenuOpen(false);
                setNavigationSidebarOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [setNavigationSidebarOpen]);

    const handleSaveTitle = () => {
        setIsEditingTitle(false);
        const trimmed = titleInput.trim();
        if (trimmed && trimmed !== storyboard?.title) {
            onUpdateStoryboard?.({ title: trimmed });
        }
    };

    const shotsList = allShots && allShots.length > 0 ? allShots : scenes.flatMap((sc: any) => sc.shots || []);
    const totalRuntime = shotsList.reduce((acc: any, s: any) => acc + (parseFloat(s.duration) || 3), 0);

    const PIPELINE_STEPS = [
        {
            number: 1,
            title: 'Script & Beats',
            subtitle: 'Screenplay to dramatic beats',
            action: () => setActiveView('script'),
            isActive: activeView === 'script'
        },
        {
            number: 2,
            title: 'Shot Framing',
            subtitle: 'Multi-column scene sequencing',
            action: () => setActiveView('grid'),
            isActive: activeView === 'grid' || activeView === 'canvas'
        },
        {
            number: 3,
            title: 'AI Director',
            subtitle: 'Cinematic coverage & pacing',
            action: () => setOpenedDialog('director'),
            isActive: false
        },
        {
            number: 4,
            title: 'Continuity QC',
            subtitle: '180° line, eyelines & lighting',
            badge: `${continuityScore}%`,
            badgeType: continuityScore >= 80 ? 'good' : 'warn',
            action: () => setOpenedDialog('continuity'),
            isActive: false
        },
        {
            number: 5,
            title: 'Generate Media',
            subtitle: 'AI keyframes, video & audio',
            action: () => setOpenedDialog('generate'),
            isActive: false
        },
        {
            number: 6,
            title: 'Screening & Animatic',
            subtitle: 'Play sequenced film with audio',
            action: () => {
                if (onPlayFullFilm) {
                    onPlayFullFilm();
                } else {
                    setOpenedDialog('animatic');
                }
            },
            isActive: false
        },
        {
            number: 7,
            title: '3D / VFX Handoff',
            subtitle: 'Previs & timeline export',
            action: () => setOpenedDialog('vfx_handoff'),
            isActive: false
        },
        {
            number: 8,
            title: 'Review & Approvals',
            subtitle: 'Director sign-off & feedback',
            action: () => setOpenedDialog('collab_review'),
            isActive: false
        }
    ];

    return (
        <header className="storyboard-header">
            {/* ─── 1. Left Section: Sidebar Toggle, Return & Project Title ─── */}
            <div className="header-left-cluster">
                {onToggleSidebar && (
                    <button
                        type="button"
                        onClick={onToggleSidebar}
                        className="header-app-sidebar-toggle-btn"
                        title="Toggle App Navigation Menu"
                        aria-label="Toggle App Sidebar"
                    >
                        <Menu size={16} />
                    </button>
                )}

                {/* More / Story Navigator Dropdown Menu */}
                <div className="header-nav-menu-wrapper" ref={navMenuRef}>
                    <button
                        type="button"
                        onClick={toggleNavigationSidebar}
                        className={`header-navigator-toggle-btn header-more-menu-btn ${navigationSidebarOpen ? 'active' : ''}`}
                        title="More Options & Story Navigator"
                        aria-label="Toggle Story & Project Menu"
                        aria-expanded={navigationSidebarOpen}
                    >
                        <MenuIcon size={15} />
                        <span>More</span>
                        <ChevronDown size={11} className={`header-menu-chevron ${navigationSidebarOpen ? 'open' : ''}`} />
                    </button>

                    {navigationSidebarOpen && (
                        <div className="storyboard-nav-dropdown-menu">
                            <StoryboardNavigationSidebar
                                storyboard={storyboard}
                                scenes={scenes}
                                onCreateScene={onCreateScene}
                                onClose={() => setNavigationSidebarOpen(false)}
                                isDropdown={true}
                            />
                        </div>
                    )}
                </div>

                <div className="header-title-breadcrumb">
                    {isEditingTitle ? (
                        <input
                            type="text"
                            value={titleInput}
                            onChange={(e) => setTitleInput(e.target.value)}
                            onBlur={handleSaveTitle}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                            autoFocus
                            className="storyboard-title-input"
                        />
                    ) : (
                        <div
                            onClick={() => {
                                setTitleInput(storyboard?.title || 'Untitled');
                                setIsEditingTitle(true);
                            }}
                            className="storyboard-title-display-wrap"
                            title="Click to rename project"
                        >
                            <span className="storyboard-title-display">
                                {storyboard?.title || 'Untitled Storyboard'}
                            </span>
                        </div>
                    )}
                </div>

                {/* Production Pipeline Dropdown (Simple design instead of below nav) */}
                <div className="header-pipeline-dropdown-wrapper" ref={pipelineMenuRef}>
                    <button
                        type="button"
                        className={`header-pipeline-toggle-btn ${isPipelineDropdownOpen ? 'active' : ''}`}
                        onClick={() => setIsPipelineDropdownOpen((prev) => !prev)}
                        title="Production Pipeline (8 Steps)"
                        aria-expanded={isPipelineDropdownOpen}
                    >
                        <Sparkles size={12} className="pipeline-icon" />
                        <span className="pipeline-title">Production Pipeline</span>
                        <span className="pipeline-steps-pill">8 Steps</span>
                        <ChevronDown size={11} className={`pipeline-chevron ${isPipelineDropdownOpen ? 'open' : ''}`} />
                    </button>

                    {isPipelineDropdownOpen && (
                        <div className="header-pipeline-dropdown-menu">
                            <div className="pipeline-dropdown-header">
                                <span className="pipeline-dropdown-title">Production Pipeline</span>
                                <span className="pipeline-steps-badge">8 Steps</span>
                            </div>
                            <div className="pipeline-dropdown-list">
                                {PIPELINE_STEPS.map((step) => (
                                    <button
                                        key={step.number}
                                        type="button"
                                        className={`pipeline-dropdown-item ${step.isActive ? 'active' : ''}`}
                                        onClick={() => {
                                            setIsPipelineDropdownOpen(false);
                                            step.action();
                                        }}
                                    >
                                        <span className="pipeline-step-num">{step.number}</span>
                                        <div className="pipeline-step-info">
                                            <span className="pipeline-step-name">{step.title}</span>
                                            <span className="pipeline-step-desc">{step.subtitle}</span>
                                        </div>
                                        {step.badge && (
                                            <span className={`pipeline-step-badge ${step.badgeType || ''}`}>
                                                {step.badge}
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ─── 2. Right Section: AI Pipeline, Studio Tools & Export ─── */}
            <div className="header-right-cluster">
                {/* 1. AI Director Quick Trigger */}
                <button
                    type="button"
                    onClick={() => setOpenedDialog('director')}
                    className="header-btn-ai-director"
                    title="AI Director Shot Planning, Coverage & Pacing"
                >
                    <Clapperboard size={13} />
                    <span>AI Director</span>
                </button>

                {/* 2. Generate All Shots Batch Trigger */}
                <button
                    type="button"
                    onClick={() => setOpenedDialog('generate')}
                    className="header-btn-batch-generate"
                    title="Generate images or videos for all storyboard shots"
                >
                    <Sparkles size={13} />
                    <span>Generate Shots</span>
                </button>

                {/* 3. Play Film Screening Preview */}
                <button
                    type="button"
                    onClick={() => onPlayFullFilm ? onPlayFullFilm() : setOpenedDialog('animatic')}
                    className="header-btn-screen-film"
                    title="Screen Full Film Animatic & Shot Sequence"
                >
                    <Play size={12} fill="currentColor" />
                    <span>Play Film</span>
                </button>

                {/* 4. Studio Tools Dropdown (Continuity QC, AI Director, Breakdown, Bibles, Versions) */}
                <div className="studio-menu-wrapper" ref={studioMenuRef}>
                    <button
                        type="button"
                        onClick={() => setIsStudioMenuOpen(!isStudioMenuOpen)}
                        className={`header-action-btn ${isStudioMenuOpen ? 'active' : ''}`}
                        title="Studio Tools & Continuity"
                    >
                        <Sliders size={13} />
                        <span>Studio Tools</span>
                        {continuityIssues.length > 0 && (
                            <span className="header-continuity-pill-badge">{continuityIssues.length}</span>
                        )}
                        <ChevronDown size={11} style={{ opacity: 0.7 }} />
                    </button>

                    {isStudioMenuOpen && (
                        <div className="storyboard-studio-menu">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('continuity');
                                }}
                                className="studio-menu-item"
                            >
                                <ShieldCheck size={14} style={{ color: continuityScore >= 80 ? '#10b981' : '#f59e0b' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">
                                        Continuity QC Audit
                                        <span className="studio-score-tag">{continuityScore}%</span>
                                    </span>
                                    <span className="studio-menu-item-sub">
                                        {continuityIssues.length === 0 ? 'All 180° rules & eyelines verified' : `${continuityIssues.length} issues detected`}
                                    </span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('director');
                                }}
                                className="studio-menu-item"
                            >
                                <Clapperboard size={14} style={{ color: '#0284c7' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">AI Director & Coverage</span>
                                    <span className="studio-menu-item-sub">Shot recommendations & visual pacing</span>
                                </div>
                            </button>

                            <div className="studio-menu-divider" />

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('breakdown');
                                }}
                                className="studio-menu-item"
                            >
                                <Sparkles size={14} style={{ color: '#0ea5e9' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Script Breakdown</span>
                                    <span className="studio-menu-item-sub">Auto-generate scenes & shot list</span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('bibles');
                                }}
                                className="studio-menu-item"
                            >
                                <BookOpen size={14} style={{ color: '#6366f1' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Production Bibles</span>
                                    <span className="studio-menu-item-sub">Characters, locations & prop profiles</span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('visualBible');
                                }}
                                className="studio-menu-item"
                            >
                                <Palette size={14} style={{ color: '#d97706' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Visual Style Bible</span>
                                    <span className="studio-menu-item-sub">Aesthetics, palettes & cinema lenses</span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('production');
                                }}
                                className="studio-menu-item"
                            >
                                <ClipboardList size={14} style={{ color: '#16a34a' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Production Sheet</span>
                                    <span className="studio-menu-item-sub">Shot schedules & call reports</span>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setOpenedDialog('version');
                                }}
                                className="studio-menu-item"
                            >
                                <Clock size={14} style={{ color: '#8b5cf6' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Version History</span>
                                    <span className="studio-menu-item-sub">Snapshots, director cuts & rollback</span>
                                </div>
                            </button>

                            <div className="studio-menu-divider" />

                            <button
                                type="button"
                                onClick={() => {
                                    setIsStudioMenuOpen(false);
                                    setPresentationMode(true);
                                }}
                                className="studio-menu-item"
                            >
                                <Tv size={14} style={{ color: '#a855f7' }} />
                                <div className="studio-menu-item-text">
                                    <span className="studio-menu-item-title">Pitch Deck Mode</span>
                                    <span className="studio-menu-item-sub">Fullscreen cinematic presentation</span>
                                </div>
                            </button>
                        </div>
                    )}
                </div>

                {/* 5. Export Dropdown */}
                <div className="export-menu-wrapper" ref={exportMenuRef}>
                    <button
                        type="button"
                        onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                        className="header-export-btn"
                        title="Export Shot Sheet or Animatic"
                    >
                        <Download size={13} />
                        <span>Export</span>
                        <ChevronDown size={11} style={{ opacity: 0.7 }} />
                    </button>

                    {isExportMenuOpen && (
                        <div className="storyboard-export-menu">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsExportMenuOpen(false);
                                    setOpenedDialog('export');
                                }}
                                className="export-menu-item"
                            >
                                <Download size={14} style={{ color: '#0ea5e9' }} />
                                <span>Export Hub (PDF, CSV, Fountain, JSON)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsExportMenuOpen(false);
                                    onExportPdf?.();
                                }}
                                className="export-menu-item"
                            >
                                <Download size={14} style={{ color: '#0284c7' }} />
                                <span>Export PDF Shot Sheet</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsExportMenuOpen(false);
                                    setOpenedDialog('animatic');
                                }}
                                className="export-menu-item"
                            >
                                <Play size={14} style={{ color: '#10b981' }} />
                                <span>Play Animatic Video</span>
                            </button>

                            <div className="export-menu-divider" />

                            <button
                                type="button"
                                onClick={() => {
                                    setIsExportMenuOpen(false);
                                    onExportTimeline?.();
                                }}
                                className="export-menu-item"
                            >
                                <Clock size={14} style={{ color: '#6366f1' }} />
                                <span>Handoff to Video Editor</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
