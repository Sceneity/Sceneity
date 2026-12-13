import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    X, Film, Tv, Layers, Download, Share2, ArrowRight, 
    Loader2, Check, Copy, Plus, Trash2, Sparkles 
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';

export default function HandoffModal() {
    const navigate = useNavigate();
    const { flowId, flowName, nodes, variables, exportFlow, activeRunId } = useFlowStore();
    const { isHandoffModalOpen, toggleHandoffModal } = useFlowUIStore();

    const [activeTab, setActiveTab] = useState('handoff'); // 'handoff' | 'batch' | 'json'
    const [isExportingTimeline, setIsExportingTimeline] = useState(false);
    const [isExportingStoryboard, setIsExportingStoryboard] = useState(false);

    // Batch variations state
    const [batchList, setBatchList] = useState([
        { promptSuffix: 'in cinematic golden hour glow', style: 'luxury' },
        { promptSuffix: 'in neon cyberpunk night lighting', style: 'cyberpunk' },
        { promptSuffix: 'in soft minimalist daylight studio', style: 'minimalist' }
    ]);
    const [isBatchRunning, setIsBatchRunning] = useState(false);

    if (!isHandoffModalOpen) return null;

    const handleExportToTimeline = async () => {
        if (!flowId) {
            toast.warning('Please save your workflow to cloud before exporting to Timeline');
            return;
        }
        setIsExportingTimeline(true);
        try {
            const res = await flowService.exportToTimeline(flowId, { runId: activeRunId });
            if (res.data?.success && res.data.projectId) {
                toast.success('Converted to Multi-Track Video Timeline!');
                toggleHandoffModal();
                navigate(res.data.editorUrl);
            }
        } catch (err: any) {
            console.error('Export to Timeline error:', err);
            toast.error(err.response?.data?.error || 'Failed to export to Timeline');
        } finally {
            setIsExportingTimeline(false);
        }
    };

    const handleExportToStoryboard = async () => {
        if (!flowId) {
            toast.warning('Please save your workflow to cloud before exporting to Storyboard');
            return;
        }
        setIsExportingStoryboard(true);
        try {
            const res = await flowService.exportToStoryboard(flowId, { runId: activeRunId });
            if (res.data?.success && res.data.storyboardId) {
                toast.success('Converted to Storyboard Scenes & Shots!');
                toggleHandoffModal();
                navigate(res.data.storyboardUrl);
            }
        } catch (err: any) {
            console.error('Export to Storyboard error:', err);
            toast.error(err.response?.data?.error || 'Failed to export to Storyboard');
        } finally {
            setIsExportingStoryboard(false);
        }
    };

    const handleAddBatchVariation = () => {
        setBatchList([...batchList, { promptSuffix: '', style: 'cinematic' }]);
    };

    const handleUpdateBatch = (index: number, field: string, value: any) => {
        const next: Record<string, any>[] = [...batchList];
        if (next[index]) next[index][field] = value;
        setBatchList(next as any);
    };

    const handleRemoveBatch = (index: any) => {
        setBatchList(batchList.filter((_, idx) => idx !== index));
    };

    const handleRunBatch = async () => {
        if (!flowId) {
            toast.warning('Please save your workflow before running batch executions');
            return;
        }
        setIsBatchRunning(true);
        try {
            const res = await flowService.batchRunFlow(flowId, { batchVariables: batchList });
            if (res.data?.success) {
                toast.success(`Queued ${res.data.totalQueued} batch variation runs!`);
                toggleHandoffModal();
            }
        } catch (err: any) {
            console.error('Batch run error:', err);
            toast.error(err.response?.data?.error || 'Failed to trigger batch run');
        } finally {
            setIsBatchRunning(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#106876]/10 flex items-center justify-center text-[#106876]">
                            <Share2 size={16} />
                        </div>
                        <div>
                            <div className="text-base font-bold text-slate-800">Share & Studio Handoffs</div>
                            <div className="text-xs text-slate-400">Export workflow DAG or bridge into other Creative OS studios</div>
                        </div>
                    </div>
                    <button 
                        type="button"
                        className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                        onClick={toggleHandoffModal}
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="flex border-b border-slate-200 px-6 gap-6 text-xs font-semibold text-slate-500">
                    <button
                        type="button"
                        className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                            activeTab === 'handoff' ? 'border-[#106876] text-[#106876]' : 'border-transparent hover:text-slate-800'
                        }`}
                        onClick={() => setActiveTab('handoff')}
                    >
                        <Film size={14} />
                        <span>Cross-Studio Handoff</span>
                    </button>
                    <button
                        type="button"
                        className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                            activeTab === 'batch' ? 'border-[#106876] text-[#106876]' : 'border-transparent hover:text-slate-800'
                        }`}
                        onClick={() => setActiveTab('batch')}
                    >
                        <Layers size={14} />
                        <span>Batch Sweep Runner</span>
                    </button>
                    <button
                        type="button"
                        className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
                            activeTab === 'json' ? 'border-[#106876] text-[#106876]' : 'border-transparent hover:text-slate-800'
                        }`}
                        onClick={() => setActiveTab('json')}
                    >
                        <Download size={14} />
                        <span>Export Flow Package</span>
                    </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 overflow-y-auto space-y-4">
                    {activeTab === 'handoff' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Card 1: Timeline Video Editor */}
                            <div className="p-5 rounded-xl border border-slate-200 hover:border-[#106876] bg-slate-50/50 hover:bg-white transition-all flex flex-col justify-between group">
                                <div>
                                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                                        <Film size={20} />
                                    </div>
                                    <div className="text-sm font-bold text-slate-800">Timeline Video Editor</div>
                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                        Arranges all generated video clips, image stills, voiceovers, and music tracks onto multi-track NLE timeline layers.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={isExportingTimeline}
                                    onClick={handleExportToTimeline}
                                    className="mt-5 w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#106876] hover:bg-[#0d5561] rounded-lg shadow-xs transition-colors disabled:opacity-50"
                                >
                                    {isExportingTimeline ? (
                                        <><Loader2 size={14} className="animate-spin" /> Assembling Tracks...</>
                                    ) : (
                                        <><span>Open in Timeline Studio</span> <ArrowRight size={13} /></>
                                    )}
                                </button>
                            </div>

                            {/* Card 2: Storyboard Studio */}
                            <div className="p-5 rounded-xl border border-slate-200 hover:border-[#106876] bg-slate-50/50 hover:bg-white transition-all flex flex-col justify-between group">
                                <div>
                                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                                        <Tv size={20} />
                                    </div>
                                    <div className="text-sm font-bold text-slate-800">Storyboard Studio</div>
                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                        Converts flow generation nodes into sequential storyboard scenes and shots with visual prompt continuity auditing.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={isExportingStoryboard}
                                    onClick={handleExportToStoryboard}
                                    className="mt-5 w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
                                >
                                    {isExportingStoryboard ? (
                                        <><Loader2 size={14} className="animate-spin" /> Formatting Storyboard...</>
                                    ) : (
                                        <><span>Open in Storyboard Studio</span> <ArrowRight size={13} /></>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {activeTab === 'batch' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-xs font-bold text-slate-700">Parameter Variation Sweep</div>
                                    <div className="text-[11px] text-slate-400">Run parallel workflow instances with different variable sets</div>
                                </div>
                                <button
                                    type="button"
                                    className="flex items-center gap-1 text-xs font-semibold text-[#106876] hover:text-[#0d5561]"
                                    onClick={handleAddBatchVariation}
                                >
                                    <Plus size={13} /> Add Variation
                                </button>
                            </div>

                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {batchList.map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                                        <span className="text-[11px] font-mono text-slate-400 font-bold w-6">#{idx + 1}</span>
                                        <input 
                                            type="text"
                                            placeholder="Prompt modifier suffix..."
                                            value={item.promptSuffix}
                                            onChange={(e) => handleUpdateBatch(idx, 'promptSuffix', e.target.value)}
                                            className="flex-1 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#106876]"
                                        />
                                        <input 
                                            type="text"
                                            placeholder="Style..."
                                            value={item.style}
                                            onChange={(e) => handleUpdateBatch(idx, 'style', e.target.value)}
                                            className="w-28 px-2 py-1 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#106876]"
                                        />
                                        {batchList.length > 1 && (
                                            <button 
                                                type="button" 
                                                className="text-slate-400 hover:text-rose-600 p-1"
                                                onClick={() => handleRemoveBatch(idx)}
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <button
                                type="button"
                                disabled={isBatchRunning}
                                onClick={handleRunBatch}
                                className="w-full py-2.5 text-xs font-semibold text-white bg-[#106876] hover:bg-[#0d5561] rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
                            >
                                {isBatchRunning ? (
                                    <><Loader2 size={14} className="animate-spin" /> Dispatching Batch...</>
                                ) : (
                                    <>
                                        <Layers size={14} />
                                        <span>Launch Batch Sweep ({batchList.length} Variations)</span>
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {activeTab === 'json' && (
                        <div className="space-y-4">
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                                <div className="text-xs font-bold text-slate-700">Export Workflow Blueprint</div>
                                <p className="text-xs text-slate-500">
                                    Download the full declarative JSON definition of this workflow, including all {nodes.length} nodes, connections, and variable bindings.
                                </p>
                                <div className="flex items-center gap-3 pt-2">
                                    <button
                                        type="button"
                                        onClick={exportFlow}
                                        className="flex items-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-white bg-[#106876] hover:bg-[#0d5561] rounded-lg transition-colors"
                                    >
                                        <Download size={13} />
                                        <span>Download Flow JSON</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard.writeText(window.location.href);
                                            toast.success('Workflow link copied to clipboard');
                                        }}
                                        className="flex items-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                                    >
                                        <Copy size={13} />
                                        <span>Copy Link</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
