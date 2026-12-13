import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { togglePageSidebar } from '../../utils/togglePageSidebar';
import { 
    Film, Sparkles, Plus, Loader2, Search, Trash2, 
    Copy, Clock, AlertCircle, ArrowRight, Video, Check,
    PanelLeft, SlidersHorizontal, Filter, X, Eye, Clapperboard,
    Compass, Sparkle
} from 'lucide-react';
import { toast } from 'react-toastify';
import storyboardApi from './api/storyboardApi';
import { useStoryboard } from './hooks/useStoryboard';
import { useScenes } from './hooks/useScenes';
import { useShots } from './hooks/useShots';
import { useGeneration } from './hooks/useGeneration';
import { useContinuity } from './hooks/useContinuity';
import StoryboardWorkspace from './components/StoryboardWorkspace';
import CreateStoryboardModal from './components/CreateStoryboardModal';
import { CREATIVE_PRESETS } from './constants/storyboardConstants';
import './StoryboardPage.css';

export default function StoryboardPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);

    // Auto-close / collapse desktop sidebar on route navigation
    useEffect(() => {
        setIsDesktopSidebarOpen(false);
    }, [location.pathname]);

    return (
        <div className="storyboard-layout">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onNewChat={() => navigate('/')}
                onVideoClick={() => navigate('/video')}
                onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
                isDesktopOpen={isDesktopSidebarOpen}
                onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
            />

            <div className="storyboard-page-container">
                {id ? (
                    <ActiveStoryboardContainer
                        storyboardId={id}
                        onToggleSidebar={() => togglePageSidebar(setSidebarOpen, setIsDesktopSidebarOpen)}
                    />
                ) : (
                    <StoryboardHubView
                        onToggleSidebar={() => togglePageSidebar(setSidebarOpen, setIsDesktopSidebarOpen)}
                    />
                )}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Active Storyboard Container (Clean Domain Hooks Integration)
// ─────────────────────────────────────────────────────────────
function ActiveStoryboardContainer({ storyboardId, onToggleSidebar }: any) {
    const navigate = useNavigate();
    const {
        storyboard,
        setStoryboard,
        isLoading,
        error,
        refetch,
        updateStoryboard
    } = useStoryboard(storyboardId);

    const {
        addScene,
        updateScene,
        deleteScene,
        reorderScenes,
        duplicateScene
    } = useScenes(storyboardId, { storyboard, setStoryboard, refetch });

    const {
        addShot,
        updateShot,
        deleteShot,
        duplicateShot,
        reorderShots,
        moveShotCrossScene
    } = useShots({ storyboard, setStoryboard, refetch });

    const {
        activeJobs,
        generateShot
    } = useGeneration({ refetch });

    const {
        continuityData,
        isChecking: isCheckingContinuity,
        isFixing: isFixingContinuity,
        checkContinuity,
        autoFixIssue,
        autoFixAll
    } = useContinuity(storyboardId, { refetchStoryboard: refetch });

    if (isLoading) {
        return (
            <div className="storyboard-loading-screen">
                <Loader2 size={36} className="animate-spin text-[#106876]" />
                <h3 className="storyboard-loading-title">Loading Storyboard Workspace...</h3>
                <p className="storyboard-loading-subtitle">Restoring scenes, optics, and continuity engine...</p>
            </div>
        );
    }

    if (error || !storyboard) {
        return (
            <div className="storyboard-error-screen">
                <div className="storyboard-error-icon">
                    <AlertCircle size={28} />
                </div>
                <h2 className="storyboard-error-title">Storyboard Not Found</h2>
                <p className="storyboard-error-desc">
                    {error || "The requested storyboard project could not be found or has been deleted."}
                </p>
                <button
                    onClick={() => navigate('/storyboard')}
                    className="storyboard-btn storyboard-btn-primary"
                >
                    Return to Storyboards
                </button>
            </div>
        );
    }

    return (
        <StoryboardWorkspace
            storyboard={storyboard}
            scenes={storyboard.scenes || []}
            activeJobs={activeJobs}
            continuityIssues={continuityData?.issues || []}
            continuityScore={continuityData?.score ?? 100}
            onToggleSidebar={onToggleSidebar}
            onUpdateStoryboard={updateStoryboard}
            onCreateScene={addScene}
            onUpdateScene={updateScene}
            onDeleteScene={deleteScene}
            onDuplicateScene={duplicateScene}
            onReorderScenes={reorderScenes}
            onCreateShot={addShot}
            onUpdateShot={updateShot}
            onDeleteShot={deleteShot}
            onDuplicateShot={duplicateShot}
            onReorderShots={reorderShots}
            onMoveShot={moveShotCrossScene}
            onRunGeneration={(shotId: any, options: any) => generateShot(shotId, options?.outputType || 'image', options)}
            onCheckContinuity={checkContinuity}
            onAutoFixIssue={autoFixIssue}
            onAutoFixAll={autoFixAll}
            isCheckingContinuity={isCheckingContinuity}
            isFixingContinuity={isFixingContinuity}
            onRefreshAll={refetch}
        />
    );
}

// ─────────────────────────────────────────────────────────────
// Storyboard Project Hub View (List, Search, Create, Import)
// ─────────────────────────────────────────────────────────────
function StoryboardHubView({ onToggleSidebar }: any) {
    const navigate = useNavigate();
    const [storyboards, setStoryboards] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [aspectFilter, setAspectFilter] = useState('ALL');
    const [sortBy, setSortBy] = useState('recent');
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const loadStoryboards = async () => {
        setIsLoading(true);
        try {
            const res = await storyboardApi.list();
            setStoryboards(res.data?.data || res.data || []);
        } catch (err) {
            console.error('Failed to load storyboards:', err);
            toast.error('Failed to load projects');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadStoryboards();
    }, []);

    const handleDuplicate = async (e: any, sbId: any) => {
        e.stopPropagation();
        try {
            await storyboardApi.duplicate(sbId);
            toast.success('Storyboard duplicated');
            loadStoryboards();
        } catch (err) {
            console.error('Failed to duplicate:', err);
            toast.error('Failed to duplicate project');
        }
    };

    const handleDelete = async (e: any, sbId: any) => {
        e.stopPropagation();
        if (!window.confirm('Delete this storyboard? This action cannot be undone.')) return;
        try {
            await storyboardApi.delete(sbId);
            toast.info('Storyboard deleted');
            loadStoryboards();
        } catch (err) {
            console.error('Failed to delete:', err);
            toast.error('Failed to delete storyboard');
        }
    };

    // Filter and Sort storyboards
    const filtered = useMemo(() => {
        return storyboards
            .filter((sb) => {
                if (aspectFilter !== 'ALL' && sb.aspect_ratio !== aspectFilter) return false;
                if (!searchQuery.trim()) return true;
                const q = searchQuery.toLowerCase();
                return (
                    (sb.title && sb.title.toLowerCase().includes(q)) ||
                    (sb.prompt && sb.prompt.toLowerCase().includes(q)) ||
                    (sb.style && sb.style.toLowerCase().includes(q))
                );
            })
            .sort((a, b) => {
                if (sortBy === 'recent') {
                    return new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime();
                }
                if (sortBy === 'newest') {
                    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
                }
                if (sortBy === 'title') {
                    return (a.title || '').localeCompare(b.title || '');
                }
                if (sortBy === 'shots') {
                    return (Number(b.shot_count) || 0) - (Number(a.shot_count) || 0);
                }
                return 0;
            });
    }, [storyboards, searchQuery, aspectFilter, sortBy]);

    return (
        <div className="storyboard-hub-root">
            {/* 1. Clean Hub Header Bar */}
            <header className="storyboard-hub-header">
                <div className="hub-header-left">
                    <button
                        type="button"
                        onClick={onToggleSidebar}
                        className="storyboard-sidebar-toggle-btn"
                        title="Toggle Navigation Sidebar"
                    >
                        <PanelLeft size={16} />
                    </button>

                    <div className="hub-brand-cluster">
                        <div className="hub-brand-logo">
                            <Clapperboard size={15} />
                        </div>
                        <div className="hub-brand-text">
                            <span className="hub-brand-title">Sceneity</span>
                            <span className="hub-brand-sep">/</span>
                            <span className="hub-brand-section">Storyboards</span>
                        </div>
                    </div>
                </div>

                <div className="hub-header-right">
                    <button
                        type="button"
                        onClick={() => setIsCreateOpen(true)}
                        className="storyboard-btn storyboard-btn-primary hub-create-top-btn"
                    >
                        <Plus size={14} />
                        <span>New Storyboard</span>
                    </button>
                </div>
            </header>

            {/* 2. Scrollable Hub Content */}
            <div className="storyboard-hub-body">
                <div className="storyboard-hub-container">
                    {/* Streamlined Filter & Search Toolbar */}
                    <div className="hub-toolbar-bar">
                        <div className="hub-search-wrapper">
                            <Search size={14} className="hub-search-icon" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search projects by title, style or premise..."
                                className="hub-search-input"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="hub-search-clear"
                                    type="button"
                                    aria-label="Clear search"
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>

                        {/* Aspect Ratio Filter Pills */}
                        <div className="hub-filter-pills">
                            {['ALL', '16:9', '9:16', '2.39:1', '1:1'].map((asp) => (
                                <button
                                    key={asp}
                                    type="button"
                                    onClick={() => setAspectFilter(asp)}
                                    className={`hub-filter-pill ${aspectFilter === asp ? 'active' : ''}`}
                                >
                                    {asp === 'ALL' ? 'All' : asp}
                                </button>
                            ))}
                        </div>

                        {/* Sort Selector */}
                        <div className="hub-sort-wrapper">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="hub-sort-select"
                            >
                                <option value="recent">Recently updated</option>
                                <option value="newest">Newest first</option>
                                <option value="title">Alphabetical (A-Z)</option>
                                <option value="shots">Most shots</option>
                            </select>
                        </div>
                    </div>

                    {/* Storyboard Projects Grid */}
                    {isLoading ? (
                        <div className="hub-empty-container">
                            <Loader2 size={28} className="animate-spin text-[#106876]" />
                            <span className="hub-loading-label">Loading your storyboards...</span>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="hub-empty-container">
                            <div className="hub-empty-icon">
                                <Film size={24} />
                            </div>
                            <h3 className="hub-empty-title">
                                {searchQuery ? 'No matching storyboards' : 'No storyboards yet'}
                            </h3>
                            <p className="hub-empty-desc">
                                {searchQuery
                                    ? 'Try adjusting your search terms or filter settings.'
                                    : 'Create your first storyboard to start laying out scenes, camera shots, and continuity.'}
                            </p>
                            <button
                                onClick={() => setIsCreateOpen(true)}
                                className="storyboard-btn storyboard-btn-primary"
                                type="button"
                            >
                                <Plus size={14} />
                                <span>Create Storyboard</span>
                            </button>
                        </div>
                    ) : (
                        <div className="storyboards-grid">
                            {/* Fast New Project Card */}
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(true)}
                                className="storyboard-create-quick-card"
                            >
                                <div className="create-card-inner">
                                    <div className="create-card-icon-wrap">
                                        <Plus size={20} />
                                    </div>
                                    <span className="create-card-title">New Project</span>
                                    <span className="create-card-desc">Start a blank cinematic storyboard</span>
                                </div>
                            </button>

                            {filtered.map((sb) => {
                                const coverImg = sb.cover_image || sb.thumbnail_url || sb.coverImage;
                                const sceneCount = Number(sb.scene_count) || 0;
                                const shotCount = Number(sb.shot_count) || 0;

                                return (
                                    <div
                                        key={sb.id}
                                        onClick={() => navigate(`/storyboard/${sb.id}`)}
                                        className="storyboard-card"
                                    >
                                        {/* 16:9 Thumbnail Preview Container */}
                                        <div className="storyboard-card-thumb-wrap">
                                            {coverImg ? (
                                                <img
                                                    src={coverImg}
                                                    alt={sb.title}
                                                    className="storyboard-card-thumb-img"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="storyboard-card-thumb-placeholder">
                                                    <Clapperboard size={22} />
                                                    <span className="thumb-placeholder-style">
                                                        {sb.style || 'Cinematic'}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Badges */}
                                            <div className="storyboard-card-badges-row">
                                                <span className="storyboard-card-badge">
                                                    {sb.aspect_ratio || '16:9'}
                                                </span>
                                                <span className="storyboard-card-badge light">
                                                    {sb.style || 'Cinematic'}
                                                </span>
                                            </div>

                                            {/* Hover Action */}
                                            <div className="storyboard-card-hover-mask">
                                                <span className="storyboard-card-open-btn">
                                                    <span>Open Workspace</span>
                                                    <ArrowRight size={12} />
                                                </span>
                                            </div>
                                        </div>

                                        {/* Card Metadata & Actions */}
                                        <div className="storyboard-card-body">
                                            <div className="storyboard-card-info">
                                                <h3 className="storyboard-card-title">
                                                    {sb.title || 'Untitled Storyboard'}
                                                </h3>
                                                <p className="storyboard-card-prompt">
                                                    {sb.prompt || 'No synopsis added yet. Click to sequence shots.'}
                                                </p>
                                            </div>

                                            <div className="storyboard-card-footer">
                                                <div className="storyboard-card-counts">
                                                    <span>{sceneCount} {sceneCount === 1 ? 'scene' : 'scenes'}</span>
                                                    <span className="counts-sep">•</span>
                                                    <span>{shotCount} {shotCount === 1 ? 'shot' : 'shots'}</span>
                                                </div>

                                                <div className="storyboard-card-actions">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDuplicate(e, sb.id)}
                                                        className="card-action-icon-btn"
                                                        title="Duplicate Storyboard"
                                                        aria-label="Duplicate"
                                                    >
                                                        <Copy size={12} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => handleDelete(e, sb.id)}
                                                        className="card-action-icon-btn danger"
                                                        title="Delete Storyboard"
                                                        aria-label="Delete"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Create Storyboard Modal */}
            <CreateStoryboardModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
            />
        </div>
    );
}
