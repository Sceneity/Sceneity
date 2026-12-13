import { useState } from 'react';
import { X, Subtitles, Sparkles, Loader2, Play, Check, Type, Smile, Layers } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateAutoCaptionsApi } from '../services/editorApi';
import './AutoCaptionsPanel.css';

const CAPTION_STYLES = [
    {
        id: 'capcut',
        name: 'CapCut / Pop',
        description: 'Bold yellow with heavy black stroke & word bounce',
        preview: 'VIRAL POP',
        color: '#FACC15',
        strokeColor: '#000000',
        strokeWidth: 4,
        backgroundColor: 'transparent',
        fontSize: 36,
        fontWeight: '900',
        fontFamily: 'Impact, Arial Black, sans-serif',
        animation: 'bounce',
    },
    {
        id: 'karaoke',
        name: 'Karaoke Glow',
        description: 'Cyan/Purple gradient with active word glow',
        preview: 'KARAOKE GLOW',
        color: '#38BDF8',
        strokeColor: '#0F172A',
        strokeWidth: 2,
        backgroundColor: 'transparent',
        fontSize: 32,
        fontWeight: '800',
        fontFamily: 'Inter, sans-serif',
        animation: 'karaoke',
    },
    {
        id: 'cinematic',
        name: 'Cinematic Clean',
        description: 'Elegant white proportional font with soft shadow',
        preview: 'Cinematic Subtitle',
        color: '#FFFFFF',
        strokeColor: 'transparent',
        strokeWidth: 0,
        backgroundColor: 'transparent',
        fontSize: 26,
        fontWeight: '600',
        fontFamily: 'Inter, sans-serif',
        animation: 'fade',
    },
    {
        id: 'neon',
        name: 'Neon Cyberpunk',
        description: 'Electric neon green glow with high contrast',
        preview: 'CYBERPUNK 2077',
        color: '#22C55E',
        strokeColor: '#022C22',
        strokeWidth: 3,
        backgroundColor: 'transparent',
        fontSize: 30,
        fontWeight: '800',
        fontFamily: 'Courier New, monospace',
        animation: 'bounce',
    },
    {
        id: 'box',
        name: 'Retro Dark Badge',
        description: 'White text on solid rounded black badge',
        preview: 'RETRO BADGE',
        color: '#FFFFFF',
        strokeColor: 'transparent',
        strokeWidth: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        fontSize: 26,
        fontWeight: '700',
        fontFamily: 'Inter, sans-serif',
        animation: 'fade',
    },
];

const LANGUAGES = [
    { code: 'en', name: 'English (US/UK)' },
    { code: 'es', name: 'Spanish (Español)' },
    { code: 'fr', name: 'French (Français)' },
    { code: 'de', name: 'German (Deutsch)' },
    { code: 'hi', name: 'Hindi (हिंदी)' },
    { code: 'ja', name: 'Japanese (日本語)' },
    { code: 'zh', name: 'Chinese (中文)' },
    { code: 'pt', name: 'Portuguese (Português)' },
    { code: 'it', name: 'Italian (Italiano)' },
    { code: 'ar', name: 'Arabic (العربية)' },
];

