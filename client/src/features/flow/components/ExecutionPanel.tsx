import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { 
    X, Play, CheckCircle2, AlertCircle, Loader2, Clock, Coins, 
    Trash2, BarChart3, ListFilter, Copy, Timer, Search, Terminal,
    Layers, ArrowUpRight, Check
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import { NODE_REGISTRY } from '../types/nodeTypes';
import { toast } from 'react-toastify';
import './ExecutionPanel.css';

const PIPELINE_STAGES = [
    { id: 'input', label: 'Input', match: (t: any) => t.includes('input') || t.includes('upload') || t === 'camera.input' || t === 'mic.input' },
    { id: 'director', label: 'AI Director', match: (t: any) => t.includes('director') || t.includes('prompt_optimizer') || t.includes('model_router') || t.includes('producer') },
    { id: 'story', label: 'Story & Screenplay', match: (t: any) => t.includes('story') || t.includes('screenplay') || t.includes('character_bible') || t.includes('location_bible') },
    { id: 'scenes', label: 'Scenes & Shots', match: (t: any) => t.includes('scenes') || t.includes('shots') || t.includes('scene_master') || t.includes('shot_list') },
    { id: 'storyboard', label: 'Storyboard', match: (t: any) => t.includes('storyboard') },
    { id: 'image', label: 'Image AI', match: (t: any) => (t.startsWith('ai.') && (t.includes('image') || t.includes('sketch') || t.includes('concept') || t.includes('relighting') || t.includes('poster'))) || t === 'image.generate' },
    { id: 'video', label: 'Video Gen', match: (t: any) => (t.startsWith('ai.') && (t.includes('video') || t.includes('motion') || t.includes('camera'))) || t === 'video.generate' },
    { id: 'audio', label: 'Audio & Voice', match: (t: any) => t.includes('audio') || t.includes('voice') || t.includes('music') || t.includes('sfx') || t.includes('dialogue') || t.includes('lip_sync') },
    { id: 'edit', label: 'Edit & FX', match: (t: any) => t.includes('editor') || t.startsWith('processing.') || t.includes('interpolation') || t.includes('stabilization') },
    { id: 'qc', label: 'QC & Review', match: (t: any) => t.includes('quality') || t.includes('continuity') || t.includes('approval') },
    { id: 'output', label: 'Final Film', match: (t: any) => t.startsWith('output.') }
];

export default function ExecutionPanel() {
    const { 
        isExecutionPanelOpen, 
        toggleExecutionPanel, 
        runStatus, 
        activeRunId, 
        nodeStates, 
        nodes, 
        executionLogs, 
        clearExecutionLogs,
        getEstimatedCost
    } = useFlowStore();

    const [activeTab, setActiveTab] = useState('logs'); // 'logs' | 'breakdown'
    const [logFilter, setLogFilter] = useState('all'); // 'all' | 'info' | 'error' | 'success' | 'warn'
    const [searchQuery, setSearchQuery] = useState('');
    const [runStartTime, setRunStartTime] = useState<any>(null);
    const [elapsed, setElapsed] = useState('00:00');
    const [copiedLogs, setCopiedLogs] = useState(false);
    const logsEndRef = useRef<any>(null);
    const progressBarRef = useRef<any>(null);

    // Track when a run starts
    useEffect(() => {
        if (runStatus === 'RUNNING' && !runStartTime) {
            setRunStartTime(Date.now());
        } else if (runStatus !== 'RUNNING') {
            setRunStartTime(null);
        }
    }, [runStatus]);

    // Update elapsed timer every second while running
    useEffect(() => {
        if (runStatus !== 'RUNNING' || !runStartTime) {
            setElapsed('00:00');
            return;
        }
        const interval = setInterval(() => {
            const diff = Math.floor((Date.now() - runStartTime) / 1000);
            const mins = String(Math.floor(diff / 60)).padStart(2, '0');
            const secs = String(diff % 60).padStart(2, '0');
            setElapsed(`${mins}:${secs}`);
        }, 1000);
        return () => clearInterval(interval);
    }, [runStatus, runStartTime]);

    // Auto-scroll to latest log entry
    useEffect(() => {
        if (logsEndRef.current && activeTab === 'logs') {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
    }, [executionLogs.length, activeTab]);

    const completedNodesCount = Object.values(nodeStates).filter(s => s.status === 'COMPLETED').length;
    const totalNodesCount = nodes.length;
    const progressPercent = totalNodesCount > 0 ? Math.round((completedNodesCount / totalNodesCount) * 100) : 0;
    const totalCost = getEstimatedCost();

    useLayoutEffect(() => {
        if (progressBarRef.current) {
            progressBarRef.current.style.width = `${progressPercent}%`;
        }
    }, [progressPercent]);

    const stageStatusMap = useMemo(() => {
        return PIPELINE_STAGES.map(stage => {
            const stageNodes = nodes.filter(n => stage.match(n.type));
            if (stageNodes.length === 0) {
                return { ...stage, count: 0, status: 'IDLE' };
            }
            const hasFailed = stageNodes.some(n => nodeStates[n.id]?.status === 'FAILED');
            const hasRunning = stageNodes.some(n => nodeStates[n.id]?.status === 'RUNNING');
            const allCompleted = stageNodes.every(n => nodeStates[n.id]?.status === 'COMPLETED');
            let status = 'PENDING';
            if (hasFailed) status = 'FAILED';
            else if (hasRunning) status = 'RUNNING';
            else if (allCompleted) status = 'COMPLETED';
            return {
                ...stage,
                count: stageNodes.length,
                status
            };
        });
    }, [nodes, nodeStates]);

    const filteredLogs = useMemo(() => {
        return executionLogs.filter(l => {
            const matchesLevel = logFilter === 'all' || l.level === logFilter;
            const matchesQuery = !searchQuery.trim() || 
                l.message?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                l.nodeId?.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesLevel && matchesQuery;
        });
    }, [executionLogs, logFilter, searchQuery]);

    if (!isExecutionPanelOpen) return null;

    const handleCopyLogs = () => {
        const text = executionLogs.map(l => `[${l.timestamp}] [${(l.level || 'INFO').toUpperCase()}] ${l.message}`).join('\n');
        navigator.clipboard.writeText(text).then(() => {
            setCopiedLogs(true);
            toast.success('Logs copied to clipboard');
            setTimeout(() => setCopiedLogs(false), 2000);
        }).catch(() => {
            toast.error('Failed to copy logs');
        });
    };

    return (
        <aside className="flow-execution-panel" aria-label="Workflow Execution Terminal">
            {/* ─── Top Header Strip ─── */}
            <div className="flow-exec-header">
                <div className="flow-exec-header-left">
                    <div className={`flow-exec-status-pill ${(runStatus || 'idle').toLowerCase()}`}>
                        {runStatus === 'RUNNING' && <Loader2 size={12} className="animate-spin text-[#106876]" />}
                        {runStatus === 'COMPLETED' && <CheckCircle2 size={12} className="text-emerald-600" />}
                        {runStatus === 'FAILED' && <AlertCircle size={12} className="text-rose-600" />}
                        {runStatus === 'IDLE' && <Clock size={12} className="text-slate-400" />}
                        <span>{runStatus || 'IDLE'}</span>
                    </div>

                    <div className="flow-exec-title-group">
                        <span className="flow-exec-heading">Execution Terminal</span>
                        {activeRunId && (
                            <span className="flow-exec-run-id" title={`Run ID: ${activeRunId}`}>
                                {activeRunId.slice(-8)}
                            </span>
                        )}
                        {runStatus === 'RUNNING' && (
                            <span className="flow-exec-elapsed" title="Execution duration">
                                <Timer size={11} /> {elapsed}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flow-exec-header-right">
                    {/* Navigation Tabs */}
                    <div className="flow-exec-nav-tabs">
                        <button
                            type="button"
                            className={`flow-exec-tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
                            onClick={() => setActiveTab('logs')}
                        >
                            <Terminal size={12} />
                            <span>Logs ({executionLogs.length})</span>
                        </button>
                        <button
                            type="button"
                            className={`flow-exec-tab-btn ${activeTab === 'breakdown' ? 'active' : ''}`}
                            onClick={() => setActiveTab('breakdown')}
                        >
                            <Layers size={12} />
                            <span>Cost & DAG ({totalCost} cr)</span>
                        </button>
                    </div>

                    {/* Total Cost Badge */}
                    <div className="flow-exec-cost-chip" title="Total pipeline estimated credits">
                        <Coins size={12} />
                        <span>{totalCost} cr</span>
                    </div>

                    {/* Copy and Clear Controls */}
                    {activeTab === 'logs' && (
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                className="flow-exec-icon-btn"
                                onClick={handleCopyLogs}
                                title="Copy all logs to clipboard"
                            >
                                {copiedLogs ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                            </button>
                            <button
                                type="button"
                                className="flow-exec-icon-btn"
                                onClick={clearExecutionLogs}
                                title="Clear execution log history"
                            >
                                <Trash2 size={13} />
                            </button>
                        </div>
                    )}

                    {/* Close Panel Button */}
                    <button
                        type="button"
                        className="flow-exec-icon-btn flow-exec-icon-btn--close"
                        onClick={toggleExecutionPanel}
                        title="Close Execution Panel"
                    >
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* ─── Top Progress Indicator Track ─── */}
            <div className="flow-exec-progress-track">
                <div 
                    ref={progressBarRef}
                    className="flow-exec-progress-bar"
                />
            </div>

            {/* ─── Production Pipeline Tracker Strip ─── */}
            <div className="flow-exec-pipeline-strip" title="Sequential AI Production Pipeline Stages">
                {stageStatusMap.map((stage, idx) => {
                    const isCompleted = stage.status === 'COMPLETED';
                    const isRunning = stage.status === 'RUNNING';
                    const isFailed = stage.status === 'FAILED';
                    const isIdle = stage.status === 'IDLE';

                    return (
                        <React.Fragment key={stage.id}>
                            <div className={`flow-pipeline-step ${stage.status.toLowerCase()} ${isIdle ? 'idle' : ''}`}>
                                <span className="flow-pipeline-step-badge">
                                    {isCompleted && <Check size={11} className="text-emerald-500" />}
                                    {isRunning && <Loader2 size={11} className="animate-spin text-[#106876]" />}
                                    {isFailed && <AlertCircle size={11} className="text-rose-500" />}
                                    {(stage.status === 'PENDING' || isIdle) && <span className="flow-pipeline-bullet" />}
                                </span>
                                <span className="flow-pipeline-step-label">{stage.label}</span>
                                {stage.count > 0 && <span className="flow-pipeline-step-count">{stage.count}</span>}
                            </div>
                            {idx < stageStatusMap.length - 1 && (
                                <span className="flow-pipeline-arrow">→</span>
                            )}
                        </React.Fragment>
                    );
                })}
            </div>

            {/* ─── Sub-Toolbar Filter Row (when Logs Tab active) ─── */}
            {activeTab === 'logs' && (
                <div className="flow-exec-subtoolbar">
                    <div className="flow-exec-filter-pills">
                        {['all', 'info', 'success', 'warn', 'error'].map(level => (
                            <button
                                key={level}
                                type="button"
                                className={`flow-exec-filter-pill ${logFilter === level ? 'active' : ''}`}
                                onClick={() => setLogFilter(level)}
                            >
                                {level}
                            </button>
                        ))}
                    </div>

                    <div className="flow-exec-search-wrapper">
                        <Search size={11} className="flow-exec-search-icon" />
                        <input
                            type="text"
                            className="flow-exec-search-input"
                            placeholder="Filter logs or node ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
            )}

            {/* ─── Main Content Container ─── */}
            {activeTab === 'logs' ? (
                <div className="flow-exec-logs-container">
                    {filteredLogs.length === 0 ? (
                        <div className="flow-exec-empty-state">
                            <Terminal size={24} className="text-slate-600 mb-1" />
                            <div className="flow-exec-empty-title">
                                {runStatus === 'RUNNING' 
                                    ? 'Topologically scheduling execution waves...' 
                                    : searchQuery 
                                        ? `No logs match "${searchQuery}"`
                                        : logFilter !== 'all' 
                                            ? `No ${logFilter} logs to display`
                                            : 'No execution logs recorded'}
                            </div>
                            <p className="flow-exec-empty-desc">
                                {runStatus === 'RUNNING'
                                    ? 'As nodes execute, live pipeline events, model tokens, and asset URLs will stream in real time.'
                                    : 'Click "Run Flow" in the header to execute the canvas pipeline and inspect live node outputs.'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-0.5">
                            {filteredLogs.map((log) => (
                                <div key={log.id} className="flow-exec-log-row">
                                    <span className="flow-exec-log-time">{log.timestamp}</span>
                                    <span className={`flow-exec-log-badge ${(log.level || 'info').toLowerCase()}`}>
                                        {log.level || 'info'}
                                    </span>
                                    <span className="flow-exec-log-msg">
                                        {log.nodeId && <code className="mr-1.5">{log.nodeId}</code>}
                                        {log.message}
                                    </span>
                                </div>
                            ))}
                            <div ref={logsEndRef} />
                        </div>
                    )}
                </div>
            ) : (
                /* ─── Cost & DAG Breakdown Container ─── */
                <div className="flow-exec-breakdown-container">
                    <div className="flow-exec-breakdown-header">
                        <div className="flow-exec-breakdown-title">
                            DAG Node Pipeline & Credit Allocation ({nodes.length} nodes)
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                            Total Pipeline: <strong className="text-[#106876]">{totalCost} cr</strong>
                        </span>
                    </div>

                    <div className="flow-exec-breakdown-grid">
                        {nodes.map(node => {
                            const def: Record<string, any> = NODE_REGISTRY[node.type] || {};
                            const state = nodeStates[node.id] || { status: 'WAITING' };
                            const estimatedCredits = def.estimatedCredits !== undefined ? def.estimatedCredits : 0;
                            const statusLower = (state.status || 'waiting').toLowerCase();

                            return (
                                <div key={node.id} className="flow-exec-breakdown-card">
                                    <div className="flow-exec-breakdown-info">
                                        <div className="flow-exec-breakdown-name">
                                            {node.label || def.label || node.type}
                                        </div>
                                        <div className="flow-exec-breakdown-id">
                                            {node.id} • {node.type}
                                        </div>
                                    </div>

                                    <div className="flow-exec-breakdown-badges">
                                        <span className="flow-exec-cost-pill">
                                            {estimatedCredits > 0 ? `${estimatedCredits} cr` : 'Free'}
                                        </span>
                                        <span className={`flow-exec-status-tag ${statusLower}`}>
                                            {state.status || 'WAITING'}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </aside>
    );
}
