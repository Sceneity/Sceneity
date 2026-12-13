import React, { useState, useEffect, useRef } from 'react';
import { 
    X, Play, Copy, Trash2, Sliders, CheckCircle2, AlertCircle, 
    Loader2, GitFork, Database, Sparkles, ChevronDown, Check,
    Image as ImageIcon, Video, Volume2, Type, FileInput, Save,
    GitBranch, ExternalLink, Download, Shuffle, Clock, Layers,
    Eye, Settings2, ArrowRight, CornerDownRight, RefreshCw, Box,
    Crosshair, Mic, Film, Lock, Unlock, Camera, Sun, Palette,
    Smile, FileCode, Wand2, UserCheck, Compass, ShieldCheck,
    ListFilter, Clapperboard, RotateCcw, Brain, Scissors, Move,
    GitPullRequest
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { useFlowViewport } from '../hooks/useFlowViewport';
import { NODE_REGISTRY, SOCKET_COLORS } from '../types/nodeTypes';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';
import './PropertiesDrawer.css';

const ICON_MAP = {
    Image: ImageIcon,
    Video: Video,
    Mic: Mic,
    Film: Film,
    Sparkles: Sparkles,
    Sliders: Sliders,
    Box: Box,
    Layers: Layers,
    Lock: Lock,
    Unlock: Unlock,
    Camera: Camera,
    Sun: Sun,
    Palette: Palette,
    Smile: Smile,
    FileCode: FileCode,
    Wand2: Wand2,
    UserCheck: UserCheck,
    Compass: Compass,
    ShieldCheck: ShieldCheck,
    ListFilter: ListFilter,
    Clapperboard: Clapperboard,
    CheckCircle2: CheckCircle2,
    RotateCcw: RotateCcw,
    Brain: Brain,
    Scissors: Scissors,
    Type: Type,
    Volume2: Volume2,
    Move: Move,
    FileInput: FileInput,
    Save: Save,
    GitPullRequest: GitPullRequest
};

const CATEGORY_THEMES = {
    input: {
        label: 'Input & Feeds',
        color: '#06b6d4',
        bg: 'rgba(6, 182, 212, 0.08)',
        border: 'rgba(6, 182, 212, 0.25)',
        text: '#0891b2'
    },
    ai: {
        label: 'AI Generator',
        color: '#106876',
        bg: 'rgba(16, 104, 118, 0.08)',
        border: 'rgba(16, 104, 118, 0.25)',
        text: '#106876'
    },
    processing: {
        label: 'Processing & FX',
        color: '#8b5cf6',
        bg: 'rgba(139, 92, 246, 0.08)',
        border: 'rgba(139, 92, 246, 0.25)',
        text: '#7c3aed'
    },
    logic: {
        label: 'Logic & Flow',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.08)',
        border: 'rgba(245, 158, 11, 0.25)',
        text: '#d97706'
    },
    output: {
        label: 'Output & Handoff',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.08)',
        border: 'rgba(16, 185, 129, 0.25)',
        text: '#059669'
    }
};

const ASPECT_RATIOS = [
    { id: '16:9', label: '16:9', desc: 'Landscape', shape: 'w-4 h-2.5' },
    { id: '9:16', label: '9:16', desc: 'Portrait', shape: 'w-2.5 h-4' },
    { id: '1:1', label: '1:1', desc: 'Square', shape: 'w-3 h-3' },
    { id: '4:3', label: '4:3', desc: 'Standard', shape: 'w-3.5 h-2.8' },
    { id: '21:9', label: '21:9', desc: 'Cinematic', shape: 'w-5 h-2' }
];