export default function AutoCaptionsPanel({ onClose }: any) {
    const showToast = useVideoEditorStore((state) => state.showToast);
    const clips = useVideoEditorStore((state) => state.project?.clips || []);
    const addClip = useVideoEditorStore((state) => state.addClip);

    const [sourceMode, setSourceMode] = useState('timeline'); // 'timeline' | 'custom'
    const [customScript, setCustomScript] = useState('');
    const [selectedStyle, setSelectedStyle] = useState('capcut');
    const [selectedLang, setSelectedLang] = useState('en');
    const [autoEmoji, setAutoEmoji] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedCues, setGeneratedCues] = useState<any[]>([]);
    const [error, setError] = useState('');

    const activeStyleObj = CAPTION_STYLES.find(s => s.id === selectedStyle) || CAPTION_STYLES[0];

    const handleGenerate = async () => {
        setIsGenerating(true);
        setError('');

        try {
            const res = await generateAutoCaptionsApi({
                customText: sourceMode === 'custom' ? customScript : undefined,
                language: selectedLang,
                style: selectedStyle,
                autoEmoji,
                timeline: clips
            });

            if (res?.success && Array.isArray(res.captions)) {
                setGeneratedCues(res.captions);
                showToast(`Generated ${res.captions.length} timed caption cues!`);
            } else {
                throw new Error('Failed to generate subtitle cues.');
            }
        } catch (err: any) {
            setError(err.message || 'Auto-caption generation failed.');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleApplyToTimeline = () => {
        if (generatedCues.length === 0) return;

        // Add each caption cue as a synchronized text clip on the text track
        generatedCues.forEach((cue) => {
            const clip = {
                id: createId(),
                mediaId: null,
                kind: 'text',
                trackId: 'text',
                name: `Caption: ${cue.text.slice(0, 20)}...`,
                text: cue.text,
                start: cue.start,
                duration: cue.duration,
                x: 0,
                y: 220, // Position towards bottom
                width: 700,
                height: 90,
                opacity: 1,
                color: activeStyleObj?.color,
                fontSize: activeStyleObj?.fontSize,
                fontFamily: activeStyleObj?.fontFamily,
                fontWeight: activeStyleObj?.fontWeight,
                strokeColor: activeStyleObj?.strokeColor,
                strokeWidth: activeStyleObj?.strokeWidth,
                backgroundColor: activeStyleObj?.backgroundColor,
                animation: activeStyleObj?.animation,
                isCaption: true,
                styleId: selectedStyle
            };
            addClip(clip);
        });

        showToast('All captions applied to timeline!');
        if (onClose) onClose();
    };

    return (
        <aside className="ve-generate-panel auto-captions-panel">
            <div className="ve-panel-header">
                <div>
                    <h2>Auto-Captions & Subtitles</h2>
                </div>
                {onClose && (
                    <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
                        <X size={18} />
                    </button>
                )}
            </div>

            <div className="ve-generate-form ac-form">
                {/* Audio Source Switcher */}
                <div className="ac-source-tabs">
                    <button
                        type="button"
                        className={`ac-source-tab ${sourceMode === 'timeline' ? 'active' : ''}`}
                        onClick={() => setSourceMode('timeline')}
                    >
                        <Layers size={13} />
                        <span>Timeline Audio</span>
                    </button>
                    <button
                        type="button"
                        className={`ac-source-tab ${sourceMode === 'custom' ? 'active' : ''}`}
                        onClick={() => setSourceMode('custom')}
                    >
                        <Type size={13} />
                        <span>Paste Transcript</span>
                    </button>
                </div>

                {sourceMode === 'custom' && (
                    <div className="ve-setting-group">
                        <label htmlFor="custom-transcript">Transcript / Script</label>
                        <textarea
                            id="custom-transcript"
                            value={customScript}
                            onChange={(e) => setCustomScript(e.target.value)}
                            placeholder="Paste your dialogue or transcript to auto-sync subtitle timings…"
                            className="ve-textarea"
                            rows={3}
                        />
                    </div>
                )}

                {/* Subtitle Typography Preset Cards */}
                <div className="ve-setting-group">
                    <label>Caption Style & Animation</label>
                    <div className="ac-styles-grid">
                        {CAPTION_STYLES.map((style) => (
                            <button
                                key={style.id}
                                type="button"
                                className={`ac-style-card ${selectedStyle === style.id ? 'active' : ''}`}
                                onClick={() => setSelectedStyle(style.id)}
                            >
                                <div
                                    className="ac-style-preview"
                                    style={{
                                        color: style.color,
                                        fontFamily: style.fontFamily,
                                        fontWeight: style.fontWeight,
                                        WebkitTextStroke: style.strokeWidth > 0 ? `${style.strokeWidth * 0.5}px ${style.strokeColor}` : undefined,
                                        background: style.backgroundColor !== 'transparent' ? style.backgroundColor : '#0f172a'
                                    }}
                                >
                                    {style.preview}
                                </div>
                                <div className="ac-style-info">
                                    <span className="ac-style-name">{style.name}</span>
                                    <span className="ac-style-desc">{style.description}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Language & Auto-Emoji */}
                <div className="ac-row">
                    <div className="ve-setting-group ac-lang-group">
                        <label htmlFor="ac-lang">Language</label>
                        <select
                            id="ac-lang"
                            className="ve-ai-director-select"
                            value={selectedLang}
                            onChange={(e) => setSelectedLang(e.target.value)}
                        >
                            {LANGUAGES.map((l) => (
                                <option key={l.code} value={l.code}>
                                    {l.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="ve-setting-group ac-emoji-group">
                        <label>Auto-Emojis</label>
                        <button
                            type="button"
                            className={`ac-emoji-toggle ${autoEmoji ? 'active' : ''}`}
                            onClick={() => setAutoEmoji(!autoEmoji)}
                        >
                            <Smile size={14} />
                            <span>{autoEmoji ? '🔥 Active' : 'Off'}</span>
                        </button>
                    </div>
                </div>

                {error && <div className="ve-generate-error">{error}</div>}

                {/* Generate Action */}
                {generatedCues.length === 0 ? (
                    <button
                        className="ve-generate-action"
                        type="button"
                        onClick={handleGenerate}
                        disabled={isGenerating}
                    >
                        {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
                        {isGenerating ? 'Transcribing & Timing...' : '✨ Generate Subtitle Cues (10 credits)'}
                    </button>
                ) : (
                    <div className="ac-generated-cues-section">
                        <div className="ac-cues-header">
                            <span className="ac-cues-count">{generatedCues.length} Cues Ready</span>
                            <button
                                type="button"
                                className="ac-regenerate-btn"
                                onClick={handleGenerate}
                                disabled={isGenerating}
                            >
                                Regenerate
                            </button>
                        </div>

                        <div className="ac-cues-list">
                            {generatedCues.map((cue, i) => (
                                <div key={cue.id || i} className="ac-cue-item">
                                    <span className="ac-cue-time">{cue.start}s - {cue.start + cue.duration}s</span>
                                    <span className="ac-cue-text">{cue.text}</span>
                                </div>
                            ))}
                        </div>

                        <button
                            className="ve-generate-action ac-apply-btn"
                            type="button"
                            onClick={handleApplyToTimeline}
                        >
                            <Check size={16} />
                            <span>Apply to Timeline</span>
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}
