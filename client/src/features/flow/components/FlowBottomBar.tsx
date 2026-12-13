import React, { useState } from 'react';
import { 
    MousePointer, Hand, MessageSquare, Plus, Paperclip, ArrowUp, 
    Loader2, Sparkles, Check, X, Layers 
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';
import './FlowBottomBar.css';

export default function FlowBottomBar({ onOpenQuickAdd, activeTool = 'select', onSelectTool }: any) {
    const { nodes, edges, setFlow, recordHistory } = useFlowStore();
    const [copilotPrompt, setCopilotPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [proposedFlow, setProposedFlow] = useState<any>(null);

    const handleCopilotSubmit = async (e: any) => {
        e?.preventDefault();
        if (!copilotPrompt.trim() || isGenerating) return;

        setIsGenerating(true);
        try {
            const res = await flowService.copilotGenerate({
                prompt: copilotPrompt.trim(),
                currentNodes: nodes,
                currentEdges: edges
            });

            if (res.data?.success) {
                setProposedFlow(res.data);
                toast.info(`Copilot drafted: ${res.data.name || 'AI Pipeline'}. Review proposed changes below.`);
            }
        } catch (err: any) {
            console.error('Copilot generate error:', err);
            toast.error(err.response?.data?.error || 'Failed to generate workflow with AI');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleApplyReplace = () => {
        if (!proposedFlow) return;
        recordHistory();
        setFlow({
            name: proposedFlow.name || 'AI Generated Flow',
            nodes: proposedFlow.nodes || [],
            edges: proposedFlow.edges || []
        });
        toast.success('Applied AI workflow to canvas!');
        setProposedFlow(null);
        setCopilotPrompt('');
    };

    const handleApplyAppend = () => {
        if (!proposedFlow) return;
        recordHistory();
        // Offset proposed nodes to the right of current canvas
        let maxX = 0;
        nodes.forEach(n => {
            if (n.position?.x > maxX) maxX = n.position.x;
        });
        const offsetX = maxX + 400;

        const appendedNodes = (proposedFlow.nodes || []).map( (n: any) => ({
            ...n,
            position: {
                x: (n.position?.x || 100) + offsetX,
                y: n.position?.y || 100
            }
        }));

        setFlow({
            nodes: [...nodes, ...appendedNodes],
            edges: [...edges, ...(proposedFlow.edges || [])]
        });
        toast.success(`Appended ${appendedNodes.length} nodes to canvas!`);
        setProposedFlow(null);
        setCopilotPrompt('');
    };

    const handleDiscard = () => {
        setProposedFlow(null);
        toast.info('Discarded proposed AI changes.');
    };

    return (
        <div className="flow-bottom-bar-wrapper">
            {/* Copilot Diff / Proposal Preview Banner */}
            {proposedFlow && (
                <div className="absolute -top-14 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md border border-[#106876]/30 shadow-xl px-4 py-2 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 z-50">
                    <div className="flex items-center gap-2">
                        <Sparkles size={14} className="text-[#106876]" />
                        <span className="text-xs font-bold text-slate-800">{proposedFlow.name}:</span>
                        <span className="text-xs text-slate-500 max-w-xs truncate">{proposedFlow.changesSummary}</span>
                    </div>

                    <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                        <button
                            type="button"
                            onClick={handleApplyReplace}
                            className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#106876] hover:bg-[#0d5561] rounded-lg transition-colors"
                        >
                            <Check size={12} /> Replace Canvas
                        </button>
                        {nodes.length > 0 && (
                            <button
                                type="button"
                                onClick={handleApplyAppend}
                                className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                                <Plus size={12} /> Append
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleDiscard}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                            title="Discard"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </div>
            )}

            {/* Left Tool Dock */}
            <div className="flow-bottom-tool-dock">
                <button
                    type="button"
                    className={`flow-dock-btn ${activeTool === 'select' ? 'active' : ''}`}
                    onClick={() => onSelectTool?.('select')}
                    title="Select & Drag Tool (V)"
                >
                    <MousePointer size={15} />
                </button>
                <button
                    type="button"
                    className={`flow-dock-btn ${activeTool === 'hand' ? 'active' : ''}`}
                    onClick={() => onSelectTool?.('hand')}
                    title="Pan Hand Tool (H)"
                >
                    <Hand size={15} />
                </button>
                <button
                    type="button"
                    className={`flow-dock-btn ${activeTool === 'comment' ? 'active' : ''}`}
                    onClick={() => onSelectTool?.('comment')}
                    title="Add Comment / Note (C)"
                >
                    <MessageSquare size={15} />
                </button>
                <button
                    type="button"
                    className="flow-dock-btn add-btn"
                    onClick={(e) => onOpenQuickAdd?.({ x: e.clientX - 140, y: e.clientY - 420 })}
                    title="Add Node / Quick Menu (Space)"
                >
                    <Plus size={16} />
                </button>
            </div>

            {/* Center AI Copilot Prompt Bar */}
            <form className="flow-bottom-copilot-bar" onSubmit={handleCopilotSubmit}>
                <div className="flow-copilot-icon">
                    <Sparkles size={14} className="text-[#106876]" />
                </div>
                <input
                    type="text"
                    className="flow-copilot-input"
                    value={copilotPrompt}
                    onChange={(e) => setCopilotPrompt(e.target.value)}
                    placeholder="Add a new intro scene before this or prompt AI to build..."
                    disabled={isGenerating}
                />
                <button
                    type="button"
                    className="flow-copilot-btn-icon"
                    title="Attach Media / Reference"
                    onClick={() => toast.info('Reference asset upload attached to Copilot context.')}
                >
                    <Paperclip size={15} />
                </button>
                <button
                    type="submit"
                    className={`flow-copilot-submit-btn ${copilotPrompt.trim() ? 'active' : ''}`}
                    disabled={!copilotPrompt.trim() || isGenerating}
                    title="Generate Workflow via AI"
                >
                    {isGenerating ? (
                        <Loader2 size={14} className="animate-spin text-white" />
                    ) : (
                        <ArrowUp size={14} />
                    )}
                </button>
            </form>
        </div>
    );
}
