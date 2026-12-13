import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    GitFork, ChevronDown, Sparkles, Cloud, CloudOff, MessageSquare, 
    Folder, Share2, Plus, Download, Upload, Check, Loader2,
    Trash2, Eraser, Search, Map as MapIcon, HelpCircle, BookOpen, Coins, Database,
    History, Terminal, LayoutTemplate, Webhook, Film, Undo2, Redo2, Play,
    Maximize2, RotateCcw, ZoomIn, ZoomOut
} from 'lucide-react';
import Menu from '../../../assets/icons/Menu';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { importFlowFromFile } from '../utils/flowSerializer';
import { toast } from 'react-toastify';
import './FlowToolbar.css';

export default function FlowToolbar({ onRunFlow, onSaveFlow, onToggleSidebar, isSidebarOpen }: any) {
    const navigate = useNavigate();
    const { 
        flowId,
        flowName, 
        nodes,
        currentVersion, 
        isDirty, 
        isSaving,
        viewport, 
        zoomTo, 
        fitToScreen,
        resetToCenter,
        runStatus, 
        toggleTemplates, 
        toggleRunHistory,
        toggleExecutionPanel,
        toggleLibrary,
        isExecutionPanelOpen,
        isTemplateDrawerOpen,
        isLibraryOpen,
        exportFlow,
        importFlowJson,
        clearCanvas,
        comments,
        getEstimatedCost,
        undo,
        redo,
        past = [],
        future = []
    } = useFlowStore();

    const { 
        toggleSearch, 
        toggleShortcuts, 
        isShortcutsOpen,
        toggleMinimap,
        isMinimapVisible,
        isVariablesOpen,
        toggleVariables,
        isLineageOpen,
        toggleLineage,
        toggleHandoffModal,
        isVersionHistoryOpen,
        toggleVersionHistory,
        isCommentsOpen,
        toggleComments,
        isPublishTemplateOpen,
        togglePublishTemplate,
        isWebhookModalOpen,
        toggleWebhookModal,
        toggleStoryboardImport,
        toggleShareDialog,
        toggleImportExport,
        isMoreMenuOpen,
        toggleMoreMenu
    } = useFlowUIStore();

    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [titleInput, setTitleInput] = useState(flowName || 'Untitled Workflow');
    const [isFlowsMenuOpen, setIsFlowsMenuOpen] = useState(false);
    const [isZoomMenuOpen, setIsZoomMenuOpen] = useState(false);
    const [userFlows, setUserFlows] = useState<any[]>([]);
    const fileInputRef = useRef<any>(null);
    const flowsMenuRef = useRef<any>(null);
    const zoomMenuRef = useRef<any>(null);
    const moreMenuRef = useRef<any>(null);

    // Active unresolved comments count for indicator badge
    const activeCommentsCount = (comments || []).filter(c => c.status !== 'RESOLVED').length;

    // Fetch user flows for dropdown
    useEffect(() => {
        const fetchList = async () => {
            try {
                const res = await flowService.getFlows({ limit: 20 });
                if (res.data?.success) {
                    setUserFlows(res.data.flows || []);
                }
            } catch (e) {
                // optional fallback
            }
        };
        fetchList();
    }, [flowId]);

    // Keep titleInput in sync when flowName updates
    useEffect(() => {
        if (flowName) {
            setTitleInput(flowName);
        }
    }, [flowName]);

    // Close dropdowns on outside click
    useEffect(() => {
        const handleClickOutside = (e: any) => {
            if (flowsMenuRef.current && !flowsMenuRef.current.contains(e.target)) {
                setIsFlowsMenuOpen(false);
            }
            if (zoomMenuRef.current && !zoomMenuRef.current.contains(e.target)) {
                setIsZoomMenuOpen(false);
            }
            if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
                useFlowUIStore.setState({ isMoreMenuOpen: false });
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSaveTitle = () => {
        setIsEditingTitle(false);
        if (titleInput.trim() && titleInput !== flowName) {
            useFlowStore.setState({ flowName: titleInput.trim(), isDirty: true });
        }
    };

    const handleFileImport = async (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const deserialized = await importFlowFromFile(file);
            importFlowJson(deserialized);
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            e.target.value = '';
        }
    };

    const handleDeleteFlow = async (targetId: any, targetName: any) => {
        if (!window.confirm(`Are you sure you want to delete workflow "${targetName || 'Untitled'}"?`)) {
            return;
        }
        try {
            await flowService.deleteFlow(targetId);
            setUserFlows(prev => prev.filter(f => f.id !== targetId));
            toast.success('Workflow deleted successfully');
            if (flowId === targetId) {
                navigate('/flow/new');
            }
        } catch (err: any) {
            console.error('Delete flow error:', err);
            toast.error(err.response?.data?.error || 'Failed to delete workflow');
        }
    };

    const handleClearCanvas = () => {
        if (window.confirm('Are you sure you want to remove all nodes and clear the canvas?')) {
            clearCanvas();
            setIsFlowsMenuOpen(false);
        }
    };

    const zoomPercent = Math.round((viewport.zoom || 1) * 100);

    return (
        <header className="flow-ref-header">
            {/* ─── Left Island: Flows Dropdown + Project Name Pill ─── */}
            <div className="flow-header-island-left flex items-center gap-2">
                {/* Flows Dropdown Button */}
                <div className="relative" ref={flowsMenuRef}>
                    <button
                        type="button"
                        className="flow-ref-flows-btn"
                        onClick={() => setIsFlowsMenuOpen(!isFlowsMenuOpen)}
                    >
                        <GitFork size={14} className="text-slate-700" />
                        <span className="font-semibold text-slate-800">Flows</span>
                        <ChevronDown size={13} className="text-slate-500" />
                    </button>

                    {isFlowsMenuOpen && (
                        <div className="flow-ref-dropdown-menu">
                            <div className="flow-ref-dropdown-header">Workflows</div>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item font-semibold text-[#106876]"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    clearCanvas();
                                    useFlowStore.getState().setFlow({
                                        id: null,
                                        name: 'Untitled Flow',
                                        description: '',
                                        category: 'general',
                                        currentVersion: 1,
                                        nodes: [],
                                        edges: [],
                                        viewport: { x: 0, y: 0, zoom: 1 },
                                        variables: {},
                                        comments: [],
                                        isDirty: false
                                    });
                                    navigate('/flow/new');
                                }}
                            >
                                <Plus size={13} /> New Workflow
                            </button>
                            <div className="h-px bg-slate-100 my-1" />
                            
                            {userFlows.length === 0 ? (
                                <div className="px-3 py-2 text-xs text-slate-400 italic">No saved workflows yet</div>
                            ) : (
                                <div className="max-h-48 overflow-y-auto space-y-0.5">
                                    {userFlows.map((f) => (
                                        <div key={f.id} className="flow-ref-dropdown-row flex items-center justify-between group rounded hover:bg-slate-50">
                                            <button
                                                type="button"
                                                className={`flow-ref-dropdown-item flex-1 text-left ${f.id === flowId ? 'active' : ''}`}
                                                onClick={() => {
                                                    setIsFlowsMenuOpen(false);
                                                    navigate(`/flow/${f.id}`);
                                                }}
                                            >
                                                <span className="truncate">{f.name || 'Untitled Flow'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="p-1.5 text-slate-300 hover:text-red-500 rounded transition-colors opacity-0 group-hover:opacity-100"
                                                title="Delete this workflow"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteFlow(f.id, f.name);
                                                }}
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="h-px bg-slate-100 my-1" />
                            <div className="flow-ref-dropdown-header">Canvas Actions</div>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleImportExport();
                                }}
                            >
                                <Download size={13} className="text-[#106876]" /> Import / Export (.sceneity-flow.json)...
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleShareDialog();
                                }}
                            >
                                <Share2 size={13} className="text-[#106876]" /> Share & Permissions...
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleHandoffModal();
                                }}
                            >
                                <Film size={13} className="text-[#106876]" /> Studio Handoffs & Batch Sweep...
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    togglePublishTemplate();
                                }}
                            >
                                <LayoutTemplate size={13} className="text-[#106876]" /> Publish as Starter Template
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleStoryboardImport();
                                }}
                            >
                                <Film size={13} className="text-purple-600" /> Import from Storyboard Studio
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleWebhookModal();
                                }}
                            >
                                <Webhook size={13} className="text-[#106876]" /> Webhook Triggers & API
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-slate-700 hover:bg-slate-50"
                                onClick={() => {
                                    setIsFlowsMenuOpen(false);
                                    toggleVersionHistory();
                                }}
                            >
                                <History size={13} className="text-[#106876]" /> Version History (v{currentVersion})
                            </button>
                            <button
                                type="button"
                                className="flow-ref-dropdown-item text-red-600 hover:bg-red-50"
                                onClick={handleClearCanvas}
                            >
                                <Eraser size={13} className="text-red-500" /> Clear Canvas (Remove all nodes)
                            </button>
                            {flowId && (
                                <button
                                    type="button"
                                    className="flow-ref-dropdown-item text-red-600 hover:bg-red-50"
                                    onClick={() => {
                                        setIsFlowsMenuOpen(false);
                                        handleDeleteFlow(flowId, flowName);
                                    }}
                                >
                                    <Trash2 size={13} className="text-red-500" /> Delete Current Workflow
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Editable Project Name Pill */}
                <div className="flow-ref-project-pill">
                    {isEditingTitle ? (
                        <input
                            type="text"
                            value={titleInput}
                            onChange={(e) => setTitleInput(e.target.value)}
                            onBlur={handleSaveTitle}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                            autoFocus
                            className="flow-ref-title-input"
                        />
                    ) : (
                        <span 
                            className="flow-ref-title-text"
                            onClick={() => {
                                setTitleInput(flowName || 'Untitled Workflow');
                                setIsEditingTitle(true);
                            }}
                            title="Click to rename workflow"
                        >
                            {flowName || 'Untitled Workflow'}
                        </span>
                    )}
                </div>
            </div>

            {/* ─── Center Island: Only Useful Essential Options ─── */}
            <div className="flow-header-island-center">
                <div className="flow-ref-actions-group">
                    {/* 1. Undo & Redo Canvas Operations */}
                    <button
                        type="button"
                        className="flow-ref-icon-btn"
                        onClick={undo}
                        disabled={!past || past.length === 0}
                        title="Undo (Ctrl+Z)"
                    >
                        <Undo2 size={14} />
                    </button>
                    <button
                        type="button"
                        className="flow-ref-icon-btn"
                        onClick={redo}
                        disabled={!future || future.length === 0}
                        title="Redo (Ctrl+Y)"
                    >
                        <Redo2 size={14} />
                    </button>

                    <div className="flow-ref-divider" />

                    {/* 2. Canvas Zoom Controls (Zoom Out, Level & Dropdown, Zoom In) */}
                    <button
                        type="button"
                        className="flow-ref-icon-btn"
                        onClick={() => {
                            const current = viewport.zoom || 1;
                            const next = Math.max(0.2, Number((current - 0.15).toFixed(2)));
                            zoomTo(next);
                        }}
                        title="Zoom Out (Ctrl -)"
                    >
                        <ZoomOut size={13} />
                    </button>

                    <div className="relative" ref={zoomMenuRef}>
                        <button
                            type="button"
                            className="flow-ref-zoom-btn"
                            onClick={() => setIsZoomMenuOpen(!isZoomMenuOpen)}
                            title="Canvas Zoom Level (Click for presets)"
                        >
                            <span>{zoomPercent}%</span>
                            <ChevronDown size={11} className="text-slate-500" />
                        </button>

                        {isZoomMenuOpen && (
                            <div className="flow-ref-zoom-dropdown">
                                {[25, 50, 75, 100, 150, 200].map(pct => (
                                    <button
                                        key={pct}
                                        type="button"
                                        className={`flow-ref-dropdown-item ${zoomPercent === pct ? 'active' : ''}`}
                                        onClick={() => {
                                            zoomTo(pct / 100);
                                            setIsZoomMenuOpen(false);
                                        }}
                                    >
                                        {pct}%
                                    </button>
                                ))}
                                <div className="h-px bg-slate-100 my-1" />
                                <button
                                    type="button"
                                    className="flow-ref-dropdown-item flex items-center justify-between"
                                    onClick={() => {
                                        fitToScreen();
                                        setIsZoomMenuOpen(false);
                                    }}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <Maximize2 size={13} className="text-[#106876]" />
                                        <span>Fit to Screen</span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">Shift+1</span>
                                </button>
                                <button
                                    type="button"
                                    className="flow-ref-dropdown-item flex items-center justify-between"
                                    onClick={() => {
                                        resetToCenter();
                                        setIsZoomMenuOpen(false);
                                    }}
                                >
                                    <div className="flex items-center gap-1.5">
                                        <RotateCcw size={13} className="text-slate-500" />
                                        <span>Reset View (100%)</span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">Ctrl+0</span>
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="flow-ref-icon-btn"
                        onClick={() => {
                            const current = viewport.zoom || 1;
                            const next = Math.min(2.5, Number((current + 0.15).toFixed(2)));
                            zoomTo(next);
                        }}
                        title="Zoom In (Ctrl +)"
                    >
                        <ZoomIn size={13} />
                    </button>

                    <div className="flow-ref-divider" />

                    {/* 3. Realtime Cloud Save Status */}
                    <button
                        type="button"
                        className="flow-ref-icon-btn"
                        title={isSaving ? "Saving to Cloud..." : isDirty ? "Unsaved changes (Click to Save)" : "All changes saved to Cloud"}
                        onClick={onSaveFlow}
                    >
                        {isSaving ? (
                            <Loader2 size={14} className="animate-spin text-[#106876]" />
                        ) : isDirty ? (
                            <CloudOff size={14} className="text-amber-500" />
                        ) : (
                            <Cloud size={14} className="text-slate-600" />
                        )}
                    </button>

                    <div className="flow-ref-divider" />

                    {/* 4. More Studio Tools Overflow Menu */}
                    <div className="relative" ref={moreMenuRef}>
                        <button
                            type="button"
                            className={`flow-ref-icon-btn ${isMoreMenuOpen ? 'active text-[#106876] bg-[#106876]/10' : ''}`}
                            onClick={toggleMoreMenu}
                            title="More Studio Panels & Tools"
                        >
                            <Menu size={14} strokeWidth={2} />
                        </button>

                        {isMoreMenuOpen && (
                            <div className="flow-ref-more-dropdown">
                                <div className="flow-ref-more-section-label">Studio Panels</div>

                                {/* 1. Variables (V) */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isVariablesOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleVariables();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><Database size={14} /></span>
                                    <span className="flow-ref-more-label">Variables</span>
                                    <span className="flow-ref-more-shortcut">V</span>
                                </button>

                                {/* 2. Asset Lineage */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isLineageOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleLineage();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><GitFork size={14} /></span>
                                    <span className="flow-ref-more-label">Asset Lineage</span>
                                </button>

                                {/* 3. Execution Logs */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isExecutionPanelOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleExecutionPanel();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><Terminal size={14} /></span>
                                    <span className="flow-ref-more-label">Execution Logs</span>
                                </button>

                                {/* 4. Version History (v1) */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isVersionHistoryOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleVersionHistory();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><History size={14} /></span>
                                    <span className="flow-ref-more-label">Version History</span>
                                    <span className="flow-ref-more-badge">v{currentVersion || 1}</span>
                                </button>

                                {/* 5. Webhooks */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isWebhookModalOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleWebhookModal();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><Webhook size={14} /></span>
                                    <span className="flow-ref-more-label">Webhooks</span>
                                </button>

                                <div className="flow-ref-more-divider" />
                                <div className="flow-ref-more-section-label">Canvas & Utilities</div>

                                {/* 6. Search Nodes (Ctrl+F) */}
                                <button
                                    type="button"
                                    className="flow-ref-more-item"
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleSearch();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><Search size={14} /></span>
                                    <span className="flow-ref-more-label">Search Nodes</span>
                                    <span className="flow-ref-more-shortcut">Ctrl+F</span>
                                </button>

                                {/* 7. Node Library */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isLibraryOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleLibrary();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><BookOpen size={14} /></span>
                                    <span className="flow-ref-more-label">Node Library</span>
                                </button>

                                {/* 8. Starter Templates */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isTemplateDrawerOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleTemplates();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><Folder size={14} /></span>
                                    <span className="flow-ref-more-label">Starter Templates</span>
                                </button>

                                {/* 9. Minimap (M) */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isMinimapVisible ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleMinimap();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><MapIcon size={14} /></span>
                                    <span className="flow-ref-more-label">Minimap</span>
                                    <span className="flow-ref-more-shortcut">M</span>
                                </button>

                                {/* 10. Keyboard Shortcuts (?) */}
                                <button
                                    type="button"
                                    className={`flow-ref-more-item ${isShortcutsOpen ? 'is-active' : ''}`}
                                    onClick={() => {
                                        useFlowUIStore.setState({ isMoreMenuOpen: false });
                                        toggleShortcuts();
                                    }}
                                >
                                    <span className="flow-ref-more-icon"><HelpCircle size={14} /></span>
                                    <span className="flow-ref-more-label">Keyboard Shortcuts</span>
                                    <span className="flow-ref-more-shortcut">?</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ─── Right Island: Primary Run Flow + Share ─── */}
            <div className="flow-header-island-right flex items-center gap-2">
                {/* Hidden File Input for Import */}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileImport}
                    accept=".json,application/json"
                    className="flow-hidden-file-input"
                />

                {/* Primary Run Workflow Button */}
                <button
                    type="button"
                    className="flow-btn-run"
                    onClick={onRunFlow}
                    disabled={runStatus === 'RUNNING'}
                    title={`Run Full Workflow (${getEstimatedCost()} credits) • Ctrl+Enter`}
                >
                    {runStatus === 'RUNNING' ? (
                        <Loader2 size={13} className="animate-spin" />
                    ) : (
                        <Play size={13} fill="currentColor" />
                    )}
                    <span>Run Flow</span>
                    <span className="flow-run-cost-badge">{getEstimatedCost()} cr</span>
                </button>

                {/* Share & Permissions Button */}
                <button
                    type="button"
                    className="flow-ref-share-btn"
                    onClick={toggleShareDialog}
                    title="Share & Permissions (Private / Team / Public link)"
                >
                    <Share2 size={13} />
                    <span>Share</span>
                </button>
            </div>
        </header>
    );
}
