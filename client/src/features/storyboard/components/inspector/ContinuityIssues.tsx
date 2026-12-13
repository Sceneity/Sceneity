import React from 'react';
import {
    ShieldAlert,
    CheckCircle,
    Wand2,
    RefreshCw,
    Camera,
    Sun,
    Eye,
    Shirt,
    ArrowLeftRight,
    Sparkles,
    AlertCircle
} from 'lucide-react';
import './ContinuityIssues.css';

export default function ContinuityIssues({
    shot,
    continuityData,
    onUpdateShot,
    onCheckContinuity,
    onAutoFixIssue,
    onAutoFixAll,
    isChecking,
    isFixing
}: any) {
    const allIssues = continuityData?.issues || [];
    const shotIssues = allIssues.filter((i: any) => i.shot_id === shot.id);
    const hasIssues = shotIssues.length > 0;

    // Shot-level cinematography rules verification status
    const compGuide = shot.metadata?.compositionGuide || {};
    const lookRoom = compGuide.lookRoom || 'normal';
    const lightingSetup = shot.lighting || 'natural';
    const cameraAngle = shot.camera_angle || 'eye_level';

    // Quick Action to flip lookroom / eyeline
    const handleFlipEyeline = () => {
        const nextLook = lookRoom === 'left' ? 'right' : lookRoom === 'right' ? 'normal' : 'left';
        onUpdateShot?.(shot.id, {
            metadata: {
                ...(shot.metadata || {}),
                compositionGuide: {
                    ...compGuide,
                    lookRoom: nextLook
                }
            }
        });
    };

    // Quick Action to match natural daylight lighting
    const handleMatchStandardLighting = () => {
        onUpdateShot?.(shot.id, {
            lighting: 'natural',
            metadata: {
                ...(shot.metadata || {}),
                lightingDesign: {
                    ...(shot.metadata?.lightingDesign || {}),
                    colorTemperature: '5600K',
                    intensity: 60
                }
            }
        });
    };

    return (
        <div className="continuity-panel-container">
            {/* 1. Header Status & Audit Button */}
            <div className="continuity-score-card">
                <div className="continuity-status-left">
                    <div className={`continuity-status-icon ${hasIssues ? 'has-issues' : 'clean'}`}>
                        {hasIssues ? <ShieldAlert size={16} /> : <CheckCircle size={16} />}
                    </div>
                    <div>
                        <h4 className="continuity-status-title">
                            {hasIssues ? `${shotIssues.length} Continuity Issue${shotIssues.length === 1 ? '' : 's'}` : 'Shot Continuity Aligned'}
                        </h4>
                        <p className="continuity-status-score">
                            Project Score: {continuityData?.score ?? 100}%
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onCheckContinuity}
                    disabled={isChecking}
                    className="continuity-refresh-btn"
                    title="Re-run continuity audit on sequence"
                >
                    <RefreshCw size={13} className={isChecking ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* 2. Cinematography Verification Checklist */}
            <div className="continuity-checklist-box">
                <div className="checklist-header">
                    <span className="checklist-title">Cinematography Alignment</span>
                    <span className="checklist-tag">{hasIssues ? 'Issues Found' : 'Clean'}</span>
                </div>

                <div className="checklist-grid">
                    <div className="checklist-item">
                        <Camera size={12} className="text-slate-500" />
                        <span className="check-label">180° Action Line</span>
                        <span className={`check-status ${shotIssues.some( (i: any) => (i.type || '').includes('180') || (i.type || '').includes('axis')) ? 'warn' : 'ok'}`}>
                            {shotIssues.some( (i: any) => (i.type || '').includes('180') || (i.type || '').includes('axis')) ? 'Axis Break' : 'Aligned'}
                        </span>
                    </div>

                    <div className="checklist-item">
                        <Sun size={12} className="text-amber-500" />
                        <span className="check-label">Lighting & Mood</span>
                        <span className={`check-status ${shotIssues.some( (i: any) => (i.type || '').includes('light') || (i.type || '').includes('color')) ? 'warn' : 'ok'}`}>
                            {shotIssues.some( (i: any) => (i.type || '').includes('light') || (i.type || '').includes('color')) ? 'Mismatch' : `${lightingSetup}`}
                        </span>
                    </div>

                    <div className="checklist-item">
                        <Eye size={12} className="text-blue-500" />
                        <span className="check-label">Eyeline & Screen Dir</span>
                        <span className={`check-status ${shotIssues.some( (i: any) => (i.type || '').includes('eye') || (i.type || '').includes('look')) ? 'warn' : 'ok'}`}>
                            {shotIssues.some( (i: any) => (i.type || '').includes('eye') || (i.type || '').includes('look')) ? 'Divergent' : `Look: ${lookRoom}`}
                        </span>
                    </div>

                    <div className="checklist-item">
                        <Shirt size={12} className="text-purple-500" />
                        <span className="check-label">Wardrobe & Props</span>
                        <span className={`check-status ${shotIssues.some( (i: any) => (i.type || '').includes('wardrobe') || (i.type || '').includes('prop')) ? 'warn' : 'ok'}`}>
                            {shotIssues.some( (i: any) => (i.type || '').includes('wardrobe') || (i.type || '').includes('prop')) ? 'Mismatch' : 'Consistent'}
                        </span>
                    </div>
                </div>
            </div>

            {/* 3. Quick Optical Alignment Actions */}
            <div className="continuity-quick-fix-row">
                <button
                    type="button"
                    onClick={handleFlipEyeline}
                    className="quick-fix-pill-btn"
                    title="Toggle subject eyeline look room between left, right, and normal"
                >
                    <ArrowLeftRight size={11} />
                    <span>Flip Eyeline Direction</span>
                </button>

                <button
                    type="button"
                    onClick={handleMatchStandardLighting}
                    className="quick-fix-pill-btn"
                    title="Set lighting setup to standard 5600K daylight"
                >
                    <Sun size={11} />
                    <span>Match Daylight Lighting</span>
                </button>
            </div>

            {/* 4. Auto Fix All Sequence Issues Button */}
            {allIssues.length > 0 && (
                <button
                    type="button"
                    onClick={onAutoFixAll}
                    disabled={isFixing}
                    className="btn-auto-fix-all"
                >
                    <Wand2 size={13} />
                    <span>{isFixing ? 'Resolving Issues...' : 'Auto-Fix All Project Issues'}</span>
                </button>
            )}

            {/* 5. Issues List for Current Shot */}
            <div className="continuity-issues-list">
                {!hasIssues ? (
                    <div className="continuity-empty-box">
                        <CheckCircle size={20} style={{ margin: '0 auto 6px auto', color: '#10b981' }} />
                        <p className="continuity-empty-title">No continuity breaks on Shot {shot.shot_number}</p>
                        <p className="continuity-empty-desc">
                            180° axis line, lighting temperature, and character appearance look consistent with adjacent shots.
                        </p>
                    </div>
                ) : (
                    shotIssues.map((issue: any) => (
                        <div
                            key={issue.id}
                            className="continuity-issue-card"
                        >
                            <div className="issue-card-top">
                                <span className="issue-type-badge">
                                    {issue.type.replace(/_/g, ' ')}
                                </span>
                                <span className="issue-severity-text">
                                    {issue.severity}
                                </span>
                            </div>

                            <p className="issue-message-text">{issue.message}</p>

                            {issue.fix_suggestion && (
                                <p className="issue-suggestion-text">
                                    <strong>Recommendation:</strong> {issue.fix_suggestion}
                                </p>
                            )}

                            {issue.auto_fix_available && (
                                <button
                                    type="button"
                                    onClick={() => onAutoFixIssue(issue.id)}
                                    disabled={isFixing}
                                    className="issue-repair-btn"
                                >
                                    <Wand2 size={11} />
                                    <span>Auto-Repair Shot</span>
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
