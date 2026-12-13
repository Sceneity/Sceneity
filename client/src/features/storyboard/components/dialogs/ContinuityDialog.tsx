import React, { useState, useMemo, useEffect } from 'react';
import {
    X,
    ShieldAlert,
    ShieldCheck,
    Wand2,
    RefreshCw,
    AlertTriangle,
    Eye,
    Sun,
    Shirt,
    Camera,
    CheckCircle2,
    Filter,
    ArrowRight,
    ExternalLink,
    Sparkles,
    User,
    Package,
    Activity,
    Layers,
    GitCommit
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import { toast } from 'react-toastify';
import './ContinuityDialog.css';

export default function ContinuityDialog({
    storyboard,
    scenes = [],
    isOpen,
    onClose,
    continuityData,
    onCheckContinuity,
    onAutoFixIssue,
    onAutoFixAll,
    isChecking = false,
    isFixing = false
}: any) {
    const { setSelectedShotId, setInspectorOpen, setInspectorTab } = useStoryboardUIStore();
    const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'timeline' | 'visual_drift'
    const [severityFilter, setSeverityFilter] = useState('ALL'); // 'ALL' | 'CRITICAL' | 'WARNING' | 'SUGGESTION'
    const [selectedSceneFilter, setSelectedSceneFilter] = useState('ALL');

    // Film-Wide Character & Prop State Timeline
    const [filmTimeline, setFilmTimeline] = useState<any>(null);
    const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);

    // Visual Drift Checker state
    const [selectedDriftShotId, setSelectedDriftShotId] = useState('');
    const [selectedCharacterId, setSelectedCharacterId] = useState('');
    const [driftResult, setDriftResult] = useState<any>(null);
    const [isCheckingDrift, setIsCheckingDrift] = useState(false);

    const issues = continuityData?.issues || [];
    const score = continuityData?.score ?? 100;

    // Flatten shots for quick metadata lookup
    const shotsMap = useMemo<Record<string, any>>(() => {
        const map: Record<string, any> = {};
        for (const sc of scenes) {
            for (const sh of sc.shots || []) {
                map[sh.id] = { ...sh, sceneNumber: sc.scene_number };
            }
        }
        return map;
    }, [scenes]);

    // Load timeline when timeline tab opened
    useEffect(() => {
        if (isOpen && activeTab === 'timeline' && storyboard?.id) {
            setIsLoadingTimeline(true);
            storyboardApi.getFilmStateTimeline(storyboard.id)
                .then(res => setFilmTimeline(res.data?.data))
                .catch(() => {})
                .finally(() => setIsLoadingTimeline(false));
        }
    }, [isOpen, activeTab, storyboard?.id]);

    // Shots that have generated images
    const generatedShots = useMemo<any[]>(() => {
        return Object.values(shotsMap).filter((s: any) => s.image_url || s.video_url || (s.takes && s.takes.length > 0));
    }, [shotsMap]);

    useEffect(() => {
        if (generatedShots.length > 0 && !selectedDriftShotId) {
            setSelectedDriftShotId(generatedShots[0].id);
        }
    }, [generatedShots, selectedDriftShotId]);

    const handleRunVisualMatch = async () => {
        const targetShot = shotsMap[selectedDriftShotId];
        if (!targetShot) return;
        const mediaUrl = targetShot.image_url || targetShot.video_url || targetShot.takes?.[0]?.url;
        if (!mediaUrl) {
            toast.warn('Selected shot has no generated visual frame');
            return;
        }

        setIsCheckingDrift(true);
        try {
            const res = await storyboardApi.checkVisualMatch(storyboard.id, {
                shotId: targetShot.id,
                characterId: selectedCharacterId || targetShot.character_id,
                generatedImageUrl: mediaUrl
            });
            setDriftResult(res.data?.data);
            if (res.data?.data?.isDriftDetected) {
                toast.warn(`Visual drift detected (${res.data.data.similarityScore}% match)`);
            } else {
                toast.success(`Visual traits aligned (${res.data.data.similarityScore}% match)`);
            }
        } catch (err) {
            console.error('Visual match failed:', err);
            toast.error('Failed to analyze visual match');
        } finally {
            setIsCheckingDrift(false);
        }
    };

    // Derived statistics
    const stats = useMemo(() => {
        let critical = 0;
        let warning = 0;
        let suggestion = 0;
        let axisLine = 0;
        let lighting = 0;
        let eyeline = 0;
        let wardrobe = 0;

        for (const iss of issues) {
            const sev = (iss.severity || '').toLowerCase();
            if (sev === 'critical' || sev === 'high') critical++;
            else if (sev === 'warning' || sev === 'medium') warning++;
            else suggestion++;

            const typ = (iss.type || '').toLowerCase();
            if (typ.includes('180') || typ.includes('axis') || typ.includes('line')) axisLine++;
            else if (typ.includes('light') || typ.includes('color') || typ.includes('temp')) lighting++;
            else if (typ.includes('eye') || typ.includes('look') || typ.includes('direction')) eyeline++;
            else if (typ.includes('wardrobe') || typ.includes('costume') || typ.includes('prop')) wardrobe++;
        }

        return {
            total: issues.length,
            critical,
            warning,
            suggestion,
            axisLine,
            lighting,
            eyeline,
            wardrobe
        };
    }, [issues]);

    // Filtered issues
    const filteredIssues = useMemo(() => {
        return issues.filter((iss: any) => {
            if (severityFilter !== 'ALL') {
                const sev = (iss.severity || '').toUpperCase();
                if (severityFilter === 'CRITICAL' && !['CRITICAL', 'HIGH'].includes(sev)) return false;
                if (severityFilter === 'WARNING' && !['WARNING', 'MEDIUM'].includes(sev)) return false;
                if (severityFilter === 'SUGGESTION' && !['SUGGESTION', 'LOW', 'INFO'].includes(sev)) return false;
            }

            if (selectedSceneFilter !== 'ALL') {
                const sh = shotsMap[iss.shot_id];
                if (!sh || String(sh.sceneNumber) !== String(selectedSceneFilter)) return false;
            }

            return true;
        });
    }, [issues, severityFilter, selectedSceneFilter, shotsMap]);

    if (!isOpen) return null;

    const handleInspectShot = (shotId: any) => {
        setSelectedShotId(shotId);
        setInspectorTab('continuity');
        setInspectorOpen(true);
        onClose();
    };

    const getRuleIcon = (type = '') => {
        const t = type.toLowerCase();
        if (t.includes('180') || t.includes('axis')) return <Camera size={14} className="text-rose-500" />;
        if (t.includes('light') || t.includes('color')) return <Sun size={14} className="text-amber-500" />;
        if (t.includes('eye') || t.includes('look')) return <Eye size={14} className="text-blue-500" />;
        if (t.includes('wardrobe') || t.includes('costume')) return <Shirt size={14} className="text-purple-500" />;
        return <AlertTriangle size={14} className="text-amber-500" />;
    };

    return (
        <div className="continuity-dialog-overlay" onClick={onClose}>
            <div className="continuity-dialog-content" onClick={(e) => e.stopPropagation()}>
                {/* 1. Dialog Header */}
                <header className="continuity-dialog-header">
                    <div className="continuity-header-title-block">
                        <div className={`continuity-header-shield ${score >= 90 ? 'optimal' : score >= 70 ? 'warning' : 'critical'}`}>
                            {score >= 90 ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
                        </div>
                        <div>
                            <div className="continuity-title-row">
                                <h2 className="continuity-dialog-title">Continuity & Cinematography Audit</h2>
                                <span className={`continuity-score-pill ${score >= 90 ? 'optimal' : score >= 70 ? 'warning' : 'critical'}`}>
                                    {score}% Consistent
                                </span>
                            </div>
                            <p className="continuity-dialog-subtitle">
                                180° axis verification, optical matches, screen direction, and wardrobe continuity across all setup scenes.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="continuity-dialog-close-btn"
                        title="Close Continuity Center"
                    >
                        <X size={16} />
                    </button>
                </header>

                {/* 2. Mode Tabs Strip */}
                <div className="continuity-modes-strip">
                    <button
                        type="button"
                        onClick={() => setActiveTab('dashboard')}
                        className={`continuity-mode-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
                    >
                        <ShieldAlert size={14} />
                        <span>Audit Review Dashboard</span>
                        {issues.length > 0 && <span className="continuity-tab-counter">{issues.length}</span>}
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('timeline')}
                        className={`continuity-mode-tab ${activeTab === 'timeline' ? 'active' : ''}`}
                    >
                        <Activity size={14} />
                        <span>Character & Prop State Matrix</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('visual_drift')}
                        className={`continuity-mode-tab ${activeTab === 'visual_drift' ? 'active' : ''}`}
                    >
                        <Sparkles size={14} />
                        <span>Visual-Match Drift Checker</span>
                    </button>
                </div>

                {activeTab === 'dashboard' && (
                    <>
                        {/* Top Summary & Actions Banner */}
                        <section className="continuity-overview-banner">
                    <div className="continuity-score-gauge-box">
                        <div className="continuity-gauge-label-row">
                            <span className="gauge-title">Project Optical Health</span>
                            <span className="gauge-score">{score} / 100</span>
                        </div>
                        <div className="continuity-progress-track">
                            <div
                                className={`continuity-progress-fill ${score >= 90 ? 'optimal' : score >= 70 ? 'warning' : 'critical'}`}
                                style={{ width: `${Math.max(5, Math.min(100, score))}%` }}
                            />
                        </div>
                    </div>

                    <div className="continuity-banner-actions">
                        <button
                            type="button"
                            onClick={onCheckContinuity}
                            disabled={isChecking}
                            className="continuity-btn continuity-btn-audit"
                        >
                            <RefreshCw size={13} className={isChecking ? 'animate-spin' : ''} />
                            <span>{isChecking ? 'Scanning Project...' : 'Re-Run Project Audit'}</span>
                        </button>

                        {issues.length > 0 && (
                            <button
                                type="button"
                                onClick={onAutoFixAll}
                                disabled={isFixing}
                                className="continuity-btn continuity-btn-autofix"
                            >
                                <Wand2 size={13} />
                                <span>{isFixing ? 'Fixing Issues...' : 'Auto-Fix All Issues'}</span>
                            </button>
                        )}
                    </div>
                </section>

                {/* 3. Diagnostic Metrics Grid */}
                <section className="continuity-metrics-grid">
                    <div className="continuity-metric-card">
                        <div className="metric-icon-wrap rose">
                            <Camera size={14} />
                        </div>
                        <div className="metric-info">
                            <span className="metric-val">{stats.axisLine}</span>
                            <span className="metric-lbl">180° Axis / Line Breaks</span>
                        </div>
                    </div>

                    <div className="continuity-metric-card">
                        <div className="metric-icon-wrap amber">
                            <Sun size={14} />
                        </div>
                        <div className="metric-info">
                            <span className="metric-val">{stats.lighting}</span>
                            <span className="metric-lbl">Lighting & Color Mismatches</span>
                        </div>
                    </div>

                    <div className="continuity-metric-card">
                        <div className="metric-icon-wrap blue">
                            <Eye size={14} />
                        </div>
                        <div className="metric-info">
                            <span className="metric-val">{stats.eyeline}</span>
                            <span className="metric-lbl">Eyeline & Direction Breaks</span>
                        </div>
                    </div>

                    <div className="continuity-metric-card">
                        <div className="metric-icon-wrap purple">
                            <Shirt size={14} />
                        </div>
                        <div className="metric-info">
                            <span className="metric-val">{stats.wardrobe}</span>
                            <span className="metric-lbl">Wardrobe / Prop Consistency</span>
                        </div>
                    </div>
                </section>

                {/* 4. Filter Toolbar */}
                <div className="continuity-filter-bar">
                    <div className="continuity-pills-group">
                        <button
                            type="button"
                            onClick={() => setSeverityFilter('ALL')}
                            className={`continuity-filter-pill ${severityFilter === 'ALL' ? 'active' : ''}`}
                        >
                            All Issues ({issues.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSeverityFilter('CRITICAL')}
                            className={`continuity-filter-pill critical ${severityFilter === 'CRITICAL' ? 'active' : ''}`}
                        >
                            Critical ({stats.critical})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSeverityFilter('WARNING')}
                            className={`continuity-filter-pill warning ${severityFilter === 'WARNING' ? 'active' : ''}`}
                        >
                            Warnings ({stats.warning})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSeverityFilter('SUGGESTION')}
                            className={`continuity-filter-pill suggestion ${severityFilter === 'SUGGESTION' ? 'active' : ''}`}
                        >
                            Suggestions ({stats.suggestion})
                        </button>
                    </div>

                    {scenes.length > 0 && (
                        <div className="continuity-scene-select-wrap">
                            <Filter size={12} className="text-slate-400" />
                            <select
                                value={selectedSceneFilter}
                                onChange={(e) => setSelectedSceneFilter(e.target.value)}
                                className="continuity-scene-select"
                            >
                                <option value="ALL">All Scenes ({scenes.length})</option>
                                {scenes.map((sc: any) => (
                                    <option key={sc.id} value={sc.scene_number}>
                                        Scene {sc.scene_number}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* 5. Issue Feed or Pristine State */}
                <div className="continuity-dialog-body custom-scrollbar">
                    {issues.length === 0 ? (
                        <div className="continuity-pristine-state">
                            <div className="pristine-icon-circle">
                                <CheckCircle2 size={32} />
                            </div>
                            <h3 className="pristine-title">100% Continuity Alignment</h3>
                            <p className="pristine-desc">
                                All shots obey the 180° camera rule, maintain matching color temperatures, keep character eyelines aligned, and preserve visual continuity.
                            </p>
                            <button
                                type="button"
                                onClick={onCheckContinuity}
                                disabled={isChecking}
                                className="continuity-btn continuity-btn-audit"
                                style={{ marginTop: '14px' }}
                            >
                                <RefreshCw size={13} className={isChecking ? 'animate-spin' : ''} />
                                <span>Re-Verify Sequence</span>
                            </button>
                        </div>
                    ) : filteredIssues.length === 0 ? (
                        <div className="continuity-empty-filter">
                            <p>No issues match the selected severity or scene filter.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSeverityFilter('ALL');
                                    setSelectedSceneFilter('ALL');
                                }}
                                className="continuity-clear-filter-btn"
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        <div className="continuity-issues-feed">
                            {filteredIssues.map((issue: any) => {
                                const shot = shotsMap[issue.shot_id];
                                const mediaUrl = shot?.linked_assets?.[0]?.url || shot?.image_url || shot?.video_url;
                                const isCritical = ['critical', 'high'].includes((issue.severity || '').toLowerCase());

                                return (
                                    <article key={issue.id} className={`continuity-feed-card ${isCritical ? 'critical' : 'warning'}`}>
                                        <div className="feed-card-left">
                                            {/* Shot Thumbnail or Badge */}
                                            {mediaUrl ? (
                                                <div className="feed-shot-thumb">
                                                    <img src={mediaUrl} alt={shot?.title || 'Shot'} />
                                                    <span className="feed-shot-pill">
                                                        {shot ? `${shot.sceneNumber}.${shot.shot_number}` : 'Shot'}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="feed-shot-placeholder">
                                                    <span className="feed-shot-num">
                                                        {shot ? `${shot.sceneNumber}.${shot.shot_number}` : 'Shot'}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Details & cinemtography message */}
                                            <div className="feed-card-details">
                                                <div className="feed-header-line">
                                                    <div className="feed-rule-type">
                                                        {getRuleIcon(issue.type)}
                                                        <span>{issue.type ? issue.type.replace(/_/g, ' ') : 'Continuity Break'}</span>
                                                    </div>

                                                    <span className={`feed-severity-tag ${isCritical ? 'critical' : 'warning'}`}>
                                                        {issue.severity || 'Warning'}
                                                    </span>

                                                    {shot && (
                                                        <span className="feed-shot-title-hint">
                                                            {shot.title || `Shot ${shot.shot_number}`}
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="feed-message-text">{issue.message}</p>

                                                {issue.fix_suggestion && (
                                                    <div className="feed-suggestion-box">
                                                        <span className="font-semibold text-slate-700">Director Fix: </span>
                                                        <span>{issue.fix_suggestion}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="feed-card-actions">
                                            {issue.auto_fix_available && (
                                                <button
                                                    type="button"
                                                    onClick={() => onAutoFixIssue(issue.id)}
                                                    disabled={isFixing}
                                                    className="feed-repair-btn"
                                                    title="Automatically resolve this continuity issue"
                                                >
                                                    <Wand2 size={12} />
                                                    <span>Auto-Repair</span>
                                                </button>
                                            )}

                                            {shot && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleInspectShot(shot.id)}
                                                    className="feed-inspect-btn"
                                                    title="Open shot in inspector"
                                                >
                                                    <span>Inspect</span>
                                                    <ArrowRight size={12} />
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
                    </>
                )}

                {/* ─── TAB 2: Character & Prop State Progression Timeline Matrix ─── */}
                {activeTab === 'timeline' && (
                    <div className="continuity-timeline-view custom-scrollbar">
                        {isLoadingTimeline ? (
                            <div className="continuity-loading-box">
                                <RefreshCw size={20} className="animate-spin text-sky-600" />
                                <span>Compiling Character & Prop State Progression...</span>
                            </div>
                        ) : !filmTimeline || (filmTimeline.characterTimelines?.length === 0 && filmTimeline.propTimelines?.length === 0) ? (
                            <div className="continuity-empty-timeline">
                                <Activity size={32} className="text-slate-400" />
                                <h4>No Character or Prop Appearances Tracked</h4>
                                <p>Assign characters and props to your shots to see their continuous progression timeline across all scenes.</p>
                            </div>
                        ) : (
                            <div className="continuity-timeline-content">
                                {/* Character Tracks */}
                                <div className="timeline-section-block">
                                    <h4 className="timeline-section-title">
                                        <User size={14} className="text-sky-600" />
                                        <span>Character Appearance & Damage Progression</span>
                                    </h4>

                                    <div className="timeline-tracks-list">
                                        {filmTimeline.characterTimelines.map((charTrack: any) => (
                                            <div key={charTrack.characterId} className="timeline-char-row">
                                                <div className="timeline-char-header">
                                                    <div className="timeline-char-avatar">
                                                        {charTrack.avatar ? (
                                                            <img src={charTrack.avatar} alt={charTrack.characterName} />
                                                        ) : (
                                                            <span>{charTrack.characterName.slice(0, 2).toUpperCase()}</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <span className="timeline-char-name">{charTrack.characterName}</span>
                                                        <span className="timeline-char-role">{charTrack.role || 'Character'} • {charTrack.totalAppearances} Shots</span>
                                                    </div>
                                                </div>

                                                <div className="timeline-shot-nodes-track custom-scrollbar">
                                                    {charTrack.track.map((node: any, nIdx: any) => (
                                                        <div
                                                            key={nIdx}
                                                            className={`timeline-state-node ${node.issues.length > 0 ? 'has-issue' : ''}`}
                                                            onClick={() => handleInspectShot(node.shotId)}
                                                            title={`Shot ${node.sceneNumber}.${node.shotNumber} • Click to inspect`}
                                                        >
                                                            <div className="node-shot-id">
                                                                {node.sceneNumber}.{node.shotNumber}
                                                            </div>
                                                            <span className={`node-damage-pill damage-${node.damageState}`}>
                                                                {node.damageState}
                                                            </span>
                                                            <span className="node-outfit-text" title={node.costumeVariant}>
                                                                {node.costumeVariant}
                                                            </span>
                                                            <span className="node-eyeline-text">
                                                                Eyeline: {node.eyeline}
                                                            </span>
                                                            {node.issues.length > 0 && (
                                                                <span className="node-warn-badge">
                                                                    <AlertTriangle size={10} />
                                                                    <span>{node.issues.length} break</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Prop Tracks */}
                                {filmTimeline.propTimelines?.length > 0 && (
                                    <div className="timeline-section-block">
                                        <h4 className="timeline-section-title">
                                            <Package size={14} className="text-amber-600" />
                                            <span>Hero Props & Weapons Custody Timeline</span>
                                        </h4>

                                        <div className="timeline-tracks-list">
                                            {filmTimeline.propTimelines.map((propTrack: any) => (
                                                <div key={propTrack.propId} className="timeline-char-row">
                                                    <div className="timeline-char-header">
                                                        <div className="timeline-prop-icon">
                                                            <Package size={16} />
                                                        </div>
                                                        <div>
                                                            <span className="timeline-char-name">{propTrack.propName}</span>
                                                            <span className="timeline-char-role">{propTrack.category || 'Prop'} • {propTrack.totalAppearances} Shots</span>
                                                        </div>
                                                    </div>

                                                    <div className="timeline-shot-nodes-track custom-scrollbar">
                                                        {propTrack.track.map((node: any, nIdx: any) => (
                                                            <div
                                                                key={nIdx}
                                                                className="timeline-state-node"
                                                                onClick={() => handleInspectShot(node.shotId)}
                                                                title={`Shot ${node.sceneNumber}.${node.shotNumber} • Click to inspect`}
                                                            >
                                                                <div className="node-shot-id">
                                                                    {node.sceneNumber}.{node.shotNumber}
                                                                </div>
                                                                <span className="node-held-pill">Held in Hand</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* ─── TAB 3: Visual-Match Drift Checker ─── */}
                {activeTab === 'visual_drift' && (
                    <div className="continuity-drift-view custom-scrollbar">
                        <div className="drift-picker-strip">
                            <div className="drift-select-group">
                                <label>Shot to Audit (Generated Frame):</label>
                                <select
                                    value={selectedDriftShotId}
                                    onChange={(e) => setSelectedDriftShotId(e.target.value)}
                                    className="drift-select"
                                >
                                    {generatedShots.length === 0 ? (
                                        <option value="">No generated shot frames available</option>
                                    ) : (
                                        generatedShots.map((sh: any) => (
                                            <option key={sh.id} value={sh.id}>
                                                Scene {sh.sceneNumber} • Shot {sh.shot_number}: {sh.title || 'Untitled'}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={handleRunVisualMatch}
                                disabled={isCheckingDrift || !selectedDriftShotId}
                                className="drift-btn-analyze"
                            >
                                <Sparkles size={13} className={isCheckingDrift ? 'animate-spin' : ''} />
                                <span>{isCheckingDrift ? 'Comparing Embeddings...' : 'Audit Visual Match'}</span>
                            </button>
                        </div>

                        {selectedDriftShotId && shotsMap[selectedDriftShotId] && (
                            <div className="drift-comparison-stage">
                                <div className="drift-cards-grid">
                                    <div className="drift-media-card">
                                        <span className="drift-card-label">Generated Shot Frame</span>
                                        <div className="drift-img-box">
                                            {shotsMap[selectedDriftShotId].image_url || shotsMap[selectedDriftShotId].video_url ? (
                                                <img
                                                    src={shotsMap[selectedDriftShotId].image_url || shotsMap[selectedDriftShotId].video_url}
                                                    alt="Generated frame"
                                                    className="drift-frame-img"
                                                />
                                            ) : (
                                                <div className="drift-no-media">No media generated</div>
                                            )}
                                        </div>
                                        <span className="drift-shot-caption">
                                            {shotsMap[selectedDriftShotId].title || `Shot ${shotsMap[selectedDriftShotId].shot_number}`} • {shotsMap[selectedDriftShotId].lens || '35mm'}
                                        </span>
                                    </div>

                                    <div className="drift-media-card">
                                        <span className="drift-card-label">Locked Bible Reference Pack</span>
                                        <div className="drift-img-box reference-bg">
                                            {driftResult?.referenceImageUrl ? (
                                                <img
                                                    src={driftResult.referenceImageUrl}
                                                    alt="Character Reference"
                                                    className="drift-frame-img"
                                                />
                                            ) : (
                                                <div className="drift-no-media">
                                                    <User size={32} className="text-slate-400" />
                                                    <span>Character Reference Sheet</span>
                                                </div>
                                            )}
                                        </div>
                                        <span className="drift-shot-caption">
                                            Identity Lock Model • {driftResult?.characterName || 'Locked Hero'}
                                        </span>
                                    </div>
                                </div>

                                {driftResult && (
                                    <div className={`drift-results-card ${driftResult.isDriftDetected ? 'drift-detected' : 'match-pass'}`}>
                                        <div className="drift-gauge-row">
                                            <div className="drift-gauge-score-box">
                                                <span className="drift-percentage">{driftResult.similarityScore}%</span>
                                                <span className="drift-percentage-lbl">Visual Match Score</span>
                                            </div>
                                            <div className="drift-status-badge">
                                                {driftResult.isDriftDetected ? (
                                                    <>
                                                        <AlertTriangle size={15} />
                                                        <span>Character Drift Warning ({driftResult.driftSeverity} severity)</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <CheckCircle2 size={15} />
                                                        <span>Identity Consistency Locked (Pass)</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <p className="drift-details-text">{driftResult.driftDetails}</p>

                                        {driftResult.suggestedPromptAdjustments && (
                                            <div className="drift-prompt-tip-box">
                                                <span className="prompt-tip-title">Prompt Correction Hint:</span>
                                                <p className="prompt-tip-text">{driftResult.suggestedPromptAdjustments}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* 6. Footer Clean Bar */}
                <footer className="continuity-dialog-footer">
                    <span className="footer-status-text">
                        Auditing {Object.keys(shotsMap).length} shots across {scenes.length} scenes
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="continuity-btn continuity-btn-close"
                    >
                        Done
                    </button>
                </footer>
            </div>
        </div>
    );
}
