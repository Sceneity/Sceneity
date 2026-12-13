import React, { useState } from 'react';
import { 
    MessageSquare, Check, Trash2, X, Plus, Filter, CornerDownRight, 
    CheckCircle, MapPin, Send, Sparkles, CheckCheck
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import './CommentsPanel.css';

const COLOR_STYLES = {
    neutral: { dot: '#106876', avatarBg: 'bg-teal-50 text-[#106876] border-teal-200' },
    blue: { dot: '#2563eb', avatarBg: 'bg-blue-50 text-blue-600 border-blue-200' },
    emerald: { dot: '#059669', avatarBg: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
    amber: { dot: '#d97706', avatarBg: 'bg-amber-50 text-amber-600 border-amber-200' },
    purple: { dot: '#7c3aed', avatarBg: 'bg-purple-50 text-purple-600 border-purple-200' },
    rose: { dot: '#e11d48', avatarBg: 'bg-rose-50 text-rose-600 border-rose-200' },
    yellow: { dot: '#d97706', avatarBg: 'bg-amber-50 text-amber-600 border-amber-200' }
};

export default function CommentsPanel() {
    const { 
        comments, 
        updateComment, 
        deleteComment, 
        toggleResolveComment, 
        addCommentReply, 
        removeDuplicateComments,
        clearResolvedComments,
        viewport 
    } = useFlowStore();
    const { isCommentsOpen, toggleComments, setActiveTool } = useFlowUIStore();

    const [filter, setFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'RESOLVED'
    const [replyingToId, setReplyingToId] = useState<any>(null);
    const [replyText, setReplyText] = useState('');

    if (!isCommentsOpen) return null;

    const filteredComments = comments.filter(c => {
        if (filter === 'ACTIVE') return c.status !== 'RESOLVED';
        if (filter === 'RESOLVED') return c.status === 'RESOLVED';
        return true;
    });

    const activeCount = comments.filter(c => c.status !== 'RESOLVED').length;
    const resolvedCount = comments.filter(c => c.status === 'RESOLVED').length;

    const handleFocusComment = (comment: any) => {
        // Center view on the comment
        const zoom = viewport.zoom || 1;
        const targetX = window.innerWidth / 2 - comment.x * zoom;
        const targetY = window.innerHeight / 2 - comment.y * zoom;
        useFlowStore.setState({
            viewport: {
                ...viewport,
                x: Math.round(targetX),
                y: Math.round(targetY)
            }
        });
    };

    const handleSendReply = (commentId: any) => {
        if (!replyText.trim()) return;
        addCommentReply(commentId, { text: replyText });
        setReplyText('');
        setReplyingToId(null);
    };

    return (
        <aside className="flow-drawer right flow-comments-drawer">
            {/* Drawer Header */}
            <div className="flow-drawer-header">
                <div className="flow-comments-header-left">
                    <div className="p-1.5 rounded-md bg-[#106876]/10 text-[#106876]">
                        <MessageSquare size={17} />
                    </div>
                    <div>
                        <span className="flow-drawer-title">Canvas Comments</span>
                        <div className="text-[11px] text-slate-500">
                            {comments.length} total • {activeCount} active
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        className="px-2.5 py-1 bg-[#106876] text-white text-xs font-semibold rounded-md flex items-center gap-1 shadow-xs hover:bg-[#0d535f] transition"
                        onClick={() => {
                            setActiveTool('comment');
                            toggleComments();
                        }}
                        title="Click canvas to drop a comment pin"
                    >
                        <Plus size={13} />
                        <span>Add Pin</span>
                    </button>
                    <button 
                        type="button" 
                        className="flow-node-btn-ghost p-1 hover:bg-slate-100 rounded-md" 
                        onClick={toggleComments}
                        title="Close drawer"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>

            {/* Filter Tabs & Quick Utilities */}
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs">
                <div className="flex items-center gap-1 font-medium text-slate-600">
                    <button
                        type="button"
                        onClick={() => setFilter('ALL')}
                        className={`px-2 py-0.5 rounded-md transition ${filter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'hover:bg-slate-200/60'}`}
                    >
                        All ({comments.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilter('ACTIVE')}
                        className={`px-2 py-0.5 rounded-md transition ${filter === 'ACTIVE' ? 'bg-white text-[#106876] shadow-xs font-semibold' : 'hover:bg-slate-200/60'}`}
                    >
                        Active ({activeCount})
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilter('RESOLVED')}
                        className={`px-2 py-0.5 rounded-md transition ${filter === 'RESOLVED' ? 'bg-white text-emerald-700 shadow-xs font-semibold' : 'hover:bg-slate-200/60'}`}
                    >
                        Resolved ({resolvedCount})
                    </button>
                </div>

                {/* Deduplicate & Clean Actions */}
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={removeDuplicateComments}
                        className="p-1 text-slate-500 hover:text-[#106876] hover:bg-white rounded transition"
                        title="Deduplicate comments & remove redundant pins"
                    >
                        <Sparkles size={13} />
                    </button>
                    {resolvedCount > 0 && (
                        <button
                            type="button"
                            onClick={clearResolvedComments}
                            className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-white rounded transition"
                            title="Clear all resolved comments"
                        >
                            <CheckCheck size={13} />
                        </button>
                    )}
                </div>
            </div>

            {/* Comments List */}
            <div className="flow-drawer-list p-3 space-y-2.5 overflow-y-auto">
                {filteredComments.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-slate-400">
                            <MessageSquare size={20} />
                        </div>
                        <p className="font-semibold text-slate-700">No comments found</p>
                        <p className="mt-1 text-[11px] text-slate-400 max-w-[220px] leading-relaxed">
                            {filter === 'ALL' 
                                ? "Drop sticky notes or feedback pins anywhere across your workflow graph."
                                : `No ${filter.toLowerCase()} comments right now.`}
                        </p>
                        {filter === 'ALL' && (
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveTool('comment');
                                    toggleComments();
                                }}
                                className="mt-3 px-3 py-1.5 bg-[#106876] text-white text-xs font-semibold rounded-lg shadow-xs hover:bg-[#0d535f] transition"
                            >
                                Drop First Pin
                            </button>
                        )}
                    </div>
                ) : (
                    filteredComments.map((c) => {
                        const style = (COLOR_STYLES as Record<string, any>)[c.color] || COLOR_STYLES.neutral;
                        const isResolved = c.status === 'RESOLVED';
                        const authorInitial = (c.author || 'Y').charAt(0).toUpperCase();

                        return (
                            <div 
                                key={c.id} 
                                className={`p-3 rounded-xl border transition-all ${
                                    isResolved 
                                        ? 'bg-slate-50/70 border-slate-200 opacity-80' 
                                        : 'bg-white border-slate-200/90 shadow-2xs hover:border-slate-300 hover:shadow-xs'
                                }`}
                            >
                                {/* Header: Author, Timestamp, Actions */}
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <div className="flex items-center gap-1.5">
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-bold shrink-0 ${style.avatarBg}`}>
                                            {authorInitial}
                                        </div>
                                        <span className="text-xs font-semibold text-slate-800">
                                            {c.author || 'You'}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                            {c.createdAt ? new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-0.5">
                                        <button
                                            type="button"
                                            onClick={() => handleFocusComment(c)}
                                            className="p-1 text-slate-400 hover:text-[#106876] hover:bg-slate-100 rounded transition"
                                            title="Focus pin on canvas"
                                        >
                                            <MapPin size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => toggleResolveComment(c.id)}
                                            className={`p-1 rounded transition ${
                                                isResolved 
                                                    ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' 
                                                    : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                                            }`}
                                            title={isResolved ? "Reopen comment" : "Mark resolved"}
                                        >
                                            <CheckCircle size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => deleteComment(c.id)}
                                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                                            title="Delete comment"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>

                                {/* Body Text */}
                                <p className={`text-xs ${isResolved ? 'text-slate-400 line-through' : 'text-slate-700'} whitespace-pre-wrap leading-relaxed`}>
                                    {c.text || <span className="italic text-slate-400">Empty comment...</span>}
                                </p>

                                {/* Replies Thread */}
                                {c.replies && c.replies.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 pl-2 border-l-2 border-slate-200">
                                        {c.replies.map(r => (
                                            <div key={r.id} className="text-[11px] leading-normal">
                                                <span className="font-semibold text-slate-800 mr-1.5">{r.author}:</span>
                                                <span className="text-slate-600">{r.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Reply Input / Toggle */}
                                {replyingToId === c.id ? (
                                    <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-slate-100">
                                        <input 
                                            type="text"
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                            placeholder="Write a reply..."
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleSendReply(c.id);
                                                if (e.key === 'Escape') { setReplyingToId(null); setReplyText(''); }
                                            }}
                                            className="flex-1 text-xs px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#106876] text-slate-800"
                                            autoFocus
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleSendReply(c.id)}
                                            className="p-1.5 bg-[#106876] text-white rounded-md hover:bg-[#0d535f] transition shadow-xs"
                                            title="Send reply"
                                        >
                                            <Send size={11} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setReplyingToId(null); setReplyText(''); }}
                                            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md"
                                            title="Cancel"
                                        >
                                            <X size={11} />
                                        </button>
                                    </div>
                                ) : (
                                    !isResolved && (
                                        <button
                                            type="button"
                                            onClick={() => setReplyingToId(c.id)}
                                            className="mt-2 text-[11px] font-medium text-slate-500 hover:text-[#106876] flex items-center gap-1 transition"
                                        >
                                            <CornerDownRight size={10} />
                                            <span>Reply</span>
                                        </button>
                                    )
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </aside>
    );
}
