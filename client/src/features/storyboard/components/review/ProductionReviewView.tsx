import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { 
    Activity, FileText, Image as ImageIcon, Volume2, Clock, 
    AlertTriangle, CheckCircle, Info, RefreshCw, Lightbulb
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import './ProductionReviewView.css';

const PIPELINE_STAGES = [
    'DRAFT',
    'SCRIPT_READY',
    'SHOT_PLAN_READY',
    'STORYBOARD_READY',
    'GENERATING',
    'TAKES_READY',
    'SELECTED',
    'CONTINUITY_APPROVED',
    'ANIMATIC_READY',
    'EDIT_READY',
    'FINAL'
];

const ProductionReviewView = ({ storyboard, scenes, onUpdateStoryboard, onRefreshAll }: any) => {
    const [coverage, setCoverage] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState(storyboard?.production_status || 'DRAFT');

    // Flatten shots
    const allShots = useMemo(() => {
        if (!scenes) return [];
        return scenes.flatMap((scene: any, sIdx: any) => 
            (scene.shots || []).map((shot: any, shIdx: any) => ({
                ...shot,
                sceneNum: sIdx + 1,
                shotNum: shIdx + 1
            }))
        );
    }, [scenes]);

    // Calculate metrics
    const totalScenes = scenes?.length || 0;
    const totalShots = allShots.length;
    
    const visualShots = allShots.filter( (s: any) => s.image_url || s.video_url || s.metadata?.imageUrl).length;
    const visualCoverage = totalShots > 0 ? Math.round((visualShots / totalShots) * 100) : 0;

    const audioShots = allShots.filter( (s: any) => s.dialogue || s.audio_url || s.sound_design).length;
    const audioCoverage = totalShots > 0 ? Math.round((audioShots / totalShots) * 100) : 0;

    const totalRuntimeSec = allShots.reduce((acc: any, shot: any) => acc + (shot.duration_seconds || 3), 0);
    const estRuntime = `${Math.floor(totalRuntimeSec / 60)}m ${totalRuntimeSec % 60}s`;

    // Overall Readiness Score
    const score = Math.round((visualCoverage + audioCoverage) / 2);
    
    let scoreColor = '#ef4444'; // red
    if (score >= 71) scoreColor = '#22c55e'; // green
    else if (score >= 41) scoreColor = '#f59e0b'; // amber

    useEffect(() => {
        if (storyboard?.id) {
            fetchCoverage();
        }
    }, [storyboard?.id]);

    const fetchCoverage = async () => {
        try {
            setIsLoading(true);
            const res = await storyboardApi.getProjectCoverage(storyboard.id);
            if (res?.data) {
                setCoverage(res.data);
            }
        } catch (err) {
            console.error('Failed to fetch coverage', err);
            toast.error('Failed to load coverage report');
        } finally {
            setIsLoading(false);
        }
    };

    const handleStatusChange = async (e: any) => {
        const newStatus = e.target.value;
        try {
            setStatus(newStatus);
            await storyboardApi.updateProductionStatus(storyboard.id, newStatus);
            toast.success(`Status updated to ${newStatus}`);
            if (onUpdateStoryboard) {
                onUpdateStoryboard({ ...storyboard, production_status: newStatus });
            }
        } catch (err) {
            console.error('Update status failed', err);
            toast.error('Failed to update status');
            setStatus(storyboard.production_status || 'DRAFT'); // revert
        }
    };

    const currentStageIndex = PIPELINE_STAGES.indexOf(status);
    const progressWidth = currentStageIndex >= 0 ? `${(currentStageIndex / (PIPELINE_STAGES.length - 1)) * 100}%` : '0%';

    return (
        <div className="production-review-container">
            <div className="production-header">
                <div className="production-header-title">
                    <Activity size={24} color="#106876" />
                    <h2>Production Review</h2>
                </div>
                <div className="production-header-actions">
                    <button className="refresh-btn" onClick={fetchCoverage} disabled={isLoading}>
                        <RefreshCw size={14} className={isLoading ? 'spinning' : ''} />
                        Refresh
                    </button>
                    <select className="status-select" value={status} onChange={handleStatusChange}>
                        {PIPELINE_STAGES.map(s => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="timeline-card">
                <h3 className="timeline-card-title">Production Pipeline</h3>
                <div className="timeline-track">
                    <div className="timeline-line"></div>
                    <div className="timeline-line-fill" style={{ width: progressWidth }}></div>
                    {PIPELINE_STAGES.map((stage, idx) => {
                        const isCompleted = idx <= currentStageIndex;
                        const isActive = idx === currentStageIndex;
                        return (
                            <div key={stage} className={`timeline-step ${isCompleted ? 'completed' : ''} ${isActive ? 'active' : ''}`}>
                                <div className="timeline-dot"></div>
                                <span className="timeline-label">{stage.replace(/_/g, ' ')}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="dashboard-grid">
                <div className="score-card">
                    <h3 className="score-title">Readiness Score</h3>
                    <div className="score-circle-wrapper">
                        <svg className="score-circle" viewBox="0 0 100 100">
                            <circle className="score-circle-bg" cx="50" cy="50" r="40" />
                            <circle 
                                className="score-circle-progress" 
                                cx="50" cy="50" r="40" 
                                stroke={scoreColor}
                                strokeDasharray="251.2"
                                strokeDashoffset={251.2 - (251.2 * score) / 100}
                            />
                        </svg>
                        <div className="score-value">{score}%</div>
                    </div>
                    <div className="score-label">
                        {score >= 71 ? 'Ready for Animatic' : score >= 41 ? 'Needs Polish' : 'Needs Work'}
                    </div>
                </div>

                <div className="metrics-grid">
                    <div className="metric-card">
                        <div className="metric-header">
                            <FileText size={16} />
                            <h3 className="metric-title">Volume</h3>
                        </div>
                        <p className="metric-value">{totalScenes} / {totalShots}</p>
                        <span className="metric-subtext">Scenes / Total Shots</span>
                    </div>

                    <div className="metric-card">
                        <div className="metric-header">
                            <ImageIcon size={16} />
                            <h3 className="metric-title">Visual Coverage</h3>
                        </div>
                        <p className="metric-value">{visualCoverage}%</p>
                        <span className="metric-subtext">{visualShots} of {totalShots} shots have media</span>
                    </div>

                    <div className="metric-card">
                        <div className="metric-header">
                            <Volume2 size={16} />
                            <h3 className="metric-title">Audio Coverage</h3>
                        </div>
                        <p className="metric-value">{audioCoverage}%</p>
                        <span className="metric-subtext">{audioShots} shots with audio</span>
                    </div>

                    <div className="metric-card">
                        <div className="metric-header">
                            <Clock size={16} />
                            <h3 className="metric-title">Est. Runtime</h3>
                        </div>
                        <p className="metric-value">{estRuntime}</p>
                        <span className="metric-subtext">Based on shot durations</span>
                    </div>
                </div>
            </div>

            <div className="coverage-card">
                <h3 className="coverage-title">
                    <AlertTriangle size={20} color="#f59e0b" />
                    Action Items & Issues
                </h3>
                
                {isLoading ? (
                    <div className="loading-state">Loading coverage report...</div>
                ) : coverage ? (
                    <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                        <div>
                            <h4 className="coverage-section-title">Critical Issues</h4>
                            {coverage.issues?.length > 0 ? (
                                <div className="issues-list">
                                    {coverage.issues.map((issue: any, i: any) => {
                                        const message = typeof issue === 'object'
                                            ? (issue.message || issue.text || issue.description || JSON.stringify(issue))
                                            : String(issue);
                                        const location = typeof issue === 'object' ? issue.location : null;
                                        const severity = typeof issue === 'object' ? (issue.severity || 'low') : 'low';

                                        return (
                                            <div key={i} className={`issue-item severity-${severity}`}>
                                                <div className="issue-icon">
                                                    {severity === 'high' || severity === 'critical' ? (
                                                        <AlertTriangle size={16} />
                                                    ) : (
                                                        <Info size={16} />
                                                    )}
                                                </div>
                                                <div className="issue-content">
                                                    <p className="issue-message">{message}</p>
                                                    {location && <p className="issue-meta">{location}</p>}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <CheckCircle size={24} color="#22c55e" />
                                    <span>No critical issues found!</span>
                                </div>
                            )}
                        </div>

                        <div>
                            <h4 className="coverage-section-title">Director Suggestions</h4>
                            {coverage.suggestions?.length > 0 ? (
                                <div className="suggestions-list">
                                    {coverage.suggestions.map((suggestion: any, i: any) => {
                                        const text = typeof suggestion === 'object'
                                            ? (suggestion.message || suggestion.text || JSON.stringify(suggestion))
                                            : String(suggestion);
                                        const type = typeof suggestion === 'object' ? suggestion.type : 'info';

                                        return (
                                            <div key={i} className={`suggestion-item type-${type || 'info'}`}>
                                                <Lightbulb size={16} className="suggestion-icon" />
                                                <div className="suggestion-content">
                                                    <p className="suggestion-text">{text}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="empty-state">
                                    <CheckCircle size={24} color="#22c55e" />
                                    <span>All good!</span>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="empty-state">
                        <Activity size={32} />
                        <span>Run coverage analysis to see action items</span>
                        <button className="refresh-btn" onClick={fetchCoverage} style={{marginTop: 16}}>
                            Run Analysis
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProductionReviewView;
