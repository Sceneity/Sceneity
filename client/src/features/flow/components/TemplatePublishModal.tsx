import React, { useState } from 'react';
import { 
    LayoutTemplate, X, Sparkles, Check, Loader2, ArrowRight, ShieldCheck, Tag
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import flowService from '../services/flowService';
import { toast } from 'react-toastify';

const CATEGORIES = [
    { id: 'general', label: 'General / Multi-Modal' },
    { id: 'character', label: 'Character & Consistency' },
    { id: 'animation', label: 'Motion & Animation' },
    { id: 'cinematic', label: 'Cinematic & Video Generation' },
    { id: 'marketing', label: 'Social & Marketing' },
    { id: 'audio', label: 'Voice & Sound Design' }
];

export default function TemplatePublishModal() {
    const { flowId, flowName, flowDescription, category: initialCategory, nodes, edges, getEstimatedCost } = useFlowStore();
    const { isPublishTemplateOpen, togglePublishTemplate } = useFlowUIStore();

    const [title, setTitle] = useState(flowName || '');
    const [description, setDescription] = useState(flowDescription || '');
    const [category, setCategory] = useState(initialCategory || 'general');
    const [difficulty, setDifficulty] = useState('intermediate');
    const [isPublishing, setIsPublishing] = useState(false);

    if (!isPublishTemplateOpen) return null;

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        if (!title.trim()) {
            toast.error('Please enter a template title');
            return;
        }

        if (!flowId) {
            toast.error('Please save your workflow first before publishing');
            return;
        }

        setIsPublishing(true);
        try {
            const res = await flowService.publishTemplate(flowId, {
                title: title.trim(),
                description: description.trim(),
                category,
                difficulty
            });

            if (res.data?.success) {
                toast.success('Workflow published successfully as a starter template!');
                togglePublishTemplate();
            }
        } catch (err: any) {
            console.error('Failed to publish template:', err);
            toast.error(err.response?.data?.error || 'Failed to publish workflow as template');
        } finally {
            setIsPublishing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[#106876]/10 text-[#106876]">
                            <LayoutTemplate size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Publish as Flow Template</h3>
                            <p className="text-xs text-slate-500">Share your workflow blueprint with the community or team</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={togglePublishTemplate}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Title */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Template Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Ultra-Realistic Cinematic Scene Builder"
                            required
                            className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876] transition"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Description & Guide
                        </label>
                        <textarea
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Briefly describe what this workflow generates, which models it utilizes, and how to configure it..."
                            className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876] transition resize-none"
                        />
                    </div>

                    {/* Category & Difficulty Row */}
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876] bg-white transition"
                            >
                                {CATEGORIES.map(c => (
                                    <option key={c.id} value={c.id}>{c.label}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Difficulty</label>
                            <select
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876] bg-white transition"
                            >
                                <option value="beginner">Beginner Friendly</option>
                                <option value="intermediate">Intermediate</option>
                                <option value="advanced">Advanced / Pro</option>
                            </select>
                        </div>
                    </div>

                    {/* Blueprint Stats Summary */}
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs text-slate-600">
                        <div className="flex items-center gap-4">
                            <div>
                                <span className="text-slate-400 block text-[10px]">Nodes</span>
                                <span className="font-bold text-slate-800">{nodes.length}</span>
                            </div>
                            <div>
                                <span className="text-slate-400 block text-[10px]">Connections</span>
                                <span className="font-bold text-slate-800">{edges.length}</span>
                            </div>
                            <div>
                                <span className="text-slate-400 block text-[10px]">Estimated Cost</span>
                                <span className="font-bold text-[#106876]">{getEstimatedCost()} credits</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 text-emerald-600 font-medium text-[11px]">
                            <ShieldCheck size={14} />
                            <span>Public Safe</span>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={togglePublishTemplate}
                            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isPublishing}
                            className="px-5 py-2 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2 transition disabled:opacity-50"
                        >
                            {isPublishing ? (
                                <Loader2 size={14} className="animate-spin" />
                            ) : (
                                <Sparkles size={14} />
                            )}
                            <span>Publish Blueprint</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
