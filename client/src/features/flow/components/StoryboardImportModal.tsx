import React, { useState, useEffect } from 'react';
import { 
    Film, X, ArrowRight, Loader2, Sparkles, Image, Check, Clock
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';

export default function StoryboardImportModal() {
    const { flowId, setFlow } = useFlowStore();
    const { isStoryboardImportOpen, toggleStoryboardImport } = useFlowUIStore();

    const [storyboards, setStoryboards] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedId, setSelectedId] = useState<any>(null);
    const [importing, setImporting] = useState(false);

    useEffect(() => {
        if (!isStoryboardImportOpen) return;
        const fetchStoryboards = async () => {
            setLoading(true);
            try {
                const res = await flowService.getStoryboards();
                if (res.data?.success) {
                    setStoryboards(res.data.storyboards || []);
                }
            } catch (err) {
                console.error('Failed to fetch storyboards:', err);
                toast.error('Failed to load storyboards');
            } finally {
                setLoading(false);
            }
        };
        fetchStoryboards();
        setSelectedId(null);
    }, [isStoryboardImportOpen]);

    if (!isStoryboardImportOpen) return null;

    const handleImport = async () => {
        if (!selectedId) {
            toast.info('Please select a storyboard project first');
            return;
        }

        if (!flowId) {
            toast.error('Please save workflow draft first');
            return;
        }

        setImporting(true);
        try {
            const res = await flowService.importStoryboard(flowId, selectedId);
            if (res.data?.success && res.data.flow) {
                setFlow(res.data.flow);
                toast.success(`Imported ${res.data.importedCount || 'all'} shots from "${res.data.storyboardTitle}" into workflow!`);
                toggleStoryboardImport();
            }
        } catch (err: any) {
            console.error('Import storyboard error:', err);
            toast.error(err.response?.data?.error || 'Failed to import storyboard into flow');
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[#106876]/10 text-[#106876]">
                            <Film size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Import Storyboard into Flow</h3>
                            <p className="text-xs text-slate-500">Convert visual scenes and shot prompts into automated node pipelines</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={toggleStoryboardImport}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* List Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-3">
                    {loading ? (
                        <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center">
                            <Loader2 size={24} className="animate-spin text-[#106876] mb-2" />
                            <span>Loading your storyboard projects...</span>
                        </div>
                    ) : storyboards.length === 0 ? (
                        <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
                            <Film size={32} className="text-slate-300 mb-2" />
                            <p className="font-semibold text-slate-700">No Storyboard Projects Found</p>
                            <p className="mt-1 text-slate-400 max-w-xs">
                                Create a storyboard project in Storyboard Studio first, or use AI breakdown to plan scenes.
                            </p>
                        </div>
                    ) : (
                        storyboards.map((sb) => {
                            const isSelected = selectedId === sb.id;
                            return (
                                <div
                                    key={sb.id}
                                    onClick={() => setSelectedId(sb.id)}
                                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3.5 ${
                                        isSelected 
                                            ? 'bg-[#106876]/5 border-[#106876] shadow-xs ring-1 ring-[#106876]/20' 
                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-2xs'
                                    }`}
                                >
                                    <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-slate-400">
                                        <Film size={22} className={isSelected ? 'text-[#106876]' : ''} />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-0.5">
                                            <h4 className="text-xs font-bold text-slate-800 truncate">{sb.title || 'Untitled Storyboard'}</h4>
                                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium capitalize">
                                                {sb.style || 'cinematic'}
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-500 line-clamp-1">
                                            {sb.prompt || 'Visual narrative scenes and shots sequence'}
                                        </p>
                                        <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                                            <Clock size={11} />
                                            <span>{new Date(sb.created_at || Date.now()).toLocaleDateString()}</span>
                                            <span>• Aspect: {sb.aspect_ratio || '16:9'}</span>
                                        </div>
                                    </div>

                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                                        isSelected 
                                            ? 'bg-[#106876] border-[#106876] text-white' 
                                            : 'border-slate-300'
                                    }`}>
                                        {isSelected && <Check size={12} />}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                        {selectedId ? 'Storyboard ready to convert' : 'Select a storyboard to proceed'}
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleStoryboardImport}
                            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={!selectedId || importing}
                            onClick={handleImport}
                            className="px-5 py-2 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50"
                        >
                            {importing ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Sparkles size={14} />
                            )}
                            <span>Import Shots into Flow</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
