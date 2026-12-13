import React, { useEffect, useState } from 'react';
import { 
    X, GitFork, ArrowRight, Image as ImageIcon, Video as VideoIcon, 
    Music, FileText, Loader2, ExternalLink, Copy, Check 
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';

export default function AssetLineageDrawer() {
    const { flowId, nodes, selectedNodeId, nodeStates } = useFlowStore();
    const { isLineageOpen, toggleLineage } = useFlowUIStore();

    const [lineageData, setLineageData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [copiedUrl, setCopiedUrl] = useState<any>(null);

    // Identify target asset: either from selected node output, or workflow general lineage
    const selectedNode = nodes.find(n => n.id === selectedNodeId);
    const selectedNodeOutputs = (selectedNodeId ? nodeStates[selectedNodeId]?.outputs : undefined) || {};
    const targetAssetId = selectedNodeOutputs.assetId || selectedNode?.config?.assetId || null;

    useEffect(() => {
        if (!isLineageOpen) return;

        const fetchLineage = async () => {
            setLoading(true);
            try {
                if (targetAssetId) {
                    const res = await flowService.getAssetLineage(targetAssetId);
                    if (res.data?.success) {
                        setLineageData({ type: 'asset', data: res.data.lineage });
                        return;
                    }
                }
                if (flowId) {
                    const res = await flowService.getFlowLineage(flowId);
                    if (res.data?.success) {
                        setLineageData({ type: 'flow', relations: res.data.lineage || [] });
                        return;
                    }
                }
                setLineageData(null);
            } catch (err: any) {
                console.warn('[AssetLineageDrawer] Error loading lineage:', err.message);
                setLineageData(null);
            } finally {
                setLoading(false);
            }
        };

        fetchLineage();
    }, [isLineageOpen, targetAssetId, flowId]);

    if (!isLineageOpen) return null;

    const handleCopyUrl = (url: any) => {
        if (!url) return;
        navigator.clipboard.writeText(url);
        setCopiedUrl(url);
        toast.success('Asset URL copied to clipboard');
        setTimeout(() => setCopiedUrl(null), 2000);
    };

    return (
        <aside className="flow-drawer right flow-lineage-drawer">
            {/* Header */}
            <div className="flow-drawer-header">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-[#106876]/10 flex items-center justify-center text-[#106876]">
                        <GitFork size={14} />
                    </div>
                    <div>
                        <div className="flow-drawer-title">Asset Lineage & Provenance</div>
                        <div className="text-[11px] text-slate-400">
                            {targetAssetId ? `Inspecting Asset: ${targetAssetId.slice(0, 12)}...` : 'Workflow Asset Graph'}
                        </div>
                    </div>
                </div>
                <button 
                    type="button" 
                    className="flow-node-btn-ghost text-slate-400 hover:text-slate-700" 
                    onClick={toggleLineage}
                >
                    <X size={16} />
                </button>
            </div>

            <div className="flow-drawer-body">
                {loading ? (
                    <div className="py-12 text-center text-slate-400">
                        <Loader2 size={24} className="animate-spin text-[#106876] mx-auto mb-2" />
                        <span className="text-xs">Traversing provenance graph...</span>
                    </div>
                ) : !lineageData ? (
                    <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                        <GitFork size={28} className="text-slate-300 mx-auto mb-2" />
                        <div className="text-xs font-semibold text-slate-700">No Asset Provenance Recorded</div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            Run generation nodes (e.g. Image Gen, Video Gen, Upscale) to track full parent-to-child media relationships.
                        </p>
                    </div>
                ) : lineageData.type === 'asset' ? (
                    /* Single Asset Focused Provenance View */
                    <div className="space-y-4">
                        {/* Parent Assets */}
                        <div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                Upstream Parent Inputs ({lineageData.data.parents?.length || 0})
                            </div>
                            {lineageData.data.parents?.length === 0 ? (
                                <div className="text-[11px] text-slate-400 italic p-2 bg-slate-50 rounded">
                                    Root generation asset (no parent media).
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {lineageData.data.parents.map((p: any, idx: any) => (
                                        <div key={idx} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3">
                                            {p.url && (
                                                <img src={p.url} alt="Parent Asset" className="w-12 h-12 rounded object-cover border border-slate-200" />
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-semibold text-slate-700 truncate">{p.parent_asset_id}</div>
                                                <div className="text-[10px] text-slate-400">Relation: {p.relation_type}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Focus Asset Card */}
                        <div className="p-3 bg-white border-2 border-[#106876] rounded-xl shadow-xs space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#106876] bg-[#106876]/10 px-2 py-0.5 rounded-full">
                                    Current Asset
                                </span>
                                <div className="flex items-center gap-1">
                                    {lineageData.data.asset?.url && (
                                        <>
                                            <button 
                                                type="button" 
                                                className="p-1 text-slate-400 hover:text-slate-700" 
                                                onClick={() => handleCopyUrl(lineageData.data.asset.url)}
                                                title="Copy asset URL"
                                            >
                                                {copiedUrl === lineageData.data.asset.url ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                                            </button>
                                            <a 
                                                href={lineageData.data.asset.url} 
                                                target="_blank" 
                                                rel="noreferrer"
                                                className="p-1 text-slate-400 hover:text-slate-700"
                                                title="Open original media"
                                            >
                                                <ExternalLink size={13} />
                                            </a>
                                        </>
                                    )}
                                </div>
                            </div>

                            {lineageData.data.asset?.url && (
                                <div className="w-full rounded-lg overflow-hidden border border-slate-200 bg-black/5 aspect-video flex items-center justify-center">
                                    {lineageData.data.asset.type === 'video' ? (
                                        <video src={lineageData.data.asset.url} controls className="w-full h-full object-contain" />
                                    ) : (
                                        <img src={lineageData.data.asset.url} alt="Asset" className="w-full h-full object-contain" />
                                    )}
                                </div>
                            )}

                            <div className="text-xs font-mono text-slate-600 truncate">
                                ID: {lineageData.data.assetId}
                            </div>
                            {lineageData.data.asset?.model && (
                                <div className="text-[11px] text-slate-500">
                                    Model: <strong>{lineageData.data.asset.model}</strong>
                                </div>
                            )}
                        </div>

                        {/* Derived Progeny */}
                        <div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                Downstream Derived Assets ({lineageData.data.derived?.length || 0})
                            </div>
                            {lineageData.data.derived?.length === 0 ? (
                                <div className="text-[11px] text-slate-400 italic p-2 bg-slate-50 rounded">
                                    No downstream derived assets generated yet.
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {lineageData.data.derived.map((d: any, idx: any) => (
                                        <div key={idx} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3">
                                            {d.url && (
                                                <img src={d.url} alt="Derived Child" className="w-12 h-12 rounded object-cover border border-slate-200" />
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-semibold text-slate-700 truncate">{d.asset_id}</div>
                                                <div className="text-[10px] text-slate-400">Relation: {d.relation_type}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Workflow Wide Timeline View */
                    <div className="space-y-3">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            Workflow Relations ({lineageData.relations.length})
                        </div>
                        {lineageData.relations.map((rel: any, idx: any) => (
                            <div key={idx} className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-2">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-slate-700">{rel.relation_type}</span>
                                    <span className="text-slate-400">{rel.asset_model || ''}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    {rel.parent_url && (
                                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                                            <img src={rel.parent_url} alt="Parent" className="w-full h-full object-cover" />
                                        </div>
                                    )}
                                    {rel.parent_url && <ArrowRight size={14} className="text-slate-400 shrink-0" />}
                                    {rel.asset_url && (
                                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#106876] shrink-0">
                                            <img src={rel.asset_url} alt="Output" className="w-full h-full object-cover" />
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0 text-xs text-slate-600">
                                        <div className="truncate font-mono text-[10px] text-slate-400">To: {rel.asset_id}</div>
                                        <div className="text-[11px] font-medium text-slate-800 capitalize">{rel.asset_type || 'Media'}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
    );
}
