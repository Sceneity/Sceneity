import React, { useState } from 'react';
import {
    Sparkles,
    Send,
    Palette,
    Type,
    Music,
    ShieldCheck,
    CheckCheck,
    Wand2,
    Scissors,
    Clock,
    Zap
} from 'lucide-react';

export default function TimelineAIBar({
    onGenerateRoughCut,
    onExecuteAiCommand,
    onMatchAllShots,
    onGenerateAutoCaptions,
    onBeatSync,
    onRunFinalQc,
    isProcessing = false
}: any) {
    const [commandText, setCommandText] = useState('');

    const SUGGESTION_CHIPS = [
        'Shorten pauses & tighten cuts',
        'Make this scene more suspenseful',
        'Cut the first 3 seconds',
        'Sync cuts to background music beats',
        'Match all shots color temperature',
        'Add cinematic noir subtitles'
    ];

    const handleSubmit = (e: any) => {
        e.preventDefault();
        const trimmed = commandText.trim();
        if (!trimmed) return;
        onExecuteAiCommand?.(trimmed);
        setCommandText('');
    };

    const handleChipClick = (chip: any) => {
        setCommandText(chip);
        onExecuteAiCommand?.(chip);
    };

    return (
        <section className="timeline-ai-bar">
            {/* Primary Action Buttons Bar */}
            <div className="ai-bar-top-row">
                <div className="ai-bar-primary-actions">
                    <button
                        type="button"
                        onClick={onGenerateRoughCut}
                        className="btn-ai-rough-cut"
                        title="AI selects best takes, orders clips, synchronizes audio & builds full rough cut"
                        disabled={isProcessing}
                    >
                        <Sparkles size={13} />
                        <span>✨ Generate AI Rough Cut</span>
                    </button>

                    <button
                        type="button"
                        onClick={onMatchAllShots}
                        className="btn-ai-tool-action"
                        title="Automatically adjust color grade across all generated clips for consistent visual lighting"
                    >
                        <Palette size={12} />
                        <span>Match All Shots (Color)</span>
                    </button>

                    <button
                        type="button"
                        onClick={onGenerateAutoCaptions}
                        className="btn-ai-tool-action"
                        title="Generate word-level timing subtitles on C1 track"
                    >
                        <Type size={12} />
                        <span>Auto Captions</span>
                    </button>

                    <button
                        type="button"
                        onClick={onBeatSync}
                        className="btn-ai-tool-action"
                        title="Align video cuts to music rhythm and BPM transients"
                    >
                        <Music size={12} />
                        <span>Beat Sync</span>
                    </button>

                    <button
                        type="button"
                        onClick={onRunFinalQc}
                        className="btn-ai-tool-action qc"
                        title="Run final continuity & technical broadcast QA check"
                    >
                        <ShieldCheck size={12} />
                        <span>Continuity QC</span>
                    </button>
                </div>
            </div>

            {/* Natural Language AI Editing Command Bar */}
            <form className="ai-bar-command-form" onSubmit={handleSubmit}>
                <div className="command-input-wrap">
                    <Wand2 size={13} className="command-input-icon" />
                    <input
                        type="text"
                        value={commandText}
                        onChange={(e) => setCommandText(e.target.value)}
                        placeholder="Type natural AI editing command (e.g. 'Make this scene more suspenseful', 'Cut first 3s', 'Sync to music')..."
                        className="command-input"
                    />
                    <button
                        type="submit"
                        disabled={!commandText.trim() || isProcessing}
                        className="command-submit-btn"
                        title="Send AI Command"
                    >
                        <Send size={11} />
                        <span>Apply AI</span>
                    </button>
                </div>

                {/* Suggestion Chips */}
                <div className="command-chips-row">
                    <span className="chips-label">Suggestions:</span>
                    {SUGGESTION_CHIPS.map((chip, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => handleChipClick(chip)}
                            className="command-chip-btn"
                        >
                            {chip}
                        </button>
                    ))}
                </div>
            </form>
        </section>
    );
}
