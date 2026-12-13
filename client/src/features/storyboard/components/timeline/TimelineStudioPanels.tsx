import React, { useState } from 'react';
import {
    Mic,
    Music,
    Volume2,
    Palette,
    Sparkles,
    ShieldCheck,
    Type,
    Wand2,
    Sliders,
    Check,
    AlertTriangle,
    Eye,
    Sun,
    Layers,
    X,
    FileText,
    RefreshCw
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function TimelineStudioPanels({
    activePanel, // 'audio' | 'color' | 'vfx' | 'captions' | 'continuity'
    onClose,
    onApplyColorGrade,
    onApplyAudioEffect,
    onGenerateCaptions,
    onAutoFixContinuity
}: any) {
    // Audio Studio State
    const [noiseRemoval, setNoiseRemoval] = useState(true);
    const [voiceEnhance, setVoiceEnhance] = useState(true);
    const [autoDucking, setAutoDucking] = useState(true);
    const [eqBass, setEqBass] = useState(0);
    const [eqTreble, setEqTreble] = useState(2);

    // Color Studio State
    const [exposure, setExposure] = useState(0);
    const [contrast, setContrast] = useState(15);
    const [temperature, setTemperature] = useState(-5);
    const [saturation, setSaturation] = useState(5);
    const [filmGrain, setFilmGrain] = useState('35mm Subtle');
    const [selectedLut, setSelectedLut] = useState('Neo-Noir Teal & Orange');

    // Captions State
    const [captionStyle, setCaptionStyle] = useState('Cinematic Yellow');
    const [captionSize, setCaptionSize] = useState('Medium');
    const [karaokeEffect, setKaraokeEffect] = useState(true);

    // Continuity QC State
    const [qcIssues, setQcIssues] = useState([
        { id: 1, label: 'Character Face Consistency', status: 'pass' },
        { id: 2, label: 'Wardrobe / Costume Match', status: 'warn', message: 'Shot 03 detective coat lapel slightly darker than Shot 02' },
        { id: 3, label: 'Location Geography Match', status: 'pass' },
        { id: 4, label: 'Lighting Temperature & Shadows', status: 'warn', message: 'Shot 04 fill light 300K warmer than Shot 03' },
        { id: 5, label: 'Eye-line & 180° Rule', status: 'pass' },
        { id: 6, label: 'Dialogue Sync & Audio Level', status: 'pass' },
        { id: 7, label: 'Resolution & Aspect Ratio (16:9)', status: 'pass' }
    ]);

    if (!activePanel) return null;

    return (
        <aside className="timeline-studio-drawer">
            <div className="studio-drawer-header">
                <div className="drawer-title-group">
                    {activePanel === 'audio' && <Mic size={15} style={{ color: '#10b981' }} />}
                    {activePanel === 'color' && <Palette size={15} style={{ color: '#0284c7' }} />}
                    {activePanel === 'vfx' && <Sparkles size={15} style={{ color: '#ec4899' }} />}
                    {activePanel === 'captions' && <Type size={15} style={{ color: '#eab308' }} />}
                    {activePanel === 'continuity' && <ShieldCheck size={15} style={{ color: '#14b8a6' }} />}
                    <span className="drawer-title">
                        {activePanel === 'audio' && 'Audio Studio (Dialogue, Music, SFX)'}
                        {activePanel === 'color' && 'Color Studio & AI Shot Matching'}
                        {activePanel === 'vfx' && 'VFX & Generative Motion Studio'}
                        {activePanel === 'captions' && 'Captions & Subtitle Studio'}
                        {activePanel === 'continuity' && 'Final Continuity QC Audit'}
                    </span>
                </div>
                <button type="button" onClick={onClose} className="drawer-close-btn" aria-label="Close panel">
                    <X size={14} />
                </button>
            </div>

            <div className="studio-drawer-body custom-scrollbar">
                {/* ─── 1. AUDIO STUDIO ─── */}
                {activePanel === 'audio' && (
                    <div className="studio-panel-content">
                        <div className="panel-section">
                            <span className="section-label">Dialogue & Voice Enhancement</span>
                            <div className="toggle-option-row">
                                <span>AI Background Noise Removal</span>
                                <input
                                    type="checkbox"
                                    checked={noiseRemoval}
                                    onChange={(e) => setNoiseRemoval(e.target.checked)}
                                />
                            </div>
                            <div className="toggle-option-row">
                                <span>Voice Tone Clarity & Compression</span>
                                <input
                                    type="checkbox"
                                    checked={voiceEnhance}
                                    onChange={(e) => setVoiceEnhance(e.target.checked)}
                                />
                            </div>
                            <div className="toggle-option-row">
                                <span>Auto-Ducking (Lower music during speech)</span>
                                <input
                                    type="checkbox"
                                    checked={autoDucking}
                                    onChange={(e) => setAutoDucking(e.target.checked)}
                                />
                            </div>
                        </div>

                        <div className="panel-section">
                            <span className="section-label">3-Band EQ & Mastering</span>
                            <div className="slider-param-row">
                                <span>Bass / Sub: {eqBass}dB</span>
                                <input
                                    type="range"
                                    min="-12"
                                    max="12"
                                    value={eqBass}
                                    onChange={(e) => setEqBass(parseInt(e.target.value, 10))}
                                />
                            </div>
                            <div className="slider-param-row">
                                <span>Treble / Air: {eqTreble}dB</span>
                                <input
                                    type="range"
                                    min="-12"
                                    max="12"
                                    value={eqTreble}
                                    onChange={(e) => setEqTreble(parseInt(e.target.value, 10))}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            className="btn-studio-apply"
                            onClick={() => {
                                onApplyAudioEffect?.();
                                toast.success('Applied studio audio processing across timeline!');
                            }}
                        >
                            Apply Audio Processing
                        </button>
                    </div>
                )}

                {/* ─── 2. COLOR STUDIO ─── */}
                {activePanel === 'color' && (
                    <div className="studio-panel-content">
                        {/* AI Match All Shots Button */}
                        <div className="ai-highlight-card">
                            <div className="card-header-flex">
                                <Wand2 size={14} style={{ color: '#0284c7' }} />
                                <span className="card-title">AI Shot Matching</span>
                            </div>
                            <p className="card-subtext">
                                Harmonizes color temperature, contrast, skin tones, and exposure curves across all AI clips in the timeline.
                            </p>
                            <button
                                type="button"
                                className="btn-match-all-shots"
                                onClick={() => {
                                    onApplyColorGrade?.();
                                    toast.success('✨ All clips color matched to master Neo-Noir grade!');
                                }}
                            >
                                <Wand2 size={13} />
                                <span>Match All Shots</span>
                            </button>
                        </div>

                        <div className="panel-section">
                            <span className="section-label">Cinema LUT Preset</span>
                            <select
                                className="panel-select"
                                value={selectedLut}
                                onChange={(e) => setSelectedLut(e.target.value)}
                            >
                                <option>Neo-Noir Teal & Orange</option>
                                <option>Kodak 5247 Vintage 35mm</option>
                                <option>Cyberpunk High Cyan & Magenta</option>
                                <option>Blade Runner Amber & Shadow</option>
                                <option>Bleach Bypass Desaturated</option>
                            </select>
                        </div>

                        <div className="panel-section">
                            <span className="section-label">Color Grading Sliders</span>
                            <div className="slider-param-row">
                                <span>Exposure: {exposure > 0 ? `+${exposure}` : exposure}</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={exposure}
                                    onChange={(e) => setExposure(parseInt(e.target.value, 10))}
                                />
                            </div>
                            <div className="slider-param-row">
                                <span>Contrast: +{contrast}%</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="50"
                                    value={contrast}
                                    onChange={(e) => setContrast(parseInt(e.target.value, 10))}
                                />
                            </div>
                            <div className="slider-param-row">
                                <span>Temperature: {temperature}K</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={temperature}
                                    onChange={(e) => setTemperature(parseInt(e.target.value, 10))}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── 3. VFX & MOTION ─── */}
                {activePanel === 'vfx' && (
                    <div className="studio-panel-content">
                        <div className="panel-section">
                            <span className="section-label">Atmospheric Overlays (V5 Track)</span>
                            <div className="vfx-presets-grid">
                                {['Heavy Rain VFX', 'Smoke & Fog Haze', 'Anamorphic Lens Flare', 'Glitch Artefacts', 'Film Dust & Grain', 'Lightning Flash'].map((vfx) => (
                                    <button
                                        key={vfx}
                                        type="button"
                                        className="vfx-item-btn"
                                        onClick={() => toast.success(`Added ${vfx} overlay to V5 track`)}
                                    >
                                        <Sparkles size={11} />
                                        <span>{vfx}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="panel-section">
                            <span className="section-label">Generative AI VFX</span>
                            <div className="toggle-option-row">
                                <span>Background AI Matting & Sky Replace</span>
                                <button
                                    type="button"
                                    className="btn-mini-action"
                                    onClick={() => toast.info('AI Sky Replacement ready')}
                                >
                                    Configure
                                </button>
                            </div>
                            <div className="toggle-option-row">
                                <span>Motion Tracking Subject Mask</span>
                                <button
                                    type="button"
                                    className="btn-mini-action"
                                    onClick={() => toast.info('Motion tracking initialized')}
                                >
                                    Track
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── 4. CAPTIONS STUDIO ─── */}
                {activePanel === 'captions' && (
                    <div className="studio-panel-content">
                        <div className="panel-section">
                            <span className="section-label">AI Speech-to-Text Subtitles</span>
                            <button
                                type="button"
                                className="btn-match-all-shots"
                                onClick={() => {
                                    onGenerateCaptions?.();
                                    toast.success('Generated word-level captions from shot dialogue onto C1 track!');
                                }}
                            >
                                <Type size={13} />
                                <span>Generate Word-Level Captions</span>
                            </button>
                        </div>

                        <div className="panel-section">
                            <span className="section-label">Subtitle Typography & Style</span>
                            <div className="style-option-row">
                                <span>Style Preset:</span>
                                <select
                                    className="panel-select"
                                    value={captionStyle}
                                    onChange={(e) => setCaptionStyle(e.target.value)}
                                >
                                    <option>Cinematic Yellow (Bong Joon-ho style)</option>
                                    <option>Minimalist White Bold with Drop Shadow</option>
                                    <option>Cyberpunk Neon Cyan Border</option>
                                    <option>Vintage Boxed Subtitle</option>
                                </select>
                            </div>
                            <div className="toggle-option-row">
                                <span>Karaoke Active Word Glow</span>
                                <input
                                    type="checkbox"
                                    checked={karaokeEffect}
                                    onChange={(e) => setKaraokeEffect(e.target.checked)}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            className="btn-studio-apply"
                            onClick={() => toast.info('Exported subtitles as SRT & VTT file')}
                        >
                            <FileText size={12} className="inline mr-1" />
                            <span>Export .SRT / .VTT Subtitles</span>
                        </button>
                    </div>
                )}

                {/* ─── 5. CONTINUITY QC ─── */}
                {activePanel === 'continuity' && (
                    <div className="studio-panel-content">
                        <div className="qc-summary-banner">
                            <ShieldCheck size={16} style={{ color: '#10b981' }} />
                            <div>
                                <span className="qc-banner-title">Broadcast & Narrative QC Audit</span>
                                <span className="qc-banner-sub">5 Passed • 2 Attention Items</span>
                            </div>
                        </div>

                        <div className="qc-checklist">
                            {qcIssues.map((item) => (
                                <div key={item.id} className={`qc-item-card ${item.status}`}>
                                    <div className="qc-item-left">
                                        {item.status === 'pass' ? (
                                            <Check size={14} style={{ color: '#16a34a' }} />
                                        ) : (
                                            <AlertTriangle size={14} style={{ color: '#f59e0b' }} />
                                        )}
                                        <div className="qc-item-text">
                                            <span className="qc-item-title">{item.label}</span>
                                            {item.message && (
                                                <span className="qc-item-message">{item.message}</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            className="btn-match-all-shots"
                            onClick={() => {
                                setQcIssues((prev) => prev.map((item) => ({ ...item, status: 'pass', message: '' })));
                                onAutoFixContinuity?.();
                                toast.success('✨ Automatically corrected lighting temperature and coat color mismatches!');
                            }}
                        >
                            <RefreshCw size={13} />
                            <span>Fix Continuity Automatically</span>
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}
