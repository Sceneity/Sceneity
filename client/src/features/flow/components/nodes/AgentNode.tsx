import React from 'react';
import { Clapperboard, Brain, Camera, Film, ShieldCheck, CheckCircle2, Wand2, GitBranch, HelpCircle, GitPullRequest, Repeat, GitMerge, Clock, RotateCcw, UserCheck } from 'lucide-react';

export default function AgentNode({ node, config, state, onConfigChange }: any) {
    const isDirector = node.type === 'agent.ai_director';
    const isScreenwriter = node.type === 'agent.screenwriter';
    const isCinematographer = node.type === 'agent.cinematographer';
    const isEditor = node.type === 'agent.editor';
    const isContinuityChecker = node.type === 'agent.continuity_checker';
    const isQualityCheck = node.type === 'agent.quality_check';
    const isPromptOptimizer = node.type === 'agent.prompt_optimizer';
    const isModelRouter = node.type === 'agent.model_router';
    const isCondition = node.type === 'logic.condition';
    const isRouter = node.type === 'logic.router';
    const isLoop = node.type === 'logic.loop';
    const isMerge = node.type === 'logic.merge';
    const isDelay = node.type === 'logic.delay';
    const isRetry = node.type === 'logic.retry';
    const isHumanApproval = node.type === 'logic.human_approval';

    const outputs = state.outputs || {};

    return (
        <div className="flow-node-content-body">
            {/* ─── AI Director Agent ─── */}
            {isDirector && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Clapperboard size={11} className="text-[#106876]" />
                            <span>Director Vision Archetype</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.style || 'Denis Villeneuve Atmospheric'}
                            onChange={(e) => onConfigChange('style', e.target.value)}
                        >
                            <option value="Denis Villeneuve Atmospheric">Denis Villeneuve (Atmospheric & Epic)</option>
                            <option value="Christopher Nolan Kinetic">Christopher Nolan (Kinetic Realism)</option>
                            <option value="Wes Anderson Symmetrical">Wes Anderson (Pastel Symmetry)</option>
                            <option value="Ridley Scott Cyberpunk">Ridley Scott (Industrial Moody)</option>
                            <option value="David Fincher Precision">David Fincher (Clinical Precision)</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Director Goal Directive</label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.goal || 'Maximize tension and visual poetry'}
                            onChange={(e) => onConfigChange('goal', e.target.value)}
                        />
                    </div>
                </>
            )}

            {/* ─── Screenwriter Agent ─── */}
            {isScreenwriter && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Brain size={11} className="text-purple-600" />
                        <span>Script Polish Focus</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.focus || 'Subtext and naturalistic dialogue'}
                        onChange={(e) => onConfigChange('focus', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Cinematographer Agent ─── */}
            {isCinematographer && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Camera size={11} className="text-teal-600" />
                        <span>Camera Package & Lenses</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.cameraPackage || 'ARRI Alexa 65 + Cooke Anamorphic'}
                        onChange={(e) => onConfigChange('cameraPackage', e.target.value)}
                    >
                        <option value="ARRI Alexa 65 + Cooke Anamorphic">ARRI Alexa 65 + Cooke Anamorphic</option>
                        <option value="RED V-Raptor 8K VV">RED V-Raptor 8K VV</option>
                        <option value="IMAX 70mm 15-Perf Large Format">IMAX 70mm 15-Perf Large Format</option>
                        <option value="16mm Vintage Bolex Indie">16mm Vintage Bolex Indie</option>
                    </select>
                </div>
            )}

            {/* ─── Editor Agent ─── */}
            {isEditor && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Film size={11} className="text-indigo-600" />
                        <span>Editing Rhythm & Tempo</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.rhythm || 'Fast-paced Kinetic Action'}
                        onChange={(e) => onConfigChange('rhythm', e.target.value)}
                    >
                        <option value="Fast-paced Kinetic Action">Fast-paced Kinetic Action</option>
                        <option value="Rhythmic Music Beat Sync">Rhythmic Music Beat Sync</option>
                        <option value="Measured Dramatic Hold">Measured Dramatic Hold</option>
                    </select>
                </div>
            )}

            {/* ─── Continuity & Quality Checker ─── */}
            {(isContinuityChecker || isQualityCheck) && (
                <>
                    <div className="flow-field-group">
                        <div className="flow-node-slider-header">
                            <span className="flow-field-label">Quality Acceptance Threshold</span>
                            <span className="flow-node-slider-val">{isQualityCheck ? `${config.minScore || 85}%` : `${Math.round((config.threshold || 0.88) * 100)}%`}</span>
                        </div>
                        <input
                            type="range"
                            min="50"
                            max="98"
                            value={isQualityCheck ? (config.minScore || 85) : Math.round((config.threshold || 0.88) * 100)}
                            onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (isQualityCheck) onConfigChange('minScore', val);
                                else onConfigChange('threshold', val / 100);
                            }}
                            className="flow-slider"
                        />
                    </div>
                    {isQualityCheck && (
                        <label className="flow-node-checkbox-row">
                            <input
                                type="checkbox"
                                checked={config.autoRejectHallucinations !== false}
                                onChange={(e) => onConfigChange('autoRejectHallucinations', e.target.checked)}
                                className="flow-node-checkbox"
                            />
                            <span>Auto-reject anatomical artifacts & hallucinations</span>
                        </label>
                    )}
                </>
            )}

            {/* ─── Prompt Optimizer ─── */}
            {isPromptOptimizer && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Wand2 size={11} className="text-amber-500" />
                        <span>Target Model Engine</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.targetEngine || 'Flux & Midjourney v6'}
                        onChange={(e) => onConfigChange('targetEngine', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Model Router ─── */}
            {isModelRouter && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <GitBranch size={11} className="text-cyan-600" />
                        <span>Routing Strategy</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.strategy || 'Cost-Quality Pareto Optimal'}
                        onChange={(e) => onConfigChange('strategy', e.target.value)}
                    >
                        <option value="Cost-Quality Pareto Optimal">Cost-Quality Pareto Optimal</option>
                        <option value="Maximum Quality (Pro Models)">Maximum Quality (Pro Models)</option>
                        <option value="Fastest Latency (Turbo Models)">Fastest Latency (Turbo Models)</option>
                    </select>
                </div>
            )}

            {/* ─── Condition (If/Else) ─── */}
            {isCondition && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <HelpCircle size={11} className="text-rose-600" />
                            <span>Operator</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.operator || 'is_not_empty'}
                            onChange={(e) => onConfigChange('operator', e.target.value)}
                        >
                            <option value="is_not_empty">Is Not Empty</option>
                            <option value="is_empty">Is Empty</option>
                            <option value="equals">Equals (==)</option>
                            <option value="not_equals">Not Equals (!=)</option>
                            <option value="contains">Contains Substring</option>
                        </select>
                    </div>

                    {['equals', 'not_equals', 'contains'].includes(config.operator) && (
                        <div className="flow-field-group">
                            <label className="flow-field-label">Comparison Value</label>
                            <input
                                type="text"
                                className="flow-input"
                                value={config.operand || ''}
                                placeholder="Target value..."
                                onChange={(e) => onConfigChange('operand', e.target.value)}
                            />
                        </div>
                    )}
                </>
            )}

            {/* ─── Router (Switch) ─── */}
            {isRouter && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <GitPullRequest size={11} className="text-indigo-600" />
                        <span>Active Branch</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.route || 'routeA'}
                        onChange={(e) => onConfigChange('route', e.target.value)}
                    >
                        <option value="routeA">Branch A (Top)</option>
                        <option value="routeB">Branch B (Middle)</option>
                        <option value="routeC">Branch C (Bottom)</option>
                    </select>
                </div>
            )}

            {/* ─── Loop ─── */}
            {isLoop && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Repeat size={11} className="text-emerald-600" />
                        <span>Iterations</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        max="20"
                        className="flow-input"
                        value={config.iterations || 3}
                        onChange={(e) => onConfigChange('iterations', parseInt(e.target.value, 10))}
                    />
                </div>
            )}

            {/* ─── Merge ─── */}
            {isMerge && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <GitMerge size={11} className="text-cyan-600" />
                        <span>Separator String</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.separator || '\\n'}
                        onChange={(e) => onConfigChange('separator', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Delay ─── */}
            {isDelay && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Clock size={11} className="text-amber-600" />
                        <span>Seconds to Pause</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        max="60"
                        className="flow-input"
                        value={config.seconds || 2}
                        onChange={(e) => onConfigChange('seconds', parseInt(e.target.value, 10))}
                    />
                </div>
            )}

            {/* ─── Retry ─── */}
            {isRetry && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <RotateCcw size={11} className="text-rose-600" />
                        <span>Max Retries</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        max="5"
                        className="flow-input"
                        value={config.maxRetries || 3}
                        onChange={(e) => onConfigChange('maxRetries', parseInt(e.target.value, 10))}
                    />
                </div>
            )}

            {/* ─── Human Approval ─── */}
            {isHumanApproval && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <UserCheck size={11} className="text-[#106876]" />
                        <span>Review Prompt</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.promptMessage || 'Please inspect candidate before continuing.'}
                        onChange={(e) => onConfigChange('promptMessage', e.target.value)}
                    />
                </div>
            )}
        </div>
    );
}
