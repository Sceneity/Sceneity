import React from 'react';
import BaseNode from './BaseNode';
import InputNode from './InputNode';
import AINode from './AINode';
import ProcessingNode from './ProcessingNode';
import LogicNode from './LogicNode';
import OutputNode from './OutputNode';
import CompositionNode from './CompositionNode';
import CreativeControlNode from './CreativeControlNode';
import StoryFilmNode from './StoryFilmNode';
import AgentNode from './AgentNode';
import { useFlowStore } from '../../state/useFlowStore';
import { NODE_REGISTRY } from '../../types/nodeTypes';
import './FlowNodeContentBody.css';

export default function NodeRenderer({ node, onStartConnect }: any) {
    const { updateNodeConfig, nodeStates } = useFlowStore();
    const state = nodeStates[node.id] || {};
    const config = node.config || {};
    const def: Record<string, any> = NODE_REGISTRY[node.type] || {};

    const handleConfigChange = (key: any, val: any) => {
        updateNodeConfig(node.id, { [key]: val });
    };

    const isComposition = node.type === 'output.send_to_project' || node.type === 'composition' || node.type === 'timeline_output';
    const category = def.category || (node.type.startsWith('creative.') ? 'creative' : node.type.startsWith('story.') ? 'story' : node.type.startsWith('agent.') ? 'agent' : (node.type.startsWith('image.') || node.type.startsWith('video.') || node.type.startsWith('audio.') ? 'processing' : 'input'));

    return (
        <BaseNode node={node} onStartConnect={onStartConnect}>
            {isComposition ? (
                <CompositionNode
                    node={node}
                    config={config}
                    state={state}
                    onConfigChange={handleConfigChange}
                />
            ) : (
                <>
                    {category === 'input' && (
                        <InputNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {category === 'ai' && (
                        <AINode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {category === 'processing' && (
                        <ProcessingNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {category === 'creative' && (
                        <CreativeControlNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {category === 'story' && (
                        <StoryFilmNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {(category === 'agent' || category === 'logic') && (
                        <AgentNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}

                    {category === 'output' && (
                        <OutputNode
                            node={node}
                            config={config}
                            state={state}
                            onConfigChange={handleConfigChange}
                        />
                    )}
                </>
            )}
        </BaseNode>
    );
}