export default function NodeInspector() {
    const { 
        selectedNodeId, 
        setSelectedNodeId, 
        nodes, 
        edges,
        updateNodeConfig, 
        updateNode,
        deleteNode, 
        duplicateNode, 
        nodeStates,
        updateNodeState,
        variables
    } = useFlowStore();

    const { toggleLineage, toggleVariables } = useFlowUIStore();
    const { focusOnNode } = useFlowViewport();

    const [activeTab, setActiveTab] = useState('params'); // 'params' | 'io' | 'preview'
    const [dockPosition, setDockPosition] = useState('right'); // 'right' or 'center'
    const [isTestingNode, setIsTestingNode] = useState(false);
    const [availableModels, setAvailableModels] = useState<Record<string, any>>({});
    const [loadingModels, setLoadingModels] = useState(false);
    const [copiedId, setCopiedId] = useState(false);
    const [isEditingLabel, setIsEditingLabel] = useState(false);
    const [labelInput, setLabelInput] = useState('');
    const promptInputRef = useRef<any>(null);

    // Fetch dynamic models across providers
    useEffect(() => {
        const fetchModels = async () => {
            setLoadingModels(true);
            try {
                const res = await flowService.getModels();
                if (res.data?.success && res.data.models) {
                    setAvailableModels(res.data.models);
                }
            } catch (err: any) {
                console.warn('[NodeInspector] Could not fetch dynamic models:', err.message);
            } finally {
                setLoadingModels(false);
            }
        };
        fetchModels();
    }, []);

    const node = (nodes || []).find(n => n.id === selectedNodeId);

    useEffect(() => {
        if (node) {
            setLabelInput(node.label || '');
            setIsEditingLabel(false);
        }
    }, [node?.id]);

    if (!selectedNodeId || !node) return null;

    const def: Record<string, any> = NODE_REGISTRY[node.type] || {};
    const NodeIcon = (ICON_MAP as Record<string, any>)[def.icon] || Sliders;
    const config = node.config || {};
    const state = nodeStates[node.id] || { status: 'IDLE' };
    const categoryTheme = (CATEGORY_THEMES as Record<string, any>)[def.category] || CATEGORY_THEMES.ai;

    const handleConfigChange = (key: any, value: any) => {
        updateNodeConfig(node.id, { [key]: value });
    };

    const handleSaveLabel = () => {
        const trimmed = labelInput.trim();
        updateNode(node.id, { label: trimmed || def.label || node.type });
        setIsEditingLabel(false);
    };

    const handleCopyId = () => {
        navigator.clipboard.writeText(node.id);
        setCopiedId(true);
        toast.info(`Node ID copied: ${node.id}`);
        setTimeout(() => setCopiedId(false), 2000);
    };

    const handleInsertVariable = (varKey: any) => {
        const varSyntax = `{{variables.${varKey}}}`;
        const currentPrompt = config.prompt || '';
        const updated = currentPrompt ? `${currentPrompt} ${varSyntax}` : varSyntax;
        handleConfigChange('prompt', updated);
        toast.info(`Inserted "${varSyntax}"`);
        if (promptInputRef.current) {
            promptInputRef.current.focus();
        }
    };

    const handleRandomizeSeed = () => {
        const randomSeed = Math.floor(Math.random() * 9999999);
        handleConfigChange('seed', randomSeed);
        toast.info(`Random seed: ${randomSeed}`);
    };

    const handleRunSingleNode = async () => {
        setIsTestingNode(true);
        updateNodeState(node.id, { status: 'RUNNING', progress: 10 });
        try {
            const resolvedInputs = { ...(node.inputs || {}) };
            (edges || []).filter(e => e.target === node.id).forEach(e => {
                const sourceState = nodeStates[e.source];
                if (sourceState?.outputs) {
                    const handleKey = e.targetHandle || 'input';
                    resolvedInputs[handleKey] = sourceState.outputs[e.sourceHandle || 'output'] 
                        || sourceState.outputs.image 
                        || sourceState.outputs.text 
                        || sourceState.outputs.video 
                        || sourceState.outputs.audio;
                }
            });

            const res = await flowService.runSingleNode({
                node,
                resolvedInputs,
                variables: variables || {}
            });
            if (res.data?.success) {
                updateNodeState(node.id, {
                    status: 'COMPLETED',
                    progress: 100,
                    outputs: res.data.outputs,
                    isCached: res.data.isCached
                });
                setActiveTab('preview');
                toast.success(`Node executed! (${res.data.creditsUsed || def.estimatedCredits || 0} credits)`);
            }
        } catch (err: any) {
            updateNodeState(node.id, { status: 'FAILED', error: err.response?.data?.error || err.message });
            toast.error(err.response?.data?.error || 'Node execution failed');
        } finally {
            setIsTestingNode(false);
        }
    };

    const handleApproveNode = async (nodeId: any) => {
        updateNodeState(nodeId, { status: 'RUNNING', progress: 15, error: null });
        toast.info('Execution approved by user. Processing...');
        await handleRunSingleNode();
    };

    const handleRetryNode = async (nodeId: any) => {
        updateNodeState(nodeId, { status: 'WAITING', progress: 0, error: null });
        toast.info('Retrying node execution...');
        await handleRunSingleNode();
    };

    // Determine relevant modality models
    let relevantModels: any[] = [];
    if (node.type.startsWith('image.') || node.type.includes('image')) {
        relevantModels = Object.values(availableModels.image || {});
    } else if (node.type.startsWith('video.') || node.type.includes('video')) {
        relevantModels = Object.values(availableModels.video || {});
    } else if (node.type.startsWith('audio.') || node.type.startsWith('music.') || node.type.includes('audio') || node.type.includes('tts')) {
        relevantModels = Object.values(availableModels.audio || {});
    } else if (node.type.startsWith('text.') || node.type.includes('prompt') || node.type.includes('llm')) {
        relevantModels = Object.values(availableModels.chat || {});
    }

    // Dynamic credit estimation: dynamically reflects selected model cost or node definition
    const selectedModelObj = relevantModels.find(m => m.id === config.model || m.name === config.model);
    const dynamicNodeCredits = selectedModelObj?.cost !== undefined 
        ? Number(selectedModelObj.cost) 
        : (def.estimatedCredits !== undefined ? Number(def.estimatedCredits) : 0);

    const incomingEdges = (edges || []).filter(e => e.target === node.id);
    const outgoingEdges = (edges || []).filter(e => e.source === node.id);
    const hasMediaOutput = Boolean(state.outputs?.image || state.outputs?.video || state.outputs?.audio || state.outputs?.text || config.imageUrl || config.videoUrl || config.audioUrl);

    const getStatusPill = () => {
        switch (state.status) {
            case 'COMPLETED':
                return (
                    <span className="properties-drawer__status-pill properties-drawer__status-pill--completed">
                        <CheckCircle2 size={11} /> Completed
                    </span>
                );
            case 'RUNNING':
                return (
                    <span className="properties-drawer__status-pill properties-drawer__status-pill--running">
                        <Loader2 size={11} className="animate-spin" /> Running
                    </span>
                );
            case 'WAITING_APPROVAL':
                return (
                    <span className="properties-drawer__status-pill text-amber-700 bg-amber-50 border border-amber-200">
                        <Clock size={11} className="animate-pulse" /> Needs Approval
                    </span>
                );
            case 'FAILED':
                return (
                    <span className="properties-drawer__status-pill properties-drawer__status-pill--failed">
                        <AlertCircle size={11} /> Failed
                    </span>
                );
            case 'WAITING':
            default:
                return (
                    <span className="properties-drawer__status-pill properties-drawer__status-pill--idle">
                        <Clock size={11} /> Waiting
                    </span>
                );
        }
    };

    const drawerClassNames = [
        'properties-drawer',
        dockPosition === 'right' ? 'properties-drawer--right' : 'properties-drawer--center',
        `properties-drawer--cat-${def.category || 'ai'}`,
        `properties-drawer--status-${(state.status || 'idle').toLowerCase()}`,
        `properties-drawer--type-${(node.type || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '-')}`,
        hasMediaOutput ? 'properties-drawer--has-media' : 'properties-drawer--no-media',
        isTestingNode ? 'properties-drawer--executing' : ''
    ].filter(Boolean).join(' ');

    return (
        <>
            {dockPosition === 'center' && (
                <div 
                    className="properties-drawer__backdrop"
                    onClick={() => setSelectedNodeId(null)}
                    title="Click outside to close properties"
                />
            )}
            <aside className={drawerClassNames}>
                {/* ─── Drawer Header ─── */}
                <div className="properties-drawer__header">
                <div className="properties-drawer__header-left">
                    <div className="properties-drawer__header-badge" title={categoryTheme.label}>
                        <NodeIcon size={16} />
                    </div>
                    <div className="properties-drawer__header-meta">
                        <div className="properties-drawer__title-row">
                            <h3 className="properties-drawer__heading truncate max-w-[200px]" title={node.label || def.label || 'Node'}>
                                {node.label || def.label || 'Node Properties'}
                            </h3>
                            {getStatusPill()}
                        </div>
                        <div className="properties-drawer__sub-row">
                            <span className="properties-drawer__category-label">
                                {categoryTheme.label}
                            </span>
                            <span className="properties-drawer__dot-separator">•</span>
                            <button
                                type="button"
                                onClick={handleCopyId}
                                className="properties-drawer__id-chip"
                                title="Click to copy Node ID"
                            >
                                <span>{node.id}</span>
                                {copiedId ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="properties-drawer__header-actions">
                    <button 
                        type="button" 
                        className="properties-drawer__icon-btn" 
                        onClick={() => {
                            focusOnNode(node.id);
                            toast.info(`Focused on ${node.label || def.label || node.type}`);
                        }}
                        title="Locate & Center in Canvas"
                    >
                        <Crosshair size={15} />
                    </button>

                    <button 
                        type="button" 
                        className="properties-drawer__icon-btn properties-drawer__close-btn" 
                        onClick={() => setSelectedNodeId(null)}
                        title="Close Properties (Esc)"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* ─── Tabs Segmented Header ─── */}
            <div className="properties-drawer__tabs">
                <button
                    type="button"
                    className={`properties-drawer__tab ${activeTab === 'params' ? 'properties-drawer__tab--active' : ''}`}
                    onClick={() => setActiveTab('params')}
                >
                    <Settings2 size={13} />
                    <span>Parameters</span>
                </button>
                <button
                    type="button"
                    className={`properties-drawer__tab ${activeTab === 'io' ? 'properties-drawer__tab--active' : ''}`}
                    onClick={() => setActiveTab('io')}
                >
                    <GitBranch size={13} />
                    <span>Connections</span>
                    <span className="properties-drawer__tab-badge">
                        {incomingEdges.length + outgoingEdges.length}
                    </span>
                </button>
                <button
                    type="button"
                    className={`properties-drawer__tab ${activeTab === 'preview' ? 'properties-drawer__tab--active' : ''}`}
                    onClick={() => setActiveTab('preview')}
                >
                    <Eye size={13} />
                    <span>Output</span>
                    {hasMediaOutput && (
                        <span className="properties-drawer__tab-dot" />
                    )}
                </button>
            </div>

            {/* ─── Main Content Body ─── */}
            <div className="properties-drawer__content">
                {/* ═══ TAB 1: PARAMETERS ═══ */}
                {activeTab === 'params' && (
                    <div className="space-y-4">
                        {/* Approval Banner if WAITING_APPROVAL */}
                        {state.status === 'WAITING_APPROVAL' && (
                            <div className="properties-drawer__approval-banner">
                                <div className="flex items-center gap-2">
                                    <Clock size={16} className="text-amber-500 animate-pulse shrink-0" />
                                    <div>
                                        <div className="font-bold text-amber-900 text-xs">Waiting for Approval</div>
                                        <div className="text-[11px] text-amber-700">Expensive generation requires confirmation (~{dynamicNodeCredits} cr).</div>
                                    </div>
                                </div>
                                <button 
                                    type="button" 
                                    className="properties-drawer__approve-btn"
                                    onClick={() => handleApproveNode(node.id)}
                                >
                                    <Check size={12} /> Approve & Run
                                </button>
                            </div>
                        )}

                        {/* Error Callout with Retry Button if Failed */}
                        {state.status === 'FAILED' && (
                            <div className="properties-drawer__retry-banner">
                                <div className="flex items-center gap-2">
                                    <AlertCircle size={16} className="text-rose-500 shrink-0" />
                                    <div>
                                        <div className="font-bold text-rose-900 text-xs">Execution Failed</div>
                                        <div className="text-[11px] text-rose-700 truncate max-w-[200px]">{state.error || 'Check input connections'}</div>
                                    </div>
                                </div>
                                <button 
                                    type="button" 
                                    className="properties-drawer__retry-btn"
                                    onClick={() => handleRetryNode(node.id)}
                                >
                                    <RotateCcw size={12} /> Retry
                                </button>
                            </div>
                        )}

                        {/* Node Identification Card */}
                        <div className="properties-drawer__card">
                            <div className="properties-drawer__card-top">
                                <span className="properties-drawer__category-tag">
                                    {categoryTheme.label}
                                </span>
                                <span className="properties-drawer__credits-tag">
                                    ~{def.estimatedCredits || 0} credits
                                </span>
                            </div>

                            {/* Node Name / Rename Input */}
                            <div className="properties-drawer__rename-container">
                                {isEditingLabel ? (
                                    <input
                                        type="text"
                                        value={labelInput}
                                        onChange={(e) => setLabelInput(e.target.value)}
                                        onBlur={handleSaveLabel}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSaveLabel()}
                                        autoFocus
                                        className="properties-drawer__rename-input"
                                        placeholder="Node name..."
                                    />
                                ) : (
                                    <div 
                                        className="properties-drawer__rename-trigger"
                                        onClick={() => setIsEditingLabel(true)}
                                        title="Click to rename node"
                                    >
                                        <span>{node.label || def.label || node.type}</span>
                                        <span className="properties-drawer__rename-hint">Rename</span>
                                    </div>
                                )}
                            </div>

                            {def.description && (
                                <p className="properties-drawer__description">
                                    {def.description}
                                </p>
                            )}
                        </div>

                        {/* Text / Prompt config */}
                        {(config.prompt !== undefined || def.defaultConfig?.prompt !== undefined) && (
                            <div className="properties-drawer__field-group">
                                <div className="properties-drawer__field-header">
                                    <label className="properties-drawer__field-label">Prompt</label>
                                    {Object.keys(variables || {}).length > 0 && (
                                        <div className="properties-drawer__variables-row">
                                            <span className="text-[10px] text-slate-400">Variables:</span>
                                            {Object.keys(variables).slice(0, 3).map(vk => (
                                                <button
                                                    key={vk}
                                                    type="button"
                                                    className="properties-drawer__variable-chip"
                                                    onClick={() => handleInsertVariable(vk)}
                                                    title={`Insert {{variables.${vk}}}`}
                                                >
                                                    +{vk}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="properties-drawer__textarea-container">
                                    <textarea 
                                        ref={promptInputRef}
                                        rows={4}
                                        className="properties-drawer__textarea"
                                        value={config.prompt || ''}
                                        placeholder="Enter generation prompt or use dynamic {{variables.name}}..."
                                        onChange={(e) => handleConfigChange('prompt', e.target.value)}
                                    />
                                    {config.prompt && (
                                        <div className="properties-drawer__textarea-footer">
                                            <span className="properties-drawer__char-counter">{config.prompt.length} characters</span>
                                            <button 
                                                type="button" 
                                                className="properties-drawer__clear-btn"
                                                onClick={() => handleConfigChange('prompt', '')}
                                            >
                                                Clear
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Negative Prompt */}
                        {(config.negativePrompt !== undefined || def.defaultConfig?.negativePrompt !== undefined) && (
                            <div className="properties-drawer__field-group">
                                <label className="properties-drawer__field-label">Negative Prompt</label>
                                <input 
                                    type="text"
                                    className="properties-drawer__input"
                                    value={config.negativePrompt || ''}
                                    placeholder="Elements to avoid (e.g. blur, artifacts, distorted)..."
                                    onChange={(e) => handleConfigChange('negativePrompt', e.target.value)}
                                />
                            </div>
                        )}

                        {/* Raw Text input for Text Input nodes */}
                        {config.text !== undefined && config.prompt === undefined && (
                            <div className="properties-drawer__field-group">
                                <div className="properties-drawer__field-header">
                                    <label className="properties-drawer__field-label">Text Content</label>
                                    <button
                                        type="button"
                                        className="text-[11px] text-[#106876] hover:underline font-semibold"
                                        onClick={toggleVariables}
                                    >
                                        Manage Variables
                                    </button>
                                </div>
                                <textarea 
                                    rows={4}
                                    className="properties-drawer__textarea"
                                    value={config.text || ''}
                                    placeholder="Enter input text..."
                                    onChange={(e) => handleConfigChange('text', e.target.value)}
                                />
                            </div>
                        )}

                        {/* Media Input URL / Upload */}
                        {(config.url !== undefined || config.imageUrl !== undefined) && (
                            <div className="properties-drawer__field-group">
                                <label className="properties-drawer__field-label">Media Source URL</label>
                                <input 
                                    type="url"
                                    className="properties-drawer__input"
                                    value={config.url || config.imageUrl || ''}
                                    placeholder="https://example.com/asset.png"
                                    onChange={(e) => {
                                        handleConfigChange('url', e.target.value);
                                        handleConfigChange('imageUrl', e.target.value);
                                    }}
                                />
                            </div>
                        )}

                        {/* AI Model Selection */}
                        {(config.model !== undefined || def.defaultConfig?.model !== undefined) && (
                            <div className="properties-drawer__field-group">
                                <div className="properties-drawer__field-header">
                                    <label className="properties-drawer__field-label">AI Model Engine</label>
                                    {loadingModels && <Loader2 size={11} className="animate-spin text-slate-400" />}
                                </div>
                                <div className="properties-drawer__select-wrapper">
                                    <select 
                                        className="properties-drawer__select"
                                        value={config.model || 'auto'}
                                        onChange={(e) => handleConfigChange('model', e.target.value)}
                                    >
                                        <option value="auto">✨ Auto (Smart Cost & Quality Routing)</option>
                                        {relevantModels.length > 0 ? (
                                            relevantModels.map((m) => (
                                                <option key={m.id} value={m.id}>
                                                    {m.name} ({m.cost} cr • {m.provider.toUpperCase()})
                                                </option>
                                            ))
                                        ) : (
                                            <>
                                                <option value="flux-2-pro">Flux 2 Pro (Fal.ai)</option>
                                                <option value="flux-dev">Flux Dev (Fast)</option>
                                                <option value="sdxl">Stability SDXL</option>
                                                <option value="kling-1.5">Kling 1.5 Pro (Video)</option>
                                                <option value="wan-2.1">Wan 2.1 Video</option>
                                                <option value="gpt-4o">GPT-4o (OpenAI)</option>
                                                <option value="claude-3-5-sonnet">Claude 3.5 Sonnet</option>
                                            </>
                                        )}
                                    </select>
                                    <ChevronDown size={14} className="properties-drawer__select-chevron" />
                                </div>
                            </div>
                        )}

                        {/* Visual Aspect Ratio Selector */}
                        {(config.aspectRatio !== undefined || def.defaultConfig?.aspectRatio !== undefined) && (
                            <div className="properties-drawer__field-group">
                                <label className="properties-drawer__field-label">Aspect Ratio</label>
                                <div className="properties-drawer__aspect-grid">
                                    {ASPECT_RATIOS.map((ar) => {
                                        const isSelected = (config.aspectRatio || '16:9') === ar.id;
                                        return (
                                            <button
                                                key={ar.id}
                                                type="button"
                                                className={`properties-drawer__aspect-btn ${isSelected ? 'properties-drawer__aspect-btn--active' : ''}`}
                                                onClick={() => handleConfigChange('aspectRatio', ar.id)}
                                                title={`${ar.label} - ${ar.desc}`}
                                            >
                                                <div className={`properties-drawer__aspect-shape border ${ar.shape} ${isSelected ? 'border-[#106876] bg-[#106876]/20' : 'border-slate-300 bg-slate-100'}`} />
                                                <span className="font-semibold">{ar.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Reference (Character / Asset Reference) */}
                        <div className="properties-drawer__field-group">
                            <div className="properties-drawer__field-header">
                                <label className="properties-drawer__field-label">Reference</label>
                                <span className="text-[10px] text-slate-400 font-medium">Character / Environment</span>
                            </div>
                            <input 
                                type="text"
                                className="properties-drawer__input"
                                value={config.referenceImage || config.characterRef || config.reference || ''}
                                placeholder="Character Image URL or {{variables.character}}..."
                                onChange={(e) => {
                                    handleConfigChange('referenceImage', e.target.value);
                                    handleConfigChange('characterRef', e.target.value);
                                    handleConfigChange('reference', e.target.value);
                                }}
                            />
                        </div>

                        {/* Duration Options */}
                        <div className="properties-drawer__field-group">
                            <label className="properties-drawer__field-label">Duration</label>
                            <div className="properties-drawer__select-wrapper">
                                <select 
                                    className="properties-drawer__select"
                                    value={config.duration || 5}
                                    onChange={(e) => handleConfigChange('duration', Number(e.target.value))}
                                >
                                    <option value={5}>5 sec (Standard)</option>
                                    <option value={10}>10 sec (Extended)</option>
                                    <option value={15}>15 sec (Hero Sequence)</option>
                                </select>
                                <ChevronDown size={14} className="properties-drawer__select-chevron" />
                            </div>
                        </div>

                        {/* Resolution Dropdown */}
                        <div className="properties-drawer__field-group">
                            <label className="properties-drawer__field-label">Resolution</label>
                            <div className="properties-drawer__select-wrapper">
                                <select 
                                    className="properties-drawer__select"
                                    value={config.resolution || '1080p'}
                                    onChange={(e) => handleConfigChange('resolution', e.target.value)}
                                >
                                    <option value="720p">720p (HD Fast)</option>
                                    <option value="1080p">1080p (Full HD Cinematic)</option>
                                    <option value="4k">4K (Ultra HD Master)</option>
                                </select>
                                <ChevronDown size={14} className="properties-drawer__select-chevron" />
                            </div>
                        </div>

                        {/* Motion Slider */}
                        <div className="properties-drawer__field-group">
                            <div className="properties-drawer__field-header">
                                <label className="properties-drawer__field-label">Motion</label>
                                <span className="text-[11px] font-bold text-[#106876]">
                                    {config.motionLevel || 'Medium ─────●'}
                                </span>
                            </div>
                            <div className="properties-drawer__slider-container">
                                <input 
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={config.motionSpeed || 5}
                                    onChange={(e) => {
                                        const val = Number(e.target.value);
                                        const labels = ['Static', 'Very Low', 'Low', 'Subtle', 'Medium', 'Dynamic', 'High', 'Energetic', 'Extreme', 'Chaotic'];
                                        handleConfigChange('motionSpeed', val);
                                        handleConfigChange('motionLevel', labels[val - 1] || 'Medium');
                                        handleConfigChange('motionBucket', Math.round((val / 10) * 255));
                                    }}
                                    className="properties-drawer__range"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
                                    <span>Low</span>
                                    <span>Medium ─────●</span>
                                    <span>High</span>
                                </div>
                            </div>
                        </div>

                        {/* Camera Movement */}
                        <div className="properties-drawer__field-group">
                            <label className="properties-drawer__field-label">Camera</label>
                            <div className="properties-drawer__select-wrapper">
                                <select 
                                    className="properties-drawer__select"
                                    value={config.cameraMovement || config.camera || 'Dolly In'}
                                    onChange={(e) => {
                                        handleConfigChange('cameraMovement', e.target.value);
                                        handleConfigChange('camera', e.target.value);
                                    }}
                                >
                                    <option value="Auto">Auto (AI Determined)</option>
                                    <option value="Dolly In">Dolly In (Push forward)</option>
                                    <option value="Dolly Out">Dolly Out (Pull back)</option>
                                    <option value="Pan Left">Pan Left</option>
                                    <option value="Pan Right">Pan Right</option>
                                    <option value="Tilt Up">Tilt Up</option>
                                    <option value="Tilt Down">Tilt Down</option>
                                    <option value="Crane Up">Crane Up / Jib Rise</option>
                                    <option value="Orbit 360">Orbit 360°</option>
                                    <option value="Steadicam Follow">Steadicam Follow</option>
                                    <option value="Static">Static Lock-off</option>
                                </select>
                                <ChevronDown size={14} className="properties-drawer__select-chevron" />
                            </div>
                        </div>

                        {/* Seed & Generation Parameters */}
                        <div className="properties-drawer__field-group">
                            <div className="properties-drawer__field-header">
                                <label className="properties-drawer__field-label">Seed Parameter</label>
                                <button
                                    type="button"
                                    onClick={handleRandomizeSeed}
                                    className="properties-drawer__random-seed-btn"
                                >
                                    <Shuffle size={11} /> Randomize
                                </button>
                            </div>
                            <input 
                                type="number"
                                className="properties-drawer__input font-mono"
                                value={config.seed !== undefined ? config.seed : ''}
                                placeholder="Auto (random seed)"
                                onChange={(e) => handleConfigChange('seed', e.target.value === '' ? undefined : Number(e.target.value))}
                            />
                        </div>
                    </div>
                )}

                {/* ═══ TAB 2: INPUTS & OUTPUTS CONNECTIONS ═══ */}
                {activeTab === 'io' && (
                    <div className="space-y-4">
                        {/* Incoming Connections */}
                        <div className="properties-drawer__card">
                            <div className="properties-drawer__conn-header mb-2">
                                <div className="properties-drawer__conn-title">
                                    <CornerDownRight size={13} className="text-[#106876]" />
                                    <span>Incoming Feeds ({incomingEdges.length})</span>
                                </div>
                                <span className="text-[11px] text-slate-400">Upstream sources</span>
                            </div>

                            {incomingEdges.length === 0 ? (
                                <div className="properties-drawer__conn-empty">
                                    No incoming connections. Drag wires to inputs on canvas.
                                </div>
                            ) : (
                                <div className="properties-drawer__conn-list">
                                    {incomingEdges.map((edge) => {
                                        const sourceNode = nodes.find(n => n.id === edge.source);
                                        const sourceDef: Record<string, any> = sourceNode ? (NODE_REGISTRY[sourceNode.type] || {}) : {};
                                        const socketColor = (SOCKET_COLORS as Record<string, string>)[edge.sourceHandle || ''] || '#94a3b8';
                                        return (
                                            <div key={edge.id} className="properties-drawer__conn-item">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span 
                                                        className={`properties-drawer__conn-badge type-${edge.sourceHandle || 'default'}`}
                                                    />
                                                    <div className="truncate">
                                                        <div className="properties-drawer__conn-name">
                                                            {sourceNode?.label || sourceDef?.label || edge.source}
                                                        </div>
                                                        <div className="properties-drawer__conn-ports">
                                                            output: {edge.sourceHandle || 'output'} → target: {edge.targetHandle || 'input'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="properties-drawer__conn-jump"
                                                    onClick={() => {
                                                        setSelectedNodeId(edge.source);
                                                        focusOnNode(edge.source);
                                                    }}
                                                    title="Jump to source node"
                                                >
                                                    <ArrowRight size={13} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Outgoing Connections */}
                        <div className="properties-drawer__card">
                            <div className="properties-drawer__conn-header mb-2">
                                <div className="properties-drawer__conn-title">
                                    <Layers size={13} className="text-purple-600" />
                                    <span>Outgoing Links ({outgoingEdges.length})</span>
                                </div>
                                <span className="text-[11px] text-slate-400">Downstream receivers</span>
                            </div>

                            {outgoingEdges.length === 0 ? (
                                <div className="properties-drawer__conn-empty">
                                    Not connected to downstream nodes yet.
                                </div>
                            ) : (
                                <div className="properties-drawer__conn-list">
                                    {outgoingEdges.map((edge) => {
                                        const targetNode = nodes.find(n => n.id === edge.target);
                                        const targetDef: Record<string, any> = targetNode ? (NODE_REGISTRY[targetNode.type] || {}) : {};
                                        return (
                                            <div key={edge.id} className="properties-drawer__conn-item">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span className="properties-drawer__conn-badge bg-purple-500" />
                                                    <div className="truncate">
                                                        <div className="properties-drawer__conn-name">
                                                            {targetNode?.label || targetDef?.label || edge.target}
                                                        </div>
                                                        <div className="properties-drawer__conn-ports">
                                                            socket: {edge.targetHandle || 'input'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="properties-drawer__conn-jump"
                                                    onClick={() => {
                                                        setSelectedNodeId(edge.target);
                                                        focusOnNode(edge.target);
                                                    }}
                                                    title="Jump to target node"
                                                >
                                                    <ArrowRight size={13} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ═══ TAB 3: PREVIEW & OUTPUT ═══ */}
                {activeTab === 'preview' && (
                    <div className="space-y-4">
                        {/* Error Callout if Failed */}
                        {state.status === 'FAILED' && state.error && (
                            <div className="properties-drawer__error-box">
                                <div className="properties-drawer__error-header">
                                    <AlertCircle size={14} className="text-red-500" />
                                    <span>Node Execution Failed</span>
                                </div>
                                <p className="properties-drawer__error-text">{state.error}</p>
                            </div>
                        )}

                        {/* Image Output Preview */}
                        {(state.outputs?.image || config.imageUrl) && (
                            <div className="properties-drawer__preview-card">
                                <div className="properties-drawer__preview-header">
                                    <span className="properties-drawer__preview-title">
                                        <ImageIcon size={13} className="text-[#106876]" /> Generated Image
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <a 
                                            href={state.outputs?.image || config.imageUrl} 
                                            target="_blank" 
                                            rel="noreferrer"
                                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
                                            title="Open full size"
                                        >
                                            <ExternalLink size={13} />
                                        </a>
                                        <button
                                            type="button"
                                            onClick={toggleLineage}
                                            className="p-1 text-slate-400 hover:text-[#106876] rounded transition"
                                            title="View Asset Provenance Lineage"
                                        >
                                            <GitFork size={13} />
                                        </button>
                                    </div>
                                </div>
                                <div className="properties-drawer__preview-media-box">
                                    <img 
                                        src={state.outputs?.image || config.imageUrl} 
                                        alt="Node Output" 
                                        className="properties-drawer__preview-image"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Video Output Preview */}
                        {(state.outputs?.video || config.videoUrl) && (
                            <div className="properties-drawer__preview-card">
                                <div className="properties-drawer__preview-header">
                                    <span className="properties-drawer__preview-title">
                                        <Video size={13} className="text-purple-600" /> Generated Video
                                    </span>
                                    <a 
                                        href={state.outputs?.video || config.videoUrl} 
                                        download="flow-video.mp4"
                                        className="p-1 text-slate-400 hover:text-slate-700 rounded transition"
                                        title="Download video"
                                    >
                                        <Download size={13} />
                                    </a>
                                </div>
                                <div className="properties-drawer__preview-media-box">
                                    <video 
                                        src={state.outputs?.video || config.videoUrl} 
                                        controls 
                                        loop 
                                        className="properties-drawer__preview-video"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Audio Output Preview */}
                        {(state.outputs?.audio || config.audioUrl) && (
                            <div className="properties-drawer__preview-card">
                                <div className="properties-drawer__preview-header">
                                    <span className="properties-drawer__preview-title">
                                        <Volume2 size={13} className="text-pink-600" /> Generated Audio
                                    </span>
                                </div>
                                <audio 
                                    src={state.outputs?.audio || config.audioUrl} 
                                    controls 
                                    className="properties-drawer__preview-audio"
                                />
                            </div>
                        )}

                        {/* Text Output Preview */}
                        {(state.outputs?.text || state.outputs?.prompt) && (
                            <div className="properties-drawer__preview-card">
                                <div className="properties-drawer__preview-header">
                                    <span className="properties-drawer__preview-title">
                                        <Type size={13} className="text-slate-700" /> Generated Text Output
                                    </span>
                                    <button
                                        type="button"
                                        className="text-[11px] text-slate-400 hover:text-slate-700 flex items-center gap-1 font-medium"
                                        onClick={() => {
                                            const txt = state.outputs?.text || state.outputs?.prompt || '';
                                            navigator.clipboard.writeText(txt);
                                            toast.info('Copied output text to clipboard');
                                        }}
                                    >
                                        <Copy size={11} /> Copy
                                    </button>
                                </div>
                                <pre className="properties-drawer__preview-text">
                                    {state.outputs?.text || state.outputs?.prompt}
                                </pre>
                            </div>
                        )}

                        {/* Empty Output State */}
                        {!hasMediaOutput && state.status !== 'FAILED' && (
                            <div className="properties-drawer__preview-empty">
                                <Sparkles size={28} className="mx-auto text-slate-300 mb-2" />
                                <div className="properties-drawer__preview-empty-title">No execution results yet</div>
                                <p className="properties-drawer__preview-empty-desc">
                                    Run this node or execute the workflow to generate outputs and preview results here.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleRunSingleNode}
                                    disabled={isTestingNode}
                                    className="px-3.5 py-1.5 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-xs transition"
                                >
                                    <Play size={12} /> Run Node Now
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ─── Drawer Sticky Footer Actions ─── */}
            <div className="properties-drawer__footer">
                <button 
                    type="button" 
                    className={`properties-drawer__run-btn ${isTestingNode ? 'properties-drawer__run-btn--loading' : ''}`}
                    disabled={isTestingNode}
                    onClick={handleRunSingleNode}
                >
                    {isTestingNode ? (
                        <><Loader2 size={14} className="animate-spin" /> Executing Node...</>
                    ) : (
                        <>
                            <Play size={13} fill="currentColor" />
                            <span>Run Node</span>
                            <span className="properties-drawer__run-btn-badge">
                                {dynamicNodeCredits > 0 ? `~${dynamicNodeCredits} cr` : 'Free'}
                            </span>
                        </>
                    )}
                </button>

                <div className="properties-drawer__footer-actions">
                    <button 
                        type="button" 
                        className="properties-drawer__footer-icon-btn"
                        onClick={() => duplicateNode(node.id)}
                        title="Duplicate Node"
                    >
                        <Copy size={14} />
                    </button>
                    <button 
                        type="button" 
                        className="properties-drawer__footer-icon-btn properties-drawer__footer-icon-btn--danger"
                        onClick={() => deleteNode(node.id)}
                        title="Delete Node"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>
        </aside>
        </>
    );
}
