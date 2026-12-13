import React from 'react';
import { HelpCircle, GitPullRequest, Repeat, GitMerge, Clock } from 'lucide-react';

export default function LogicNode({ node, config, state, onConfigChange }: any) {
    const isCondition = node.type === 'logic.condition';
    const isRouter = node.type === 'logic.router';
    const isLoop = node.type === 'logic.loop';
    const isMerge = node.type === 'logic.merge';
    const isDelay = node.type === 'logic.delay';

    const outputs = state.outputs || {};

    return (
        <div className="flow-node-content-body">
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
                            <option value="greater_than">Greater Than (&gt;)</option>
                            <option value="less_than">Less Than (&lt;)</option>
                        </select>
                    </div>

                    {['equals', 'not_equals', 'contains', 'greater_than', 'less_than'].includes(config.operator) && (
                        <div className="flow-field-group">
                            <label className="flow-field-label">Comparison Value</label>
                            <input
                                type="text"
                                className="flow-input"
                                value={config.operand || ''}
                                placeholder="Target value to compare..."
                                onChange={(e) => onConfigChange('operand', e.target.value)}
                            />
                        </div>
                    )}

                    {outputs.condition !== undefined && (
                        <div className={`flow-node-status-banner ${outputs.condition ? 'success' : 'danger'}`}>
                            Evaluated: {outputs.condition ? 'TRUE (Active)' : 'FALSE (Inactive)'}
                        </div>
                    )}
                </>
            )}

            {/* ─── Router (Switch) ─── */}
            {isRouter && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <GitPullRequest size={11} className="text-[#106876]" />
                        <span>Active Target Route</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.route || 'routeA'}
                        onChange={(e) => onConfigChange('route', e.target.value)}
                    >
                        <option value="routeA">Branch A</option>
                        <option value="routeB">Branch B</option>
                        <option value="routeC">Branch C</option>
                    </select>
                </div>
            )}

            {/* ─── Loop (Iterate) ─── */}
            {isLoop && (
                <div className="flow-field-group">
                    <div className="flow-node-slider-header">
                        <span className="flow-field-label">
                            <Repeat size={11} className="text-[#106876]" />
                            <span>Iterations</span>
                        </span>
                        <span className="flow-node-slider-val">{config.iterations || 3}x</span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max="10"
                        value={config.iterations || 3}
                        onChange={(e) => onConfigChange('iterations', parseInt(e.target.value))}
                        className="flow-slider"
                    />
                </div>
            )}

            {/* ─── Merge ─── */}
            {isMerge && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <GitMerge size={11} className="text-[#106876]" />
                        <span>Join Delimiter</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.separator || '\n'}
                        onChange={(e) => onConfigChange('separator', e.target.value)}
                    >
                        <option value="\n">Newlines (\n)</option>
                        <option value=" ">Space (&quot; &quot;)</option>
                        <option value=", ">Comma Separated (,)</option>
                        <option value=" - ">Dash Bullet ( - )</option>
                    </select>
                </div>
            )}

            {/* ─── Delay ─── */}
            {isDelay && (
                <div className="flow-field-group">
                    <div className="flow-node-slider-header">
                        <span className="flow-field-label">
                            <Clock size={11} className="text-[#106876]" />
                            <span>Delay Interval</span>
                        </span>
                        <span className="flow-node-slider-val">{config.seconds || 2}s</span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max="10"
                        value={config.seconds || 2}
                        onChange={(e) => onConfigChange('seconds', parseInt(e.target.value))}
                        className="flow-slider"
                    />
                </div>
            )}
        </div>
    );
}
