import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { 
    Check, Trash2, MessageSquare, CheckCircle, CornerDownRight, 
    X, Send, GripHorizontal, ChevronDown, ChevronUp, Palette
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import './CommentsPanel.css';

const COLOR_MAP = {
    neutral: {
        accent: '#106876',
        avatarBg: 'bg-teal-50 text-[#106876] border-teal-200',
        dot: '#106876',
        topStripe: 'bg-[#106876]',
        label: 'Teal'
    },
    blue: {
        accent: '#2563eb',
        avatarBg: 'bg-blue-50 text-blue-600 border-blue-200',
        dot: '#2563eb',
        topStripe: 'bg-blue-500',
        label: 'Blue'
    },
    emerald: {
        accent: '#059669',
        avatarBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        dot: '#059669',
        topStripe: 'bg-emerald-500',
        label: 'Green'
    },
    amber: {
        accent: '#d97706',
        avatarBg: 'bg-amber-50 text-amber-600 border-amber-200',
        dot: '#d97706',
        topStripe: 'bg-amber-500',
        label: 'Amber'
    },
    purple: {
        accent: '#7c3aed',
        avatarBg: 'bg-purple-50 text-purple-600 border-purple-200',
        dot: '#7c3aed',
        topStripe: 'bg-purple-500',
        label: 'Purple'
    },
    rose: {
        accent: '#e11d48',
        avatarBg: 'bg-rose-50 text-rose-600 border-rose-200',
        dot: '#e11d48',
        topStripe: 'bg-rose-500',
        label: 'Rose'
    }
};

export default function CanvasCommentNode({ comment, viewport }: any) {
    const { updateComment, deleteComment, toggleResolveComment, addCommentReply } = useFlowStore();

    const [isDragging, setIsDragging] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [isReplying, setIsReplying] = useState(false);
    const textareaRef = useRef<any>(null);
    const nodeRef = useRef<any>(null);
    const dragStartRef = useRef({ startX: 0, startY: 0, noteX: 0, noteY: 0 });

    const rawColor = comment.color === 'yellow' ? 'amber' : (comment.color || 'neutral');
    const theme = (COLOR_MAP as Record<string, any>)[rawColor] || COLOR_MAP.neutral;
    const isResolved = comment.status === 'RESOLVED';
    const authorInitial = (comment.author || 'Y').charAt(0).toUpperCase();

    useLayoutEffect(() => {
        if (nodeRef.current) {
            nodeRef.current.style.left = `${comment.x}px`;
            nodeRef.current.style.top = `${comment.y}px`;
        }
    }, [comment.x, comment.y, isResolved, isCollapsed]);

    // Auto-focus textarea on freshly created empty comment
    useEffect(() => {
        if (!comment.text && textareaRef.current) {
            textareaRef.current.focus();
        }
    }, []);

    // ── Mouse Dragging ──
    const handleMouseDown = (e: any) => {
        if (e.target.closest('input, textarea, button, a')) return;
        e.stopPropagation();
        setIsDragging(true);

        dragStartRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            noteX: comment.x,
            noteY: comment.y
        };

        const handleMouseMove = (moveEvent: any) => {
            const zoom = viewport?.zoom || 1;
            const dx = (moveEvent.clientX - dragStartRef.current.startX) / zoom;
            const dy = (moveEvent.clientY - dragStartRef.current.startY) / zoom;
            updateComment(comment.id, {
                x: Math.round(dragStartRef.current.noteX + dx),
                y: Math.round(dragStartRef.current.noteY + dy)
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    // ── Touch Dragging ──
    const handleTouchStart = (e: any) => {
        if (e.target.closest('input, textarea, button, a')) return;
        if (e.touches.length !== 1) return;
        e.stopPropagation();
        setIsDragging(true);

        const touch = e.touches[0];
        dragStartRef.current = {
            startX: touch.clientX,
            startY: touch.clientY,
            noteX: comment.x,
            noteY: comment.y
        };

        const handleTouchMove = (moveEvent: any) => {
            if (moveEvent.touches.length !== 1) return;
            const t = moveEvent.touches[0];
            const zoom = viewport?.zoom || 1;
            const dx = (t.clientX - dragStartRef.current.startX) / zoom;
            const dy = (t.clientY - dragStartRef.current.startY) / zoom;
            updateComment(comment.id, {
                x: Math.round(dragStartRef.current.noteX + dx),
                y: Math.round(dragStartRef.current.noteY + dy)
            });
        };

        const handleTouchEnd = () => {
            setIsDragging(false);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
        };

        window.addEventListener('touchmove', handleTouchMove, { passive: true });
        window.addEventListener('touchend', handleTouchEnd);
    };

    const handleSendReply = () => {
        if (!replyText.trim()) return;
        addCommentReply(comment.id, { text: replyText });
        setReplyText('');
        setIsReplying(false);
    };

    // ── 1. Resolved State (Clean, discreet pill) ──
    if (isResolved) {
        return (
            <div
                ref={nodeRef}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                className={`flow-comment-node-base ${isDragging ? 'is-dragging' : ''} group cursor-grab active:cursor-grabbing select-none flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-md border border-emerald-300/80 rounded-full shadow-md text-emerald-800 text-xs transition-all hover:shadow-lg hover:border-emerald-400`}
            >
                <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <CheckCircle size={13} className="text-emerald-600" />
                </div>
                <span className="font-medium text-slate-700 truncate max-w-[140px]">
                    {comment.text || 'Resolved note'}
                </span>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleResolveComment(comment.id); }}
                    className="ml-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 transition-colors"
                >
                    Reopen
                </button>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); deleteComment(comment.id); }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-rose-600 rounded transition"
                    title="Delete"
                >
                    <Trash2 size={12} />
                </button>
            </div>
        );
    }

    // ── 2. Collapsed Pin Mode (Figma-style sleek pin) ──
    if (isCollapsed) {
        return (
            <div
                ref={nodeRef}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onClick={() => setIsCollapsed(false)}
                className={`flow-comment-node-base ${isDragging ? 'is-dragging' : ''} group cursor-pointer select-none flex items-center gap-1.5 px-2.5 py-1.5 bg-white/95 backdrop-blur-md border border-slate-200 rounded-full shadow-md hover:shadow-lg hover:scale-105 transition-all text-xs`}
                title="Click to expand note"
            >
                <div 
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs flow-comment-author-badge flow-comment-color-${rawColor}`}
                >
                    {authorInitial}
                </div>
                <span className="font-medium text-slate-700 max-w-[120px] truncate">
                    {comment.text || 'Comment'}
                </span>
                {comment.replies && comment.replies.length > 0 && (
                    <span className="px-1.5 py-0.2 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-full">
                        {comment.replies.length}
                    </span>
                )}
            </div>
        );
    }

    // ── 3. Normal Clean Card ──
    return (
        <div
            ref={nodeRef}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className={`flow-comment-node-base flow-comment-card-box ${isDragging ? 'is-dragging' : ''} group rounded-xl bg-white/98 backdrop-blur-md border border-slate-200/90 shadow-[0_8px_24px_rgba(0,0,0,0.08),0_1px_3px_rgba(0,0,0,0.04)] transition-shadow duration-200 ${
                isDragging ? 'shadow-2xl scale-[1.01] border-slate-300' : 'hover:border-slate-300'
            }`}
        >
            {/* Top Color Stripe */}
            <div className={`h-1 w-full rounded-t-xl ${theme.topStripe}`} />

            {/* Header: Author, Date, Quick Controls */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 cursor-grab active:cursor-grabbing select-none">
                <div className="flex items-center gap-2">
                    {/* Author Initial Avatar */}
                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-[11px] font-bold shrink-0 ${theme.avatarBg}`}>
                        {authorInitial}
                    </div>
                    <div className="leading-tight">
                        <span className="text-xs font-semibold text-slate-800 block truncate max-w-[90px]">
                            {comment.author || 'You'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal">
                            {comment.createdAt 
                                ? new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                                : 'Just now'}
                        </span>
                    </div>
                </div>

                {/* Actions Toolbar */}
                <div className="flex items-center gap-0.5">
                    {/* Color Picker Toggle */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowColorPicker(!showColorPicker);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition"
                            title="Tag color"
                        >
                            <Palette size={13} />
                        </button>

                        {showColorPicker && (
                            <div 
                                className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg p-1.5 shadow-lg flex items-center gap-1.5 z-30"
                                onClick={(e) => e.stopPropagation()}
                            >
                                {Object.keys(COLOR_MAP).map((colKey) => (
                                    <button
                                        key={colKey}
                                        type="button"
                                        onClick={() => {
                                            updateComment(comment.id, { color: colKey });
                                            setShowColorPicker(false);
                                        }}
                                        className={`w-3.5 h-3.5 rounded-full transition-transform flow-comment-color-${colKey} ${
                                            (comment.color || 'neutral') === colKey 
                                                ? 'scale-125 ring-2 ring-slate-800' 
                                                : 'hover:scale-115 opacity-80 hover:opacity-100'
                                        }`}
                                        title={(COLOR_MAP as Record<string, any>)[colKey]?.label}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Minimize to Pin */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsCollapsed(true);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition"
                        title="Collapse to pin"
                    >
                        <ChevronUp size={13} />
                    </button>

                    {/* Resolve Button */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleResolveComment(comment.id);
                        }}
                        className="p-1 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition"
                        title="Mark as resolved"
                    >
                        <Check size={13} />
                    </button>

                    {/* Delete Button */}
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            deleteComment(comment.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                        title="Delete comment"
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>

            {/* Note Body */}
            <div className="p-3">
                <textarea
                    ref={textareaRef}
                    rows={2}
                    value={comment.text}
                    onChange={(e) => updateComment(comment.id, { text: e.target.value })}
                    placeholder="Write a comment or note..."
                    className="w-full text-xs bg-transparent border-none focus:outline-none resize-none placeholder:text-slate-400 leading-relaxed text-slate-700 font-normal selection:bg-[#106876]/20"
                />

                {/* Replies Thread */}
                {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                        {comment.replies.map((rep: any) => (
                            <div key={rep.id} className="text-[11px] bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                                <div className="flex items-center justify-between gap-1 mb-0.5">
                                    <span className="font-semibold text-slate-800">{rep.author || 'You'}</span>
                                    <span className="text-[9px] text-slate-400">
                                        {rep.createdAt ? new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </span>
                                </div>
                                <p className="text-slate-600 leading-normal">{rep.text}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Reply Footer */}
                {isReplying ? (
                    <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-slate-100">
                        <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write a reply..."
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSendReply();
                                if (e.key === 'Escape') setIsReplying(false);
                            }}
                            className="flex-1 text-xs px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#106876] text-slate-800 placeholder:text-slate-400"
                            autoFocus
                        />
                        <button
                            type="button"
                            onClick={handleSendReply}
                            className="p-1.5 bg-[#106876] text-white rounded-md hover:bg-[#0d535f] transition shadow-xs"
                            title="Send reply"
                        >
                            <Send size={11} />
                        </button>
                        <button
                            type="button"
                            onClick={() => { setIsReplying(false); setReplyText(''); }}
                            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md transition"
                            title="Cancel"
                        >
                            <X size={11} />
                        </button>
                    </div>
                ) : (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span className="text-[10px]">
                            {comment.replies?.length ? `${comment.replies.length} repl${comment.replies.length === 1 ? 'y' : 'ies'}` : ''}
                        </span>
                        <button
                            type="button"
                            onClick={() => setIsReplying(true)}
                            className="font-medium text-slate-500 hover:text-[#106876] flex items-center gap-1 transition"
                        >
                            <CornerDownRight size={11} />
                            <span>Reply</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
