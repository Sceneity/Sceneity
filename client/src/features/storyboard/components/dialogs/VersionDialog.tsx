import React, { useState, useEffect } from 'react';
import {
    X,
    History,
    Plus,
    Clock,
    Loader2,
    RotateCcw,
    GitCompare,
    Check,
    AlertTriangle,
    Layers,
    Film
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './VersionDialog.css';

export default function VersionDialog({ storyboardId, isOpen, onClose, onRefreshAll }: any) {
    const [versions, setVersions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');

    // Visual Diff state
    const [diffVersionPair, setDiffVersionPair] = useState<any>(null); // { v1Id, v2Id }
    const [diffResult, setDiffResult] = useState<any>(null);
    const [isLoadingDiff, setIsLoadingDiff] = useState(false);

    // Restore state
    const [restoringId, setRestoringId] = useState<any>(null);

    const loadVersions = async () => {
        if (!storyboardId) return;
        setIsLoading(true);
        try {
            const res = await storyboardApi.listVersions(storyboardId);
            setVersions(res.data?.data || []);
        } catch (err) {
            console.error('Failed to load versions:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && storyboardId) {
            loadVersions();
            setDiffResult(null);
            setDiffVersionPair(null);
        }
    }, [isOpen, storyboardId]);

    const handleCreateSnapshot = async (e: any) => {
        e.preventDefault();
        if (!title.trim()) return;

        setIsCreating(true);
        try {
            await storyboardApi.createVersion(storyboardId, {
                title: title.trim(),
                description: description.trim()
            });
            setTitle('');
            setDescription('');
            toast.success('Snapshot created successfully!');
            await loadVersions();
        } catch (err) {
            console.error('Failed to create version snapshot:', err);
            toast.error('Failed to take version snapshot');
        } finally {
            setIsCreating(false);
        }
    };

    // Restore snapshot
    const handleRestoreVersion = async (versionId: any, versionNumber: any) => {
        if (!window.confirm(`Are you sure you want to restore Version ${versionNumber}? Current edits will be archived into a pre-restore backup snapshot.`)) {
            return;
        }

        setRestoringId(versionId);
        try {
            await storyboardApi.restoreVersion(versionId);
            toast.success(`Successfully restored project to Version ${versionNumber}!`);
            onRefreshAll?.();
            onClose();
        } catch (err) {
            console.error('Failed to restore version:', err);
            toast.error('Failed to restore version');
        } finally {
            setRestoringId(null);
        }
    };

    // Compare two versions (Visual Diff)
    const handleCompareVersions = async (v1Id: any, v2Id: any) => {
        setIsLoadingDiff(true);
        try {
            const res = await storyboardApi.compareVersions(v1Id, v2Id);
            if (res.data?.success) {
                setDiffResult(res.data.data);
                setDiffVersionPair({ v1Id, v2Id });
            }
        } catch (err) {
            toast.error('Failed to compute version difference');
        } finally {
            setIsLoadingDiff(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="version-dialog-overlay">
            <div className="version-dialog-modal">
                {/* Header */}
                <div className="version-dialog-header">
                    <div className="version-header-left">
                        <div className="version-header-icon">
                            <History size={18} />
                        </div>
                        <div>
                            <h2 className="version-header-title">Version History, Diff & Restore</h2>
                            <p className="version-header-desc">
                                Milestone checkpoints with visual change diffing and one-click rollback.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="version-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form to create snapshot */}
                <div className="version-create-form-box">
                    <form onSubmit={handleCreateSnapshot} className="version-form">
                        <div className="version-form-row">
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Milestone / Snapshot Title (e.g. Director Cut v2 — Post Action Polish)"
                                className="version-input"
                            />
                            <button
                                type="submit"
                                disabled={isCreating || !title.trim()}
                                className="version-save-btn"
                            >
                                {isCreating ? <Loader2 size={12} className="animate-spin" /> : <Plus size={13} />}
                                <span>Save Snapshot</span>
                            </button>
                        </div>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Optional notes: e.g. updated lighting in Scene 2, locked superhero landing..."
                            className="version-input"
                        />
                    </form>
                </div>

                {/* Diff Viewer Card if active */}
                {diffResult && (
                    <div className="version-diff-card">
                        <div className="diff-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <GitCompare size={15} style={{ color: '#38bdf8' }} />
                                <strong>Visual Diff: v{diffResult.v1.versionNumber} &rarr; v{diffResult.v2.versionNumber}</strong>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDiffResult(null)}
                                className="diff-close-btn"
                            >
                                <X size={13} />
                            </button>
                        </div>
                        <div className="diff-stats-grid">
                            <div className="diff-stat-item">
                                <span className="diff-label">Scenes Delta:</span>
                                <strong className={diffResult.summary.sceneCountDelta >= 0 ? 'pos' : 'neg'}>
                                    {diffResult.summary.sceneCountDelta >= 0 ? `+${diffResult.summary.sceneCountDelta}` : diffResult.summary.sceneCountDelta}
                                </strong>
                            </div>
                            <div className="diff-stat-item">
                                <span className="diff-label">Shots Delta:</span>
                                <strong className={diffResult.summary.shotCountDelta >= 0 ? 'pos' : 'neg'}>
                                    {diffResult.summary.shotCountDelta >= 0 ? `+${diffResult.summary.shotCountDelta}` : diffResult.summary.shotCountDelta}
                                </strong>
                            </div>
                            <div className="diff-stat-item">
                                <span className="diff-label">Runtime Delta:</span>
                                <strong>
                                    {diffResult.summary.durationDeltaSeconds >= 0 ? `+${diffResult.summary.durationDeltaSeconds}s` : `${diffResult.summary.durationDeltaSeconds}s`}
                                </strong>
                            </div>
                            <div className="diff-stat-item">
                                <span className="diff-label">Total Duration:</span>
                                <span>{diffResult.summary.totalDurationV1}s &rarr; {diffResult.summary.totalDurationV2}s</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Version List */}
                <div className="version-list-body">
                    {isLoading ? (
                        <div className="version-empty-state">
                            Loading snapshots...
                        </div>
                    ) : versions.length === 0 ? (
                        <div className="version-empty-state">
                            <Clock size={24} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                            <p>No version snapshots saved yet.</p>
                            <p style={{ fontSize: '11px', marginTop: '4px' }}>Take a snapshot above to archive your current cut.</p>
                        </div>
                    ) : (
                        versions.map((ver, idx) => {
                            const prevVer = versions[idx + 1];
                            const isRestoring = restoringId === ver.id;

                            return (
                                <div key={ver.id || idx} className="version-card">
                                    <div className="version-card-left">
                                        <div className="version-badge">
                                            v{ver.version_number || idx + 1}
                                        </div>
                                        <div>
                                            <h4 className="version-meta-title">{ver.title || `Snapshot v${ver.version_number}`}</h4>
                                            <p className="version-meta-desc">
                                                {ver.description || 'Full storyboard tree & asset archive'}
                                            </p>
                                            <span className="version-date">
                                                {new Date(ver.created_at).toLocaleDateString()} at {new Date(ver.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="version-card-actions">
                                        {prevVer && (
                                            <button
                                                type="button"
                                                onClick={() => handleCompareVersions(prevVer.id, ver.id)}
                                                disabled={isLoadingDiff}
                                                className="ver-action-btn diff"
                                                title={`Compare with v${prevVer.version_number}`}
                                            >
                                                <GitCompare size={12} />
                                                <span>Diff vs v{prevVer.version_number}</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => handleRestoreVersion(ver.id, ver.version_number || idx + 1)}
                                            disabled={isRestoring}
                                            className="ver-action-btn restore"
                                            title="Restore this version snapshot"
                                        >
                                            {isRestoring ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                                            <span>Restore</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer */}
                <div className="version-dialog-footer">
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                        Snapshots preserve all scenes, camera directives, and generated media keys.
                    </span>
                    <button
                        onClick={onClose}
                        className="version-done-btn"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
