import React, { useState, useEffect, useMemo } from 'react';
import {
    X,
    MessageSquare,
    CheckCircle2,
    Lock,
    Unlock,
    Share2,
    Activity,
    User,
    Send,
    MapPin,
    Clock,
    Copy,
    Check,
    AlertCircle,
    Eye,
    Shield,
    Trash2,
    Loader2
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './CollaborationReviewDialog.css';

export default function CollaborationReviewDialog({
    storyboardId,
    storyboard,
    scenes = [],
    isOpen,
    onClose,
    onUpdateShot
}: any) {
    const [activeTab, setActiveTab] = useState('comments'); // 'comments' | 'approvals' | 'share' | 'activity'
    const [comments, setComments] = useState<any[]>([]);
    const [activityFeed, setActivityFeed] = useState<any[]>([]);
    const [selectedShotId, setSelectedShotId] = useState<any>(null);
    const [newCommentText, setNewCommentText] = useState('');
    const [pinnedCoord, setPinnedCoord] = useState<any>(null); // { xPct, yPct }
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoadingData, setIsLoadingData] = useState(false);

    // Share link generator state
    const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL — SCENEITY PREVIEW');
    const [expiryHours, setExpiryHours] = useState(72);
    const [allowClientComments, setAllowClientComments] = useState(true);
    const [generatedLink, setGeneratedLink] = useState<any>(null);
    const [copiedLink, setCopiedLink] = useState(false);
    const [isCreatingLink, setIsCreatingLink] = useState(false);

    // Flatten all shots with scene information
    const allShots = useMemo(() => {
        if (!scenes) return [];
        return scenes.flatMap((scene: any) =>
            (scene.shots || []).map((shot: any) => ({
                ...shot,
                sceneNumber: scene.scene_number || scene.sceneNumber || 1
            }))
        );
    }, [scenes]);

    // Set initial selected shot
    useEffect(() => {
        if (isOpen && allShots.length > 0 && !selectedShotId) {
            setSelectedShotId(allShots[0].id);
        }
    }, [isOpen, allShots, selectedShotId]);

    // Load comments & activity feed
    const loadCollaborationData = async () => {
        if (!storyboardId) return;
        setIsLoadingData(true);
        try {
            const [commentsRes, activityRes] = await Promise.allSettled([
                storyboardApi.listComments(storyboardId),
                storyboardApi.getActivityFeed(storyboardId)
            ]);

            if (commentsRes.status === 'fulfilled' && commentsRes.value.data?.success) {
                setComments(commentsRes.value.data.data || []);
            }
            if (activityRes.status === 'fulfilled' && activityRes.value.data?.success) {
                setActivityFeed(activityRes.value.data.data || []);
            }
        } catch (err) {
            console.error('Error fetching collaboration data:', err);
        } finally {
            setIsLoadingData(false);
        }
    };

    useEffect(() => {
        if (isOpen && storyboardId) {
            loadCollaborationData();
        }
    }, [isOpen, storyboardId]);

    const activeShot = allShots.find((s: any) => s.id === selectedShotId) || allShots[0] || null;

    // Filter comments for active shot or all
    const shotComments = useMemo(() => {
        if (!selectedShotId) return comments;
        return comments.filter((c) => c.shot_id === selectedShotId);
    }, [comments, selectedShotId]);

    // Frame click handler to pin coordinate
    const handleFrameClick = (e: any) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const xPct = parseFloat(((x / rect.width) * 100).toFixed(1));
        const yPct = parseFloat(((y / rect.height) * 100).toFixed(1));
        setPinnedCoord({ xPct, yPct });
    };

    // Add comment
    const handleAddComment = async (e: any) => {
        e.preventDefault();
        if (!newCommentText.trim()) return;

        setIsSubmitting(true);
        try {
            const res = await storyboardApi.addComment(storyboardId, {
                shotId: selectedShotId,
                content: newCommentText.trim(),
                xPct: pinnedCoord?.xPct || null,
                yPct: pinnedCoord?.yPct || null,
                mentions: ['Director']
            });

            if (res.data?.success) {
                setComments((prev) => [...prev, res.data.data]);
                setNewCommentText('');
                setPinnedCoord(null);
                toast.success('Comment posted!');
                loadCollaborationData();
            }
        } catch (err) {
            toast.error('Failed to post comment');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Resolve comment
    const handleResolveComment = async (commentId: any) => {
        try {
            await storyboardApi.resolveComment(commentId);
            setComments((prev) =>
                prev.map((c) => (c.id === commentId ? { ...c, is_resolved: true } : c))
            );
            toast.success('Comment marked as resolved');
        } catch (err) {
            toast.error('Failed to resolve comment');
        }
    };

    // Delete comment
    const handleDeleteComment = async (commentId: any) => {
        try {
            await storyboardApi.deleteComment(commentId);
            setComments((prev) => prev.filter((c) => c.id !== commentId));
            toast.info('Comment removed');
        } catch (err) {
            toast.error('Failed to delete comment');
        }
    };

    // Update Shot Approval / Status
    const handleUpdateShotStatus = async (shotId: any, newStatus: any, lockState: boolean | null = null) => {
        try {
            const updates: Record<string, any> = { status: newStatus };
            if (lockState !== null) updates.isLocked = lockState;
            if (newStatus === 'approved') updates.isApproved = true;

            await storyboardApi.updateShotApproval(shotId, updates);
            onUpdateShot?.(shotId, updates);
            toast.success(`Shot status updated to [${newStatus.toUpperCase()}]`);
            loadCollaborationData();
        } catch (err) {
            toast.error('Failed to update shot approval');
        }
    };

    // Generate Shareable Review Link
    const handleCreateReviewLink = async () => {
        setIsCreatingLink(true);
        try {
            const res = await storyboardApi.createReviewLink(storyboardId, {
                watermarkText,
                expiresInHours: expiryHours,
                allowComments: allowClientComments
            });
            if (res.data?.success) {
                setGeneratedLink(res.data.data);
                toast.success('Shareable review link generated!');
            }
        } catch (err) {
            toast.error('Failed to create review link');
        } finally {
            setIsCreatingLink(false);
        }
    };

    const handleCopyLink = () => {
        if (!generatedLink?.shareUrl) return;
        const fullUrl = `${window.location.origin}${generatedLink.shareUrl}`;
        navigator.clipboard.writeText(fullUrl);
        setCopiedLink(true);
        toast.success('Review link copied to clipboard!');
        setTimeout(() => setCopiedLink(false), 2000);
    };

    if (!isOpen) return null;

    // Approval metrics
    const approvedCount = allShots.filter((s: any) => s.status === 'approved' || s.is_approved).length;
    const lockedCount = allShots.filter((s: any) => s.status === 'locked' || s.is_locked).length;
    const progressPct = allShots.length > 0 ? Math.round(((approvedCount + lockedCount) / allShots.length) * 100) : 0;

    return (
        <div className="collab-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="collab-modal">
                {/* Header */}
                <div className="collab-header">
                    <div className="collab-header-left">
                        <div className="collab-badge-icon">
                            <MessageSquare size={18} />
                        </div>
                        <div>
                            <div className="collab-title-row">
                                <h2 className="collab-title">Production Collaboration & Review Hub</h2>
                                <span className="collab-pill">MULTI-USER</span>
                            </div>
                            <p className="collab-desc">
                                Pinned frame feedback, Director sign-offs, shot lock protection, and shareable review links.
                            </p>
                        </div>
                    </div>

                    <button onClick={onClose} className="collab-close-btn" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                {/* Navigation Tabs */}
                <div className="collab-tabs">
                    <button
                        type="button"
                        onClick={() => setActiveTab('comments')}
                        className={`collab-tab ${activeTab === 'comments' ? 'active' : ''}`}
                    >
                        <MessageSquare size={14} />
                        <span>Pinned Frame Comments ({comments.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('approvals')}
                        className={`collab-tab ${activeTab === 'approvals' ? 'active' : ''}`}
                    >
                        <CheckCircle2 size={14} />
                        <span>Director Approvals ({progressPct}%)</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('share')}
                        className={`collab-tab ${activeTab === 'share' ? 'active' : ''}`}
                    >
                        <Share2 size={14} />
                        <span>Shareable Review Links</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('activity')}
                        className={`collab-tab ${activeTab === 'activity' ? 'active' : ''}`}
                    >
                        <Activity size={14} />
                        <span>Activity Audit Log</span>
                    </button>
                </div>

                {/* Body Content */}
                <div className="collab-body">
                    {/* TAB 1: Pinned Frame Comments */}
                    {activeTab === 'comments' && (
                        <div className="comments-pane">
                            {/* Left: Shot Frame Viewer with Pinned Badges */}
                            <div className="comments-frame-viewer">
                                <div className="shot-select-bar">
                                    <span className="select-label">Active Shot:</span>
                                    <select
                                        value={selectedShotId || ''}
                                        onChange={(e) => {
                                            setSelectedShotId(e.target.value);
                                            setPinnedCoord(null);
                                        }}
                                        className="shot-dropdown"
                                    >
                                        {allShots.map((sh: any, idx: any) => (
                                            <option key={sh.id || idx} value={sh.id}>
                                                SC {sh.sceneNumber} • SHOT {sh.shot_number} — {sh.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="canvas-frame-container" onClick={handleFrameClick}>
                                    {activeShot?.image_url || activeShot?.video_url ? (
                                        <img
                                            src={activeShot.image_url || activeShot.video_url}
                                            alt="Shot frame"
                                            className="frame-image"
                                        />
                                    ) : (
                                        <div className="frame-placeholder">
                                            <p>[ Click anywhere on the frame canvas to drop a feedback pin ]</p>
                                        </div>
                                    )}

                                    {/* Existing Pinned Comment Badges on the Frame */}
                                    {shotComments
                                        .filter((c) => c.x_pct !== null && c.y_pct !== null)
                                        .map((c, i) => (
                                            <div
                                                key={c.id || i}
                                                className={`frame-pin ${c.is_resolved ? 'resolved' : ''}`}
                                                style={{ left: `${c.x_pct}%`, top: `${c.y_pct}%` }}
                                                title={`Pin #${i + 1} by ${c.user_name}: ${c.content}`}
                                            >
                                                <span>{i + 1}</span>
                                            </div>
                                        ))}

                                    {/* New Pending Pin Marker */}
                                    {pinnedCoord && (
                                        <div
                                            className="frame-pin pending"
                                            style={{ left: `${pinnedCoord.xPct}%`, top: `${pinnedCoord.yPct}%` }}
                                        >
                                            <MapPin size={12} />
                                        </div>
                                    )}
                                </div>

                                {pinnedCoord && (
                                    <div className="pin-hint-bar">
                                        <span>Pin dropped at ({pinnedCoord.xPct}%, {pinnedCoord.yPct}%). Type your feedback below to attach.</span>
                                        <button type="button" onClick={() => setPinnedCoord(null)} className="clear-pin-btn">
                                            Cancel Pin
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Right: Comments Feed & Input */}
                            <div className="comments-feed-col">
                                <div className="feed-header">
                                    <h4 className="feed-title">
                                        Feedback & Notes ({shotComments.length})
                                    </h4>
                                    <span className="feed-sub">
                                        SC {activeShot?.sceneNumber} • SHOT {activeShot?.shot_number}
                                    </span>
                                </div>

                                <div className="comments-list">
                                    {shotComments.length === 0 ? (
                                        <div className="empty-comments">
                                            <MessageSquare size={28} style={{ opacity: 0.4, margin: '0 auto 6px' }} />
                                            <p>No feedback on this shot yet.</p>
                                            <p style={{ fontSize: 11, color: '#64748b' }}>
                                                Click anywhere on the image above to drop a coordinate pin and leave notes for the artist.
                                            </p>
                                        </div>
                                    ) : (
                                        shotComments.map((com, cIdx) => (
                                            <div key={com.id || cIdx} className={`comment-card ${com.is_resolved ? 'resolved' : ''}`}>
                                                <div className="comment-meta">
                                                    <div className="user-info">
                                                        <span className="user-avatar">{com.user_name?.[0] || 'U'}</span>
                                                        <strong className="user-name">{com.user_name}</strong>
                                                        {com.x_pct !== null && (
                                                            <span className="pin-badge">
                                                                <MapPin size={9} /> Pin
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="comment-time">
                                                        {new Date(com.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>

                                                <p className="comment-text">{com.content}</p>

                                                <div className="comment-actions">
                                                    {!com.is_resolved ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleResolveComment(com.id)}
                                                            className="comment-act-btn resolve"
                                                        >
                                                            <CheckCircle2 size={12} />
                                                            <span>Resolve</span>
                                                        </button>
                                                    ) : (
                                                        <span className="resolved-tag">
                                                            <Check size={11} /> Resolved
                                                        </span>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteComment(com.id)}
                                                        className="comment-act-btn delete"
                                                        title="Delete comment"
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Post Comment Form */}
                                <form onSubmit={handleAddComment} className="comment-form">
                                    <div className="comment-input-wrap">
                                        <input
                                            type="text"
                                            value={newCommentText}
                                            onChange={(e) => setNewCommentText(e.target.value)}
                                            placeholder={pinnedCoord ? "Write note for pinned location..." : "Add shot note (use @Director, @VFX to notify)..."}
                                            className="comment-input"
                                        />
                                        <button
                                            type="submit"
                                            disabled={isSubmitting || !newCommentText.trim()}
                                            className="comment-send-btn"
                                        >
                                            {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: Director Approvals & Shot Locking */}
                    {activeTab === 'approvals' && (
                        <div className="approvals-pane">
                            <div className="approvals-summary-banner">
                                <div className="summary-left">
                                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>
                                        Director Sign-Off & Lock Progression
                                    </h4>
                                    <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#94a3b8' }}>
                                        Locking a shot freezes prompts, camera optics, and framing from accidental edits.
                                    </p>
                                </div>
                                <div className="summary-stats">
                                    <div className="stat-pill">
                                        <span>Approved:</span>
                                        <strong style={{ color: '#10b981' }}>{approvedCount}</strong>
                                    </div>
                                    <div className="stat-pill">
                                        <span>Locked:</span>
                                        <strong style={{ color: '#38bdf8' }}>{lockedCount}</strong>
                                    </div>
                                    <div className="stat-pill">
                                        <span>Total:</span>
                                        <strong>{allShots.length}</strong>
                                    </div>
                                </div>
                            </div>

                            <div className="approvals-table-container">
                                <table className="approvals-table">
                                    <thead>
                                        <tr>
                                            <th>Shot</th>
                                            <th>Framing & Lens</th>
                                            <th>Current Lifecycle Status</th>
                                            <th>Director Actions</th>
                                            <th>Lock State</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {allShots.map((sh: any, idx: any) => {
                                            const isLocked = sh.status === 'locked' || sh.is_locked;
                                            const isApproved = sh.status === 'approved' || sh.is_approved;

                                            return (
                                                <tr key={sh.id || idx}>
                                                    <td className="shot-cell">
                                                        <strong>SC {sh.sceneNumber} • SH {sh.shot_number}</strong>
                                                        <span className="shot-title">{sh.title}</span>
                                                    </td>
                                                    <td>
                                                        <span className="badge-framing">{sh.framing || 'Wide'}</span>
                                                        <span className="badge-lens">{sh.focal_length || '35mm'}</span>
                                                    </td>
                                                    <td>
                                                        <span className={`status-pill ${sh.status || 'draft'}`}>
                                                            {(sh.status || 'draft').toUpperCase()}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <div className="director-action-btns">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleUpdateShotStatus(sh.id, 'approved', false)}
                                                                className={`action-btn approve ${isApproved ? 'active' : ''}`}
                                                                title="Sign off as approved"
                                                            >
                                                                <CheckCircle2 size={12} />
                                                                <span>Approve</span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleUpdateShotStatus(sh.id, 'revision', false)}
                                                                className="action-btn revision"
                                                                title="Request revision"
                                                            >
                                                                <span>Needs Revision</span>
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleUpdateShotStatus(sh.id, isLocked ? 'approved' : 'locked', !isLocked)}
                                                            className={`lock-toggle-btn ${isLocked ? 'locked' : 'unlocked'}`}
                                                            title={isLocked ? 'Unlock shot for editing' : 'Lock shot'}
                                                        >
                                                            {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
                                                            <span>{isLocked ? 'Locked' : 'Unlocked'}</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* TAB 3: Shareable Review Links */}
                    {activeTab === 'share' && (
                        <div className="share-pane">
                            <div className="share-config-card">
                                <h4 className="config-title">Create Shareable Client / Executive Review Link</h4>
                                <p className="config-desc">
                                    Generates an encrypted, read-only screening presentation link with custom watermarking and automatic expiration.
                                </p>

                                <div className="config-fields">
                                    <div className="field-group">
                                        <label>Watermark Text Overlay:</label>
                                        <input
                                            type="text"
                                            value={watermarkText}
                                            onChange={(e) => setWatermarkText(e.target.value)}
                                            placeholder="e.g. CONFIDENTIAL — CLIENT REVIEW"
                                            className="config-input"
                                        />
                                    </div>

                                    <div className="field-row-2">
                                        <div className="field-group">
                                            <label>Link Expiration:</label>
                                            <select
                                                value={expiryHours}
                                                onChange={(e) => setExpiryHours(Number(e.target.value))}
                                                className="config-select"
                                            >
                                                <option value={24}>24 Hours</option>
                                                <option value={72}>3 Days (Recommended)</option>
                                                <option value={168}>7 Days</option>
                                                <option value={720}>30 Days</option>
                                                <option value={0}>Never Expire</option>
                                            </select>
                                        </div>

                                        <div className="field-group checkbox-group">
                                            <label className="checkbox-label">
                                                <input
                                                    type="checkbox"
                                                    checked={allowClientComments}
                                                    onChange={(e) => setAllowClientComments(e.target.checked)}
                                                />
                                                <span>Allow reviewers to leave pinned comments</span>
                                            </label>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleCreateReviewLink}
                                        disabled={isCreatingLink}
                                        className="create-link-btn"
                                    >
                                        {isCreatingLink ? <Loader2 size={13} className="animate-spin" /> : <Share2 size={13} />}
                                        <span>Generate Review Link</span>
                                    </button>
                                </div>

                                {generatedLink && (
                                    <div className="generated-link-box">
                                        <div className="link-info-row">
                                            <span className="link-label">Secure Review URL:</span>
                                            <span className="link-expiry">
                                                {generatedLink.expires_at ? `Expires: ${new Date(generatedLink.expires_at).toLocaleDateString()}` : 'Never expires'}
                                            </span>
                                        </div>
                                        <div className="link-copy-bar">
                                            <input
                                                type="text"
                                                readOnly
                                                value={`${window.location.origin}${generatedLink.shareUrl}`}
                                                className="link-input"
                                            />
                                            <button
                                                type="button"
                                                onClick={handleCopyLink}
                                                className="copy-btn"
                                            >
                                                {copiedLink ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
                                                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: Activity Audit Log */}
                    {activeTab === 'activity' && (
                        <div className="activity-pane">
                            <div className="activity-list">
                                {activityFeed.length === 0 ? (
                                    <div className="empty-activity">
                                        <Clock size={28} style={{ opacity: 0.4, margin: '0 auto 6px' }} />
                                        <p>No activity recorded yet.</p>
                                    </div>
                                ) : (
                                    activityFeed.map((act, i) => (
                                        <div key={act.id || i} className="activity-item">
                                            <div className="activity-icon-badge">
                                                <Activity size={12} />
                                            </div>
                                            <div className="activity-content">
                                                <div className="activity-line">
                                                    <strong>{act.user_name || 'Production User'}</strong>
                                                    <span>{act.details}</span>
                                                </div>
                                                <span className="activity-time">
                                                    {new Date(act.created_at).toLocaleDateString()} at {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="collab-footer">
                    <span className="footer-sub">
                        Realtime presence and CRDT collaboration enabled for production team.
                    </span>
                    <button type="button" onClick={onClose} className="collab-done-btn">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
