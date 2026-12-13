import React, { useState } from 'react';
import { X, Sparkles, FileText, Wand2, Loader2, Check } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './ScriptBreakdownDialog.css';

export default function ScriptBreakdownDialog({ storyboardId, isOpen, onClose, onBreakdownComplete }: any) {
    const [mode, setMode] = useState('script'); // 'script' | 'generate'
    const [scriptText, setScriptText] = useState('');
    const [premise, setPremise] = useState('');
    const [genre, setGenre] = useState('Sci-Fi');
    const [tone, setTone] = useState('Cinematic');
    const [isLoading, setIsLoading] = useState(false);
    const [generatedStory, setGeneratedStory] = useState<any>(null);

    if (!isOpen) return null;

    const handleBreakdownScript = async (textToBreakdown?: any) => {
        const text = textToBreakdown || scriptText;
        if (!text.trim()) {
            toast.warn('Please enter script or story text first');
            return;
        }

        setIsLoading(true);
        try {
            const res = await storyboardApi.breakdownScript(storyboardId, {
                scriptText: text.trim(),
                script: text.trim()
            });

            const createdScenes = res.data?.data || [];
            toast.success(`Successfully generated ${createdScenes.length} scenes with shots!`);
            onBreakdownComplete?.();
            onClose();
        } catch (err: any) {
            console.error('Failed to breakdown script:', err);
            toast.error(err.response?.data?.error || 'Script breakdown failed. Check server logs.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateStory = async () => {
        if (!premise.trim()) {
            toast.warn('Please describe your story premise');
            return;
        }

        setIsLoading(true);
        try {
            const res = await storyboardApi.generateStory({
                premise: premise.trim(),
                genre,
                tone
            });
            const story = res.data?.data;
            setGeneratedStory(story);
            toast.success('Story structure synthesized!');
        } catch (err) {
            console.error('Failed to generate story:', err);
            toast.error('Failed to synthesize story from premise.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="breakdown-dialog-overlay">
            <div className="breakdown-dialog-modal">
                {/* Header */}
                <div className="breakdown-dialog-header">
                    <div className="breakdown-header-left">
                        <div className="breakdown-header-icon">
                            <Sparkles size={18} />
                        </div>
                        <div>
                            <h2 className="breakdown-header-title">AI Script Breakdown & Story Engine</h2>
                            <p className="breakdown-header-desc">
                                Automatically extract scenes, shots, camera moves, and lighting from your narrative.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="breakdown-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="breakdown-tabs">
                    <button
                        type="button"
                        onClick={() => { setMode('script'); setGeneratedStory(null); }}
                        className={`breakdown-tab-btn ${mode === 'script' ? 'active' : ''}`}
                    >
                        <FileText size={14} />
                        <span>Screenplay / Scene Text</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('generate')}
                        className={`breakdown-tab-btn ${mode === 'generate' ? 'active' : ''}`}
                    >
                        <Wand2 size={14} />
                        <span>Premise to Storyboard</span>
                    </button>
                </div>

                {/* Body Content */}
                <div className="breakdown-dialog-body">
                    {mode === 'script' ? (
                        <div>
                            <label className="breakdown-label">
                                Paste screenplay scene or narrative description:
                            </label>
                            <textarea
                                rows={10}
                                value={scriptText}
                                onChange={(e) => setScriptText(e.target.value)}
                                placeholder="EXT. NEO-TOKYO ROOFTOP - NIGHT&#10;&#10;Rain hammers against the solar glass panels. KAI (30s) crouches beneath the air vent, holding a cracked plasma datapad. In the neon haze below, surveillance drones circle like mechanical vultures.&#10;&#10;KAI&#10;They're cutting off the grid. We have three minutes."
                                className="breakdown-textarea"
                            />
                            <p className="breakdown-helper-text">
                                The AI director will parse sluglines, detect environment and time-of-day, and generate optimal shot composition (wide establishing, reaction close-up, dolly motion).
                            </p>
                        </div>
                    ) : (
                        <div>
                            {!generatedStory ? (
                                <>
                                    <div className="breakdown-grid-dual">
                                        <div>
                                            <label className="breakdown-label">Genre</label>
                                            <select
                                                value={genre}
                                                onChange={(e) => setGenre(e.target.value)}
                                                className="breakdown-select"
                                            >
                                                <option value="Sci-Fi">Sci-Fi / Cyberpunk</option>
                                                <option value="Action">Action / Thriller</option>
                                                <option value="Drama">Drama / Character</option>
                                                <option value="Horror">Psychological Horror</option>
                                                <option value="Fantasy">Dark Fantasy</option>
                                                <option value="Comedy">Comedy</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="breakdown-label">Tone & Aesthetic</label>
                                            <select
                                                value={tone}
                                                onChange={(e) => setTone(e.target.value)}
                                                className="breakdown-select"
                                            >
                                                <option value="Cinematic">Cinematic 35mm</option>
                                                <option value="Moody & Gritty">Moody & Gritty</option>
                                                <option value="High Energy">High Energy Commercial</option>
                                                <option value="Ethereal">Ethereal & Surreal</option>
                                                <option value="Documentary">Raw Documentary</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="breakdown-label">Logline / Premise Concept</label>
                                        <textarea
                                            rows={5}
                                            value={premise}
                                            onChange={(e) => setPremise(e.target.value)}
                                            placeholder="A cybernetic detective tracks an elusive rogue synthetic through an underwater megacity, only to discover the AI holds the memories of his lost daughter..."
                                            className="breakdown-textarea"
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="breakdown-story-card">
                                    <div className="breakdown-story-header">
                                        <span className="breakdown-story-title">{generatedStory.logline}</span>
                                        <span className="breakdown-story-badge">
                                            {generatedStory.genre} • {generatedStory.tone}
                                        </span>
                                    </div>
                                    <p className="breakdown-story-synopsis">
                                        {generatedStory.synopsis}
                                    </p>

                                    <div>
                                        <h4 className="breakdown-beats-title">Key Dramatic Beats:</h4>
                                        <div className="breakdown-beats-grid">
                                            {(generatedStory.acts || []).map((act: any, i: any) => (
                                                <div key={i} className="breakdown-beat-card">
                                                    <span className="breakdown-beat-title">{act.title}</span>
                                                    <p className="breakdown-beat-desc">{act.description}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setGeneratedStory(null)}
                                        className="breakdown-edit-premise-btn"
                                    >
                                        ← Edit Premise
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="breakdown-dialog-footer">
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="breakdown-cancel-btn"
                    >
                        Cancel
                    </button>

                    {mode === 'script' ? (
                        <button
                            onClick={() => handleBreakdownScript()}
                            disabled={isLoading || !scriptText.trim()}
                            className="breakdown-submit-btn"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>Directing Scenes & Shots...</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles size={14} />
                                    <span>Break Down to Storyboard</span>
                                </>
                            )}
                        </button>
                    ) : !generatedStory ? (
                        <button
                            onClick={handleGenerateStory}
                            disabled={isLoading || !premise.trim()}
                            className="breakdown-submit-btn"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>Synthesizing Story Beats...</span>
                                </>
                            ) : (
                                <>
                                    <Wand2 size={14} />
                                    <span>Synthesize Story</span>
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            onClick={() => handleBreakdownScript(generatedStory.synopsis || generatedStory.logline)}
                            disabled={isLoading}
                            className="breakdown-submit-btn"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    <span>Directing Storyboard...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={14} />
                                    <span>Break Down Synthesized Story</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
