import React from 'react';
import { Film, FileCode, Layers, Wand2, UserCheck, Compass, ShieldCheck, ListFilter, Clapperboard } from 'lucide-react';

export default function StoryFilmNode({ node, config, state, onConfigChange }: any) {
    const isIdea = node.type === 'story.idea_to_story';
    const isScreenplay = node.type === 'story.story_to_screenplay';
    const isScenes = node.type === 'story.screenplay_to_scenes';
    const isShots = node.type === 'story.scene_to_shots';
    const isShotPrompt = node.type === 'story.shot_to_prompt';
    const isCharBible = node.type === 'story.character_bible';
    const isLocBible = node.type === 'story.location_bible';
    const isPropBible = node.type === 'story.prop_bible';
    const isContinuity = node.type === 'story.continuity_rules';
    const isShotList = node.type === 'story.shot_list';
    const isStoryboard = node.type === 'story.storyboard_generator';
    const isSceneGen = node.type === 'story.scene_generation';

    return (
        <div className="flow-node-content-body">
            {/* ─── Idea to Story ─── */}
            {isIdea && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Wand2 size={11} className="text-amber-500" />
                            <span>Narrative Structure</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.structure || '3-Act Hero Journey'}
                            onChange={(e) => onConfigChange('structure', e.target.value)}
                        >
                            <option value="3-Act Hero Journey">3-Act Hero Journey</option>
                            <option value="Save The Cat Beat Sheet">Save The Cat Beat Sheet</option>
                            <option value="Non-Linear Pulp Mystery">Non-Linear Pulp Mystery</option>
                            <option value="5-Act Shakespearean Tragedy">5-Act Shakespearean Tragedy</option>
                        </select>
                    </div>

                    <div className="flow-field-group">
                        <label className="flow-field-label">Genre & Tone</label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.tone || 'Cinematic Thriller'}
                            placeholder="e.g. Gritty Cyberpunk Neo-Noir, Epic Sci-Fi"
                            onChange={(e) => onConfigChange('tone', e.target.value)}
                        />
                    </div>
                </>
            )}

            {/* ─── Story to Screenplay ─── */}
            {isScreenplay && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <FileCode size={11} className="text-sky-500" />
                            <span>Screenplay Format</span>
                        </label>
                        <select
                            className="flow-select"
                            value={config.format || 'Fountain / Industry Standard'}
                            onChange={(e) => onConfigChange('format', e.target.value)}
                        >
                            <option value="Fountain / Industry Standard">Fountain / Industry Standard</option>
                            <option value="AV Two-Column Commercial">AV Two-Column Commercial</option>
                            <option value="Interactive Branching Script">Interactive Branching Script</option>
                        </select>
                    </div>
                    <div className="flow-field-group">
                        <label className="flow-field-label">Estimated Target Length</label>
                        <select
                            className="flow-select"
                            value={config.pagesEstimate || 3}
                            onChange={(e) => onConfigChange('pagesEstimate', parseInt(e.target.value, 10))}
                        >
                            <option value={1}>1 Page (60s Commercial)</option>
                            <option value={3}>3 Pages (Short Scene)</option>
                            <option value={10}>10 Pages (Short Film)</option>
                        </select>
                    </div>
                </>
            )}

            {/* ─── Screenplay to Scenes ─── */}
            {isScenes && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Layers size={11} className="text-emerald-500" />
                        <span>Scene Breakdown Mode</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.granularity || 'Full Scenes with Sluglines'}
                        onChange={(e) => onConfigChange('granularity', e.target.value)}
                    >
                        <option value="Full Scenes with Sluglines">Full Scenes with Sluglines</option>
                        <option value="Key Dramatic Beats Only">Key Dramatic Beats Only</option>
                    </select>
                </div>
            )}

            {/* ─── Scene to Shots ─── */}
            {isShots && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Film size={11} className="text-violet-500" />
                            <span>Coverage Shots per Scene</span>
                        </label>
                        <input
                            type="number"
                            min="2"
                            max="12"
                            className="flow-input"
                            value={config.shotCount || 5}
                            onChange={(e) => onConfigChange('shotCount', parseInt(e.target.value, 10))}
                        />
                    </div>
                    <div className="flow-field-group">
                        <label className="flow-field-label">Cinematic Pacing</label>
                        <select
                            className="flow-select"
                            value={config.pacing || 'Dynamic Cinematic'}
                            onChange={(e) => onConfigChange('pacing', e.target.value)}
                        >
                            <option value="Dynamic Cinematic">Dynamic Cinematic</option>
                            <option value="Contemplative Slow Cinema">Contemplative Slow Cinema</option>
                            <option value="Rapid Action Kinetic">Rapid Action Kinetic</option>
                        </select>
                    </div>
                </>
            )}

            {/* ─── Shot to Prompt ─── */}
            {isShotPrompt && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Wand2 size={11} className="text-teal-500" />
                        <span>Target Model Engine</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.targetModel || 'Flux / Veo 3.1'}
                        onChange={(e) => onConfigChange('targetModel', e.target.value)}
                    >
                        <option value="Flux / Veo 3.1">Flux 2 Pro / Veo 3.1</option>
                        <option value="Midjourney v6 Photoreal">Midjourney v6 Photoreal</option>
                        <option value="Runway Gen-3 Alpha">Runway Gen-3 Alpha</option>
                        <option value="Kling 1.5 Pro">Kling 1.5 Pro</option>
                    </select>
                </div>
            )}

            {/* ─── Character Bible ─── */}
            {isCharBible && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <UserCheck size={11} className="text-rose-500" />
                        <span>Cast Members</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.castMembers || 'Protagonist, Antagonist, Supporting'}
                        placeholder="e.g. Maya (Detective), Kael (Android)"
                        onChange={(e) => onConfigChange('castMembers', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Location Bible ─── */}
            {isLocBible && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Compass size={11} className="text-cyan-500" />
                        <span>Primary Story Location</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.locationName || 'Neo Tokyo Rooftop Sanctuary'}
                        onChange={(e) => onConfigChange('locationName', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Prop Bible ─── */}
            {isPropBible && (
                <div className="flow-field-group">
                    <label className="flow-field-label">Key Hero Prop / Artifact</label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.propName || 'Neural Cyberdeck Implant'}
                        onChange={(e) => onConfigChange('propName', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Continuity Rules ─── */}
            {isContinuity && (
                <div className="flow-field-group">
                    <label className="flow-node-checkbox-row">
                        <input
                            type="checkbox"
                            checked={config.enforceCostume !== false}
                            onChange={(e) => onConfigChange('enforceCostume', e.target.checked)}
                            className="flow-node-checkbox"
                        />
                        <span>Enforce Costume & Wardrobe Uniformity</span>
                    </label>
                    <label className="flow-node-checkbox-row">
                        <input
                            type="checkbox"
                            checked={config.enforceEyelineMatch !== false}
                            onChange={(e) => onConfigChange('enforceEyelineMatch', e.target.checked)}
                            className="flow-node-checkbox"
                        />
                        <span>Enforce 180° Axis Eyeline Matching</span>
                    </label>
                    <label className="flow-node-checkbox-row">
                        <input
                            type="checkbox"
                            checked={config.enforceLightingPalette !== false}
                            onChange={(e) => onConfigChange('enforceLightingPalette', e.target.checked)}
                            className="flow-node-checkbox"
                        />
                        <span>Lock Key-Light Direction Across Shots</span>
                    </label>
                </div>
            )}

            {/* ─── Shot List & Storyboard ─── */}
            {(isShotList || isStoryboard || isSceneGen) && (
                <div className="flow-node-info-box">
                    <Clapperboard size={14} className="text-[#106876]" />
                    <span>Production Ready: Orchestrates sequential shot parameters and timeline delivery for final video rendering.</span>
                </div>
            )}
        </div>
    );
}
