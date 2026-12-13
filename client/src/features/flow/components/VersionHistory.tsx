import React, { useState, useEffect, useCallback } from 'react';
import { 
    GitCommit, RotateCcw, Clock, Eye, CheckCircle, AlertTriangle, 
    X, Loader2, ArrowLeft, Layers, ShieldCheck, GitCompareArrows,
    Plus, Minus, RefreshCw
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';
import './VersionHistory.css';

export default function VersionHistory() {
    const { flowId, currentVersion, setFlow } = useFlowStore();
    const { isVersionHistoryOpen, toggleVersionHistory } = useFlowUIStore();

    const [versions, setVersions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedVersion, setSelectedVersion] = useState<any>(null);
    const [versionDetails, setVersionDetails] = useState<any>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [isReverting, setIsReverting] = useState(false);
    const [compareDiff, setCompareDiff] = useState<any>(null);
    const [compareTarget, setCompareTarget] = useState<any>(null);
    const [loadingCompare, setLoadingCompare] = useState(false);

    const handleCompare = async (versionNum: any) => {
        if (!flowId || versionNum === currentVersion) return;
        setCompareTarget(versionNum);
        setLoadingCompare(true);
        try {
            const res = await flowService.compareVersions(flowId, versionNum, currentVersion);
            if (res.data?.success) {
                setCompareDiff(res.data.diff);
            }
        } catch (err) {
            console.error('Compare versions error:', err);
            toast.error('Failed to compare versions');
        } finally {
            setLoadingCompare(false);
        }
    };

    // Fetch versions list
    const fetchVersions = useCallback(async () => {
        if (!flowId) return;
        setLoading(true);
        try {
            const res = await flowService.getFlowVersions(flowId);
            if (res.data?.success) {
                setVersions(res.data.versions || []);
            }
        } catch (err) {
            console.error('Failed to load version history:', err);
            toast.error('Failed to load version history');
        } finally {
            setLoading(false);
        }
    }, [flowId]);

    useEffect(() => {
        if (isVersionHistoryOpen && flowId) {
            fetchVersions();
            setSelectedVersion(null);
            setVersionDetails(null);
        }
    }, [isVersionHistoryOpen, flowId, fetchVersions]);

    // Inspect specific version details
    const handleSelectVersion = async (verNum: any) => {
        setSelectedVersion(verNum);
        setLoadingDetails(true);
        try {
            const res = await flowService.getVersionDetails(flowId, verNum);
            if (res.data?.success && res.data.version) {
                setVersionDetails(res.data.version);
            }
        } catch (err) {
            console.error('Failed to fetch version details:', err);
            toast.error('Failed to load version details');
        } finally {
            setLoadingDetails(false);
        }
    };

    // Rollback to selected version
    const handleRevert = async (verNum: any) => {
        if (!window.confirm(`Are you sure you want to restore Version ${verNum}? Current unsaved changes will be replaced.`)) {
            return;
        }

        setIsReverting(true);
        try {
            const res = await flowService.revertFlowVersion(flowId, verNum);
            if (res.data?.success && res.data.flow) {
                setFlow(res.data.flow);
                toast.success(`Workflow successfully reverted to Version ${verNum}`);
                fetchVersions();
                setSelectedVersion(null);
                setVersionDetails(null);
            }
        } catch (err: any) {
            console.error('Revert version error:', err);
            toast.error(err.response?.data?.error || `Failed to revert to Version ${verNum}`);
        } finally {
            setIsReverting(false);
        }
    };

    if (!isVersionHistoryOpen) return null;

    return (
        <aside className="flow-drawer right flow-version-history-drawer">
            <div className="flow-drawer-header">
                <div className="flow-version-history-header-left">
                    <div className="p-1.5 rounded-md bg-[#106876]/10 text-[#106876]">
                        <GitCommit size={18} />
                    </div>
                    <div>
                        <span className="flow-drawer-title">Version History</span>
                        <div className="text-[11px] text-slate-500">
                            Current active: <span className="font-semibold text-[#106876]">v{currentVersion}</span>
                        </div>
                    </div>
                </div>
                <button 
                    type="button" 
                    className="flow-node-btn-ghost p-1 hover:bg-slate-100 rounded-md" 
                    onClick={toggleVersionHistory}
                >
                    <X size={16} />
                </button>
            </div>

            <div className="flow-drawer-list p-3 space-y-3">
                {/* Detailed Version Preview Card */}
                {selectedVersion && (
                    <div className="p-3.5 bg-slate-50 border border-[#106876]/30 rounded-xl mb-3 shadow-sm animate-in fade-in duration-200">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                            <button
                                type="button"
                                onClick={() => { setSelectedVersion(null); setVersionDetails(null); }}
                                className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 transition"
                            >
                                <ArrowLeft size={13} />
                                <span>Back to timeline</span>
                            </button>
                            <span className="text-xs font-bold text-[#106876] bg-[#106876]/10 px-2 py-0.5 rounded-full">
                                Version {selectedVersion}
                            </span>
                        </div>

                        {loadingDetails ? (
                            <div className="py-6 flex flex-col items-center justify-center text-slate-400 text-xs">
                                <Loader2 size={20} className="animate-spin text-[#106876] mb-1.5" />
                                Loading snapshot data...
                            </div>
                        ) : versionDetails ? (
                            <div className="pt-3 space-y-2.5 text-xs">
                                <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Change Summary</span>
                                    <p className="text-slate-700 font-medium">{versionDetails.change_summary || 'Manual snapshot'}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-2 py-2 border-y border-slate-200/80">
                                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-center">
                                        <span className="text-[10px] text-slate-400 block">Nodes</span>
                                        <span className="text-sm font-bold text-slate-800">
                                            {Array.isArray(versionDetails.nodes) ? versionDetails.nodes.length : 0}
                                        </span>
                                    </div>
                                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-center">
                                        <span className="text-[10px] text-slate-400 block">Connections</span>
                                        <span className="text-sm font-bold text-slate-800">
                                            {Array.isArray(versionDetails.edges) ? versionDetails.edges.length : 0}
                                        </span>
                                    </div>
                                </div>
                                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                                    <Clock size={12} />
                                    <span>{new Date(versionDetails.created_at).toLocaleString()}</span>
                                </div>

                                {selectedVersion !== currentVersion ? (
                                    <button
                                        type="button"
                                        disabled={isReverting}
                                        onClick={() => handleRevert(selectedVersion)}
                                        className="w-full mt-2 py-2 px-3 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg shadow-sm flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                                    >
                                        {isReverting ? (
                                            <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                            <RotateCcw size={14} />
                                        )}
                                        <span>Restore Version {selectedVersion}</span>
                                    </button>
                                ) : (
                                    <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 py-1.5 rounded-lg border border-emerald-200">
                                        <CheckCircle size={13} />
                                        <span>Current Active Version</span>
                                    </div>
                                )}
                            </div>
                        ) : null}
                    </div>
                )}

                {/* Timeline List */}
                {loading ? (
                    <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
                        <Loader2 size={24} className="animate-spin text-[#106876] mb-2" />
                        Fetching version snapshots...
                    </div>
                ) : versions.length === 0 ? (
                    <div className="py-10 text-center text-slate-400 text-xs">
                        <Clock size={28} className="mx-auto mb-2 text-slate-300" />
                        No past versions recorded yet. Save changes to create version points.
                    </div>
                ) : (
                    <div className="relative border-l-2 border-slate-200 ml-3.5 space-y-4 py-1">
                        {versions.map((ver) => {
                            const isCurrent = ver.version === currentVersion;
                            return (
                                <div key={ver.id || ver.version} className="relative pl-5 group">
                                    {/* Timeline Marker Dot */}
                                    <div className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                        isCurrent 
                                            ? 'bg-[#106876] border-white shadow-sm ring-2 ring-[#106876]/30' 
                                            : 'bg-white border-slate-300 group-hover:border-[#106876]'
                                    }`}>
                                        {isCurrent && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                                    </div>

                                    {/* Version Item Card */}
                                    <div className={`p-3 rounded-xl border transition-all ${
                                        isCurrent 
                                            ? 'bg-[#106876]/5 border-[#106876]/40 shadow-xs' 
                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
                                    }`}>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <div className="flex items-center gap-1.5">
                                                <span className={`text-xs font-bold ${isCurrent ? 'text-[#106876]' : 'text-slate-800'}`}>
                                                    Version {ver.version}
                                                </span>
                                                {isCurrent && (
                                                    <span className="text-[10px] px-1.5 py-0.2 bg-[#106876] text-white rounded font-medium">
                                                        Active
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-[10px] text-slate-400 font-mono">
                                                {ver.node_count || 0} nodes
                                            </span>
                                        </div>

                                        <p className="text-xs text-slate-600 line-clamp-1 mb-2">
                                            {ver.change_summary || 'Auto-saved state'}
                                        </p>

                                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] text-slate-400">
                                            <span>{new Date(ver.created_at).toLocaleDateString()} {new Date(ver.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectVersion(ver.version)}
                                                    className="px-2 py-0.5 text-xs text-slate-600 hover:text-[#106876] hover:bg-slate-100 rounded transition"
                                                >
                                                    Inspect
                                                </button>
                                                {!isCurrent && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCompare(ver.version)}
                                                            className="px-2 py-0.5 text-xs text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded transition"
                                                            title={`Compare v${ver.version} with current v${currentVersion}`}
                                                        >
                                                            {loadingCompare && compareTarget === ver.version 
                                                                ? <Loader2 size={11} className="animate-spin" /> 
                                                                : 'Compare'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRevert(ver.version)}
                                                            className="px-2 py-0.5 text-xs font-semibold text-[#106876] hover:bg-[#106876]/10 rounded transition"
                                                        >
                                                            Restore
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        {/* Compare Diff Summary */}
                                        {compareDiff && compareTarget === ver.version && (
                                            <div className="mt-2 p-2.5 bg-purple-50/50 border border-purple-200/60 rounded-lg text-xs space-y-1.5 animate-in fade-in duration-200">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-purple-700 flex items-center gap-1">
                                                        <GitCompareArrows size={12} /> v{ver.version} vs v{currentVersion}
                                                    </span>
                                                    <button type="button" onClick={() => { setCompareDiff(null); setCompareTarget(null); }} className="text-slate-400 hover:text-slate-700">
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                                {compareDiff.addedNodes?.length > 0 && (
                                                    <div className="flex items-center gap-1.5 text-emerald-700">
                                                        <Plus size={11} /> <span>{compareDiff.addedNodes.length} node(s) added</span>
                                                    </div>
                                                )}
                                                {compareDiff.removedNodes?.length > 0 && (
                                                    <div className="flex items-center gap-1.5 text-rose-600">
                                                        <Minus size={11} /> <span>{compareDiff.removedNodes.length} node(s) removed</span>
                                                    </div>
                                                )}
                                                {compareDiff.modifiedNodes?.length > 0 && (
                                                    <div className="flex items-center gap-1.5 text-amber-600">
                                                        <RefreshCw size={11} /> <span>{compareDiff.modifiedNodes.length} node(s) modified</span>
                                                    </div>
                                                )}
                                                {compareDiff.edgeDiff && (
                                                    <div className="text-slate-500 pt-1 border-t border-purple-200/40">
                                                        Edges: +{compareDiff.edgeDiff.added || 0} / -{compareDiff.edgeDiff.removed || 0}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </aside>
    );
}
