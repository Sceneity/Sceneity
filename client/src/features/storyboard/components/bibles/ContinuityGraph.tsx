import React, { useState } from 'react';
import {
    GitFork,
    Check,
    AlertTriangle,
    Sparkles,
    Shirt,
    ArrowDown,
    Wand2,
    RefreshCw,
    Film,
    User
} from 'lucide-react';
import { toast } from 'react-toastify';
import './ContinuityGraph.css';

export default function ContinuityGraph({
    storyboard,
    scenes = [],
    onUpdateShot
}: any) {
    const [selectedChar, setSelectedChar] = useState('Alex Morgan');

    // Live or simulated continuity graph nodes across scenes
    const [graphNodes, setGraphNodes] = useState<any[]>([
        {
            sceneNum: '01',
            sceneTitle: 'Office Entry',
            shotRange: 'Shots 01–04',
            item: 'Black Wool Trench Coat',
            status: 'pass',
            note: 'Consistent deep black wool fabric and storm collar'
        },
        {
            sceneNum: '02',
            sceneTitle: 'Desk Investigation',
            shotRange: 'Shots 05–08',
            item: 'Black Wool Trench Coat',
            status: 'pass',
            note: 'Lighting low-key, fabric and collar details verified'
        },
        {
            sceneNum: '03',
            sceneTitle: 'Door Confrontation',
            shotRange: 'Shots 09–12',
            item: 'Black Wool Trench Coat (Wet)',
            status: 'pass',
            note: 'Rain-soaked sheen tracked accurately'
        },
        {
            sceneNum: '04',
            sceneTitle: 'Alleyway Pursuit',
            shotRange: 'Shot 13',
            item: 'Brown Leather Bomber Jacket',
            status: 'error',
            note: 'Continuity Drift: Model generated brown bomber jacket instead of black trench coat!',
            shotId: 'shot_13_err',
            canFix: true
        }
    ]);

    const handleFixShot = (nodeIdx: any) => {
        setGraphNodes((prev) =>
            prev.map((n, i) => {
                if (i === nodeIdx) {
                    return {
                        ...n,
                        item: 'Black Wool Trench Coat (Corrected)',
                        status: 'pass',
                        note: 'Fixed by AI: Regrafted prompt with character wardrobe seed',
                        canFix: false
                    };
                }
                return n;
            })
        );
        toast.success('✨ Shot 13 prompt updated to lock black trench coat wardrobe!');
    };

    return (
        <div className="continuity-graph-container">
            <div className="continuity-graph-header">
                <div>
                    <h3 className="graph-title">Character & Wardrobe Continuity Graph</h3>
                    <p className="graph-subtitle">
                        Tracks assets and costume states across sequential scenes to catch and auto-repair AI character drift.
                    </p>
                </div>

                <div className="char-select-wrap">
                    <User size={13} style={{ color: '#0284c7' }} />
                    <span className="char-name-label">{selectedChar}</span>
                </div>
            </div>

            {/* Tree Root */}
            <div className="graph-tree-root">
                <div className="root-node-box">
                    <User size={16} style={{ color: '#0284c7' }} />
                    <span className="root-name">{selectedChar}</span>
                    <span className="root-asset-badge">Locked Costume: Black Trench Coat</span>
                </div>
            </div>

            <div className="graph-tree-stem">
                <div className="stem-vertical-line" />
            </div>

            {/* Branching Across Scenes */}
            <div className="graph-scenes-branches-row">
                {graphNodes.map((node, idx) => (
                    <div key={idx} className="scene-branch-column">
                        <div className="branch-arrow-down">
                            <ArrowDown size={14} />
                        </div>

                        {/* Scene Header Node */}
                        <div className="scene-header-node">
                            <Film size={11} style={{ color: '#64748b' }} />
                            <span>Scene {node.sceneNum}</span>
                        </div>

                        <div className="branch-connector-line" />

                        {/* Asset State Card */}
                        <div className={`asset-state-card ${node.status}`}>
                            <div className="state-card-top">
                                <Shirt size={13} style={{ color: node.status === 'pass' ? '#10b981' : '#ef4444' }} />
                                <span className="state-item-name">{node.item}</span>
                                {node.status === 'pass' ? (
                                    <span className="status-badge pass"><Check size={10} /></span>
                                ) : (
                                    <span className="status-badge error"><AlertTriangle size={10} /></span>
                                )}
                            </div>

                            <span className="state-shot-range">{node.shotRange}</span>
                            <p className="state-note-text">{node.note}</p>

                            {node.canFix && (
                                <button
                                    type="button"
                                    onClick={() => handleFixShot(idx)}
                                    className="btn-fix-shot-drift"
                                >
                                    <Wand2 size={11} />
                                    <span>Fix Shot Wardrobe</span>
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
