import React, { useState } from 'react';
import {
    Sparkles,
    Sliders,
    Zap,
    Cpu,
    CheckCircle2,
    Clock,
    DollarSign,
    Shield,
    Key,
    RotateCcw,
    AlertTriangle,
    Eye,
    Settings,
    Activity,
    Check,
    ChevronRight,
    ArrowRight
} from 'lucide-react';
import { useSceneityAgentStore } from '../../state/useSceneityAgentStore';
import {
    AGENT_REGISTRY,
    MODEL_CATALOG,
    estimateShotProductionCost
} from '../../services/sceneityAgentRouter';
import './ModelRouterPanel.css';

export default function ModelRouterPanel({ onGenerateWithRouter }: any) {
    const {
        controlMode,
        setControlMode,
        selectedImageModel,
        setSelectedImageModel,
        selectedVideoModel,
        setSelectedVideoModel,
        selectedAudioModel,
        setSelectedAudioModel,
        expertSettings,
        updateExpertSettings,
        byokEnabled,
        setByokEnabled,
        apiKeys,
        setApiKey,
        agentActivities,
        healingEvents,
        projectMemory,
        addProjectRule,
        removeProjectRule,
        pendingApproval,
        setPendingApproval,
        clearPendingApproval
    } = useSceneityAgentStore();

    const [activeSubTab, setActiveSubTab] = useState('router'); // 'router' | 'activities' | 'approval' | 'byok' | 'memory' | 'healing'
    const [takesCount, setTakesCount] = useState(1);
    const [newRuleCategory, setNewRuleCategory] = useState('storyRules');
    const [newRuleText, setNewRuleText] = useState('');

    // Dynamic cost calculation based on chosen/auto models
    const costEstimate = estimateShotProductionCost({
        hasImage: true,
        hasVideo: true,
        hasAudio: true,
        takes: takesCount,
        imageModel: selectedImageModel,
        videoModel: selectedVideoModel,
        audioModel: selectedAudioModel
    });

    const handleAddRule = (e: any) => {
        e.preventDefault();
        if (!newRuleText.trim()) return;
        addProjectRule(newRuleCategory as any, newRuleText.trim());
        setNewRuleText('');
    };

    const triggerSampleApproval = () => {
        setPendingApproval({
            title: 'Generate Full Scene Sequence (12 Shots)',
            taskCount: 12,
            estimatedInr: 420,
            estimatedCredits: 1200,
            breakdown: '12 Image Plates (FLUX.2 Pro) + 12 Motion Clips (Wan 2.1) + 4 Lip-sync tracks'
        } as any);
        setActiveSubTab('approval');
    };

    return (
        <div className="model-router-panel-root">
            {/* Header with Control Mode Switcher */}
            <div className="router-header-bar">
                <div className="router-title-wrap">
                    <div className="router-badge-icon">
                        <Cpu size={16} />
                    </div>
                    <div>
                        <h4 className="router-title-text">Sceneity Intelligence & Model Router</h4>
                        <p className="router-subtitle-text">
                            Dynamic routing across image, video, and audio foundation models.
                        </p>
                    </div>
                </div>

                {/* 3 User Modes: Auto | Director | Expert */}
                <div className="router-mode-segmented">
                    <button
                        type="button"
                        onClick={() => setControlMode('auto')}
                        className={`mode-segment-btn ${controlMode === 'auto' ? 'active' : ''}`}
                        title="Auto Mode: Sceneity autonomously selects best models per task"
                    >
                        <Zap size={12} />
                        <span>⚡ Auto</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setControlMode('director')}
                        className={`mode-segment-btn ${controlMode === 'director' ? 'active' : ''}`}
                        title="Director Mode: High-level model, quality, and camera controls"
                    >
                        <Sparkles size={12} />
                        <span>🎬 Director</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setControlMode('expert')}
                        className={`mode-segment-btn ${controlMode === 'expert' ? 'active' : ''}`}
                        title="Expert Mode: Raw seed, steps, LoRA weights, and sampling controls"
                    >
                        <Sliders size={12} />
                        <span>🧠 Expert</span>
                    </button>
                </div>
            </div>

            {/* Sub-tab Navigation */}
            <div className="router-subtab-strip">
                <button
                    type="button"
                    onClick={() => setActiveSubTab('router')}
                    className={`subtab-btn ${activeSubTab === 'router' ? 'active' : ''}`}
                >
                    <Cpu size={12} />
                    <span>Model Router & Costs</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSubTab('activities')}
                    className={`subtab-btn ${activeSubTab === 'activities' ? 'active' : ''}`}
                >
                    <Activity size={12} />
                    <span>Agent Activity ({agentActivities.filter(a => a.status === 'completed').length}/8)</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSubTab('approval')}
                    className={`subtab-btn ${activeSubTab === 'approval' ? 'active' : ''}`}
                >
                    <Shield size={12} />
                    <span>Approval Gate {pendingApproval && <span className="approval-badge-dot" />}</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSubTab('memory')}
                    className={`subtab-btn ${activeSubTab === 'memory' ? 'active' : ''}`}
                >
                    <Eye size={12} />
                    <span>Project Memory</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSubTab('healing')}
                    className={`subtab-btn ${activeSubTab === 'healing' ? 'active' : ''}`}
                >
                    <RotateCcw size={12} />
                    <span>Self-Healing ({healingEvents.length})</span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveSubTab('byok')}
                    className={`subtab-btn ${activeSubTab === 'byok' ? 'active' : ''}`}
                >
                    <Key size={12} />
                    <span>BYOK {byokEnabled && '• Active'}</span>
                </button>
            </div>

            {/* TAB CONTENT 1: MODEL ROUTER & COSTS */}
            {activeSubTab === 'router' && (
                <div className="router-content-area">
                    {/* Auto Mode Banner */}
                    {controlMode === 'auto' && (
                        <div className="auto-mode-info-card">
                            <Zap size={15} className="auto-mode-icon" />
                            <div>
                                <span className="auto-mode-label">Autonomous Model Optimization Active</span>
                                <p className="auto-mode-desc">
                                    Sceneity evaluates prompt complexity, budget, and resolution to dispatch optimal models.
                                    Selected: <b>FLUX.2 Pro</b> (Image) + <b>Wan 2.1</b> (Video) + <b>ElevenLabs v2</b> (Audio).
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Model Selectors Grid (Visible in Director and Expert modes) */}
                    {controlMode !== 'auto' && (
                        <div className="router-grid-selectors">
                            {/* Image Models */}
                            <div className="router-pillar-card">
                                <div className="pillar-header">
                                    <span className="pillar-badge">IMAGE</span>
                                    <span className="pillar-sub">Keyframe plates</span>
                                </div>
                                <div className="models-list">
                                    {MODEL_CATALOG.image.map((m) => (
                                        <div
                                            key={m.id}
                                            onClick={() => setSelectedImageModel(m.id)}
                                            className={`model-card-item ${selectedImageModel === m.id ? 'selected' : ''}`}
                                        >
                                            <div className="model-card-top">
                                                <span className="model-name">{m.name}</span>
                                                <span className="model-score">★ {m.quality}</span>
                                            </div>
                                            <div className="model-card-specs">
                                                <span>₹{m.costInr} / plate</span>
                                                <span>•</span>
                                                <span>{m.credits} cr</span>
                                                <span>•</span>
                                                <span>{m.speed}</span>
                                            </div>
                                            <div className="model-card-use">{m.recommendedFor}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Video Models */}
                            <div className="router-pillar-card">
                                <div className="pillar-header">
                                    <span className="pillar-badge video-badge">VIDEO</span>
                                    <span className="pillar-sub">Motion & temporal</span>
                                </div>
                                <div className="models-list">
                                    {MODEL_CATALOG.video.map((m) => (
                                        <div
                                            key={m.id}
                                            onClick={() => setSelectedVideoModel(m.id)}
                                            className={`model-card-item ${selectedVideoModel === m.id ? 'selected' : ''}`}
                                        >
                                            <div className="model-card-top">
                                                <span className="model-name">{m.name}</span>
                                                <span className="model-score">★ {m.quality}</span>
                                            </div>
                                            <div className="model-card-specs">
                                                <span>₹{m.costInr} / clip</span>
                                                <span>•</span>
                                                <span>{m.credits} cr</span>
                                                <span>•</span>
                                                <span>{m.speed}</span>
                                            </div>
                                            <div className="model-card-use">{m.recommendedFor}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Audio Models */}
                            <div className="router-pillar-card">
                                <div className="pillar-header">
                                    <span className="pillar-badge audio-badge">AUDIO</span>
                                    <span className="pillar-sub">Voices & score</span>
                                </div>
                                <div className="models-list">
                                    {MODEL_CATALOG.audio.map((m) => (
                                        <div
                                            key={m.id}
                                            onClick={() => setSelectedAudioModel(m.id)}
                                            className={`model-card-item ${selectedAudioModel === m.id ? 'selected' : ''}`}
                                        >
                                            <div className="model-card-top">
                                                <span className="model-name">{m.name}</span>
                                                <span className="model-score">★ {m.quality}</span>
                                            </div>
                                            <div className="model-card-specs">
                                                <span>₹{m.costInr}</span>
                                                <span>•</span>
                                                <span>{m.credits} cr</span>
                                                <span>•</span>
                                                <span>{m.type}</span>
                                            </div>
                                            <div className="model-card-use">{m.recommendedFor}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Expert Settings Panel */}
                    {controlMode === 'expert' && (
                        <div className="expert-settings-tray">
                            <div className="tray-title">
                                <Sliders size={13} />
                                <span>Expert Latent & Diffusion Parameters</span>
                            </div>
                            <div className="expert-grid">
                                <div>
                                    <label>Seed (-1 = Random)</label>
                                    <input
                                        type="number"
                                        value={expertSettings.seed}
                                        onChange={(e) => updateExpertSettings({ seed: parseInt(e.target.value) || -1 })}
                                    />
                                </div>
                                <div>
                                    <label>Sampling Steps</label>
                                    <input
                                        type="number"
                                        value={expertSettings.steps}
                                        onChange={(e) => updateExpertSettings({ steps: parseInt(e.target.value) || 20 })}
                                    />
                                </div>
                                <div>
                                    <label>Guidance (CFG Scale)</label>
                                    <input
                                        type="number"
                                        step="0.5"
                                        value={expertSettings.guidanceScale}
                                        onChange={(e) => updateExpertSettings({ guidanceScale: parseFloat(e.target.value) || 7.0 })}
                                    />
                                </div>
                                <div>
                                    <label>Reference Identity Strength</label>
                                    <input
                                        type="number"
                                        step="0.05"
                                        value={expertSettings.referenceStrength}
                                        onChange={(e) => updateExpertSettings({ referenceStrength: parseFloat(e.target.value) || 0.8 })}
                                    />
                                </div>
                                <div>
                                    <label>Motion Vector Strength</label>
                                    <input
                                        type="number"
                                        value={expertSettings.motionStrength}
                                        onChange={(e) => updateExpertSettings({ motionStrength: parseInt(e.target.value) || 50 })}
                                    />
                                </div>
                                <div>
                                    <label>Target FPS</label>
                                    <select
                                        value={expertSettings.fps}
                                        onChange={(e) => updateExpertSettings({ fps: parseInt(e.target.value) })}
                                    >
                                        <option value={24}>24 FPS (Cinematic standard)</option>
                                        <option value={30}>30 FPS (TV / Web)</option>
                                        <option value={60}>60 FPS (HFR Slow-mo)</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Cost-Aware Generation Box */}
                    <div className="cost-aware-box">
                        <div className="cost-summary-left">
                            <div className="cost-title">
                                <DollarSign size={15} />
                                <span>Estimated Shot Cost Breakdown</span>
                            </div>
                            <div className="cost-breakdown-row">
                                <span className="cost-item">Image Plate: <b>₹{costEstimate.imageCost}</b></span>
                                <span className="cost-sep">•</span>
                                <span className="cost-item">Video Motion: <b>₹{costEstimate.videoCost}</b></span>
                                <span className="cost-sep">•</span>
                                <span className="cost-item">Upscale / 4K: <b>₹{costEstimate.upscaleCost}</b></span>
                                <span className="cost-sep">•</span>
                                <span className="cost-item">Audio / TTS: <b>₹{costEstimate.audioCost}</b></span>
                            </div>
                            <div className="cost-total-display">
                                Total: <span className="inr-total">₹{costEstimate.totalCost}</span>
                                <span className="credits-total">({costEstimate.totalCredits} credits)</span>
                                {byokEnabled && <span className="byok-pill">BYOK: Zero Platform Markup</span>}
                            </div>
                        </div>

                        <div className="cost-actions-right">
                            <div className="takes-selector">
                                <label>Takes:</label>
                                {[1, 3, 5].map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setTakesCount(t)}
                                        className={`take-btn ${takesCount === t ? 'active' : ''}`}
                                    >
                                        {t} Take{t > 1 ? 's' : ''}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={triggerSampleApproval}
                                className="cost-generate-btn"
                            >
                                <Sparkles size={14} />
                                <span>Queue Generation ({takesCount} Take{takesCount > 1 ? 's' : ''})</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB CONTENT 2: AGENT ACTIVITY */}
            {activeSubTab === 'activities' && (
                <div className="router-content-area">
                    <div className="activity-status-list">
                        {agentActivities.map((act) => {
                            const agent = (AGENT_REGISTRY as Record<string, any>)[act.id] || {
                                badge: '🤖',
                                name: act.id,
                                title: 'Sub-system'
                            };
                            return (
                                <div key={act.id} className={`activity-row-item ${act.status}`}>
                                    <div className="activity-agent-left">
                                        <span className="agent-badge-emoji">{agent.badge}</span>
                                        <div>
                                            <div className="agent-name-line">
                                                <b>{agent.name}</b>
                                                <span className="agent-title-sub">{agent.title}</span>
                                            </div>
                                            <p className="agent-activity-msg">{act.message}</p>
                                        </div>
                                    </div>
                                    <div className="activity-agent-right">
                                        {act.status === 'completed' && (
                                            <span className="status-pill completed">
                                                <Check size={11} /> Completed
                                            </span>
                                        )}
                                        {act.status === 'active' && (
                                            <span className="status-pill active">
                                                <Clock size={11} className="spin-icon" /> Executing
                                            </span>
                                        )}
                                        {act.status === 'waiting' && (
                                            <span className="status-pill waiting">
                                                ○ Standby
                                            </span>
                                        )}
                                        {act.status === 'idle' && (
                                            <span className="status-pill idle">
                                                Idle
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB CONTENT 3: APPROVAL GATE */}
            {activeSubTab === 'approval' && (
                <div className="router-content-area">
                    {pendingApproval ? (
                        <div className="approval-card-prompt">
                            <div className="approval-warning-top">
                                <AlertTriangle size={18} className="warn-icon" />
                                <div>
                                    <h4 className="approval-headline">{pendingApproval.title}</h4>
                                    <p className="approval-subdesc">
                                        Agent System requires explicit director approval before executing heavy GPU render tasks.
                                    </p>
                                </div>
                            </div>

                            <div className="approval-details-box">
                                <div className="approval-detail-line">
                                    <span>Task Scope:</span>
                                    <b>{pendingApproval.taskCount} Shot Sequence</b>
                                </div>
                                <div className="approval-detail-line">
                                    <span>Execution Plan:</span>
                                    <span>{pendingApproval.breakdown}</span>
                                </div>
                                <div className="approval-detail-line highlight">
                                    <span>Estimated Cost:</span>
                                    <b className="approval-price">₹{pendingApproval.estimatedInr} ({pendingApproval.estimatedCredits} Credits)</b>
                                </div>
                            </div>

                            <div className="approval-actions-bar">
                                <button
                                    type="button"
                                    onClick={clearPendingApproval}
                                    className="approval-btn reject"
                                >
                                    Reject / Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        clearPendingApproval();
                                        onGenerateWithRouter?.();
                                    }}
                                    className="approval-btn approve"
                                >
                                    <CheckCircle2 size={14} />
                                    <span>Approve & Dispatch Run</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="approval-empty-state">
                            <CheckCircle2 size={32} className="empty-check-icon" />
                            <h5>No Pending Operations</h5>
                            <p>All agent tasks have been approved or completed.</p>
                        </div>
                    )}
                </div>
            )}

            {/* TAB CONTENT 4: PROJECT MEMORY */}
            {activeSubTab === 'memory' && (
                <div className="router-content-area">
                    <div className="memory-info-banner">
                        <Eye size={15} />
                        <span>
                            Project Memory ensures consistent character traits, world physics, and director rules are remembered across 100+ shots.
                        </span>
                    </div>

                    <div className="memory-categories-grid">
                        {/* Story Rules */}
                        <div className="memory-column">
                            <h5 className="memory-col-title">Story & World Rules</h5>
                            <div className="memory-rules-list">
                                {projectMemory.storyRules.map((rule, idx) => (
                                    <div key={idx} className="memory-rule-chip">
                                        <span>{rule}</span>
                                        <button type="button" onClick={() => removeProjectRule('storyRules', idx)}>×</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Character Rules */}
                        <div className="memory-column">
                            <h5 className="memory-col-title">Character Traits</h5>
                            <div className="memory-rules-list">
                                {projectMemory.characterRules.map((rule, idx) => (
                                    <div key={idx} className="memory-rule-chip">
                                        <span>{rule}</span>
                                        <button type="button" onClick={() => removeProjectRule('characterRules', idx)}>×</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Director Preferences */}
                        <div className="memory-column">
                            <h5 className="memory-col-title">Director Style Rules</h5>
                            <div className="memory-rules-list">
                                {projectMemory.directorPreferences.map((rule, idx) => (
                                    <div key={idx} className="memory-rule-chip">
                                        <span>{rule}</span>
                                        <button type="button" onClick={() => removeProjectRule('directorPreferences', idx)}>×</button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Add Memory Rule Form */}
                    <form onSubmit={handleAddRule} className="memory-add-form">
                        <select
                            value={newRuleCategory}
                            onChange={(e) => setNewRuleCategory(e.target.value)}
                            className="rule-category-select"
                        >
                            <option value="storyRules">Story / World Rule</option>
                            <option value="characterRules">Character Trait Rule</option>
                            <option value="directorPreferences">Director Style Rule</option>
                        </select>
                        <input
                            type="text"
                            placeholder="Add persistent rule (e.g. Always preserve rain reflections on asphalt)"
                            value={newRuleText}
                            onChange={(e) => setNewRuleText(e.target.value)}
                            className="rule-text-input"
                        />
                        <button type="submit" className="add-rule-btn">
                            Remember Rule
                        </button>
                    </form>
                </div>
            )}

            {/* TAB CONTENT 5: SELF-HEALING HISTORY */}
            {activeSubTab === 'healing' && (
                <div className="router-content-area">
                    <div className="healing-banner">
                        <RotateCcw size={15} />
                        <div>
                            <b>Neural Quality Sentinel & Automatic Recovery</b>
                            <p>When faces, hands, or motion continuity fail checks, Sceneity heals prompts automatically.</p>
                        </div>
                    </div>

                    <div className="healing-events-list">
                        {healingEvents.map((evt) => (
                            <div key={evt.id} className="healing-card">
                                <div className="healing-card-header">
                                    <span className="healing-shot-tag">{evt.shotNumber}</span>
                                    <span className="healing-time">{evt.timestamp}</span>
                                </div>
                                <div className="healing-body">
                                    <div className="healing-row">
                                        <span className="healing-label">Issue Detected:</span>
                                        <span className="healing-val text-amber">{evt.issue}</span>
                                    </div>
                                    <div className="healing-row">
                                        <span className="healing-label">Self-Healing Action:</span>
                                        <span className="healing-val">{evt.action}</span>
                                    </div>
                                    <div className="healing-row">
                                        <span className="healing-label">Final QC Status:</span>
                                        <span className="healing-val text-green font-bold">{evt.result}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* TAB CONTENT 6: BYOK (BRING YOUR OWN KEY) */}
            {activeSubTab === 'byok' && (
                <div className="router-content-area">
                    <div className="byok-toggle-box">
                        <div>
                            <h5 className="byok-toggle-title">Bring Your Own Key (BYOK)</h5>
                            <p className="byok-toggle-desc">
                                Route API requests directly to your own accounts at OpenAI, Fal, Runway, Kling, or ElevenLabs for 0% platform markup.
                            </p>
                        </div>
                        <label className="byok-switch">
                            <input
                                type="checkbox"
                                checked={byokEnabled}
                                onChange={(e) => setByokEnabled(e.target.checked)}
                            />
                            <span className="slider round" />
                        </label>
                    </div>

                    <div className={`byok-providers-grid ${byokEnabled ? 'enabled' : 'disabled'}`}>
                        {[
                            { key: 'openai', label: 'OpenAI API Key', placeholder: 'sk-proj-...' },
                            { key: 'fal', label: 'Fal AI API Key', placeholder: 'fal_key_...' },
                            { key: 'runway', label: 'Runway Gen-3 API Key', placeholder: 'key_...' },
                            { key: 'kling', label: 'Kling AI Key', placeholder: 'kling_key_...' },
                            { key: 'elevenlabs', label: 'ElevenLabs Voice Key', placeholder: 'xi-api-key...' },
                            { key: 'google', label: 'Google Gemini API Key', placeholder: 'AIzaSy...' }
                        ].map((provider) => (
                            <div key={provider.key} className="byok-field">
                                <label>{provider.label}</label>
                                <input
                                    type="password"
                                    placeholder={provider.placeholder}
                                    value={(apiKeys as Record<string, string>)[provider.key] || ''}
                                    onChange={(e) => setApiKey(provider.key as any, e.target.value)}
                                    disabled={!byokEnabled}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
