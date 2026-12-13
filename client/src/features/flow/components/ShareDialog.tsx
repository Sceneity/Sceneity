import React, { useState } from 'react';
import { 
    Share2, X, Copy, Check, Users, Globe, Lock, Mail, Shield, UserCheck
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import { toast } from 'react-toastify';

export default function ShareDialog({ isOpen, onClose }: any) {
    const { flowId, flowName } = useFlowStore();
    const [accessMode, setAccessMode] = useState('private'); // 'private' | 'team' | 'public'
    const [emailInput, setEmailInput] = useState('');
    const [roleInput, setRoleInput] = useState('editor'); // 'viewer' | 'editor'
    const [collaborators, setCollaborators] = useState<any[]>([]);
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const shareUrl = `${window.location.origin}/flow/${flowId || ''}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success('Shareable link copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleInvite = (e: any) => {
        e.preventDefault();
        if (!emailInput.trim()) return;
        if (collaborators.some(c => c.email.toLowerCase() === emailInput.trim().toLowerCase())) {
            toast.info('User already invited');
            return;
        }

        setCollaborators([
            ...collaborators,
            { email: emailInput.trim(), role: roleInput }
        ]);
        setEmailInput('');
        toast.success(`Invited ${emailInput.trim()} as ${roleInput}`);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[#106876]/10 text-[#106876]">
                            <Share2 size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Share Workflow</h3>
                            <p className="text-xs text-slate-500">Invite collaborators or share a direct link to this canvas</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-4">
                    {/* Share Link */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Direct Workflow Link
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                readOnly
                                value={shareUrl}
                                className="flex-1 text-xs font-mono px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 select-all"
                            />
                            <button
                                type="button"
                                onClick={handleCopy}
                                className="px-3 py-2 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                <span>{copied ? 'Copied' : 'Copy'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Access Scope Options */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            General Access
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            <button
                                type="button"
                                onClick={() => setAccessMode('private')}
                                className={`p-2.5 rounded-xl border text-left transition ${
                                    accessMode === 'private' ? 'bg-[#106876]/5 border-[#106876] text-[#106876]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <Lock size={15} className="mb-1" />
                                <div className="text-xs font-bold">Private</div>
                                <div className="text-[10px] text-slate-400">Only you</div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setAccessMode('team')}
                                className={`p-2.5 rounded-xl border text-left transition ${
                                    accessMode === 'team' ? 'bg-[#106876]/5 border-[#106876] text-[#106876]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <Users size={15} className="mb-1" />
                                <div className="text-xs font-bold">Team</div>
                                <div className="text-[10px] text-slate-400">Workspace</div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setAccessMode('public')}
                                className={`p-2.5 rounded-xl border text-left transition ${
                                    accessMode === 'public' ? 'bg-[#106876]/5 border-[#106876] text-[#106876]' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <Globe size={15} className="mb-1" />
                                <div className="text-xs font-bold">Public</div>
                                <div className="text-[10px] text-slate-400">Anyone with link</div>
                            </button>
                        </div>
                    </div>

                    {/* Invite Collaborator Form */}
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Invite Collaborator by Email
                        </label>
                        <form onSubmit={handleInvite} className="flex items-center gap-2">
                            <div className="relative flex-1">
                                <Mail size={14} className="absolute left-3 top-2.5 text-slate-400" />
                                <input
                                    type="email"
                                    value={emailInput}
                                    onChange={(e) => setEmailInput(e.target.value)}
                                    placeholder="colleague@creative.agency"
                                    className="w-full text-xs pl-8 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876]"
                                />
                            </div>
                            <select
                                value={roleInput}
                                onChange={(e) => setRoleInput(e.target.value)}
                                className="text-xs py-2 px-2.5 border border-slate-200 rounded-lg focus:outline-none focus:border-[#106876] bg-white text-slate-700"
                            >
                                <option value="editor">Can edit</option>
                                <option value="viewer">Can view</option>
                            </select>
                            <button
                                type="submit"
                                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition"
                            >
                                Invite
                            </button>
                        </form>
                    </div>

                    {/* Collaborator List */}
                    {collaborators.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                            <span className="text-[11px] font-semibold text-slate-500 block">Invited Collaborators</span>
                            {collaborators.map((c, i) => (
                                <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded-lg">
                                    <div className="flex items-center gap-2">
                                        <UserCheck size={14} className="text-emerald-600" />
                                        <span className="text-slate-800 font-medium">{c.email}</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500 capitalize bg-white px-2 py-0.5 rounded border border-slate-200">
                                        {c.role}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
