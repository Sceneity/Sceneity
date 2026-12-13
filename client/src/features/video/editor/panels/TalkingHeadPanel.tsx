import { useState, useRef } from 'react';
import { X, Mic, Upload, Sparkles, Loader2, Play, User, Volume2, Check } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { generateTalkingHeadApi } from '../services/editorApi';
import './TalkingHeadPanel.css';


const DEFAULT_AVATARS = [
    { id: 'av1', label: 'Tech Host', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80' },
    { id: 'av2', label: 'Executive Male', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80' },
    { id: 'av3', label: 'Presenter Female', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80' },
    { id: 'av4', label: 'Creator Male', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80' },
];

export default function TalkingHeadPanel({ onClose }: any) {
    const showToast = useVideoEditorStore((state) => state.showToast);
    const addClip = useVideoEditorStore((state) => state.addClip);
    const currentTime = useVideoEditorStore((state) => state.currentTime || 0);
    const projectId = useVideoEditorStore((state) => state.project?.id);

    const fileInputRef = useRef<any>(null);
    const audioInputRef = useRef<any>(null);

    const [portraitImage, setPortraitImage] = useState(DEFAULT_AVATARS[0]?.url || '');
    const [audioMode, setAudioMode] = useState('tts'); // 'tts' | 'audio'
    const [scriptText, setScriptText] = useState('Welcome everyone. Today I am excited to show you the power of AI video generation.');
    const [selectedVoice, setSelectedVoice] = useState('21m00Tcm4TlvDq8ikWAM'); // Rachel
    const [uploadedAudio, setUploadedAudio] = useState<any>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedMedia, setGeneratedMedia] = useState<any>(null);
    const [error, setError] = useState('');

    const handleImageUpload = (file: any) => {
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (e) => setPortraitImage(String(e.target?.result || ''));
        reader.readAsDataURL(file);
    };

    const handleAudioUpload = (file: any) => {
        if (!file || !file.type.startsWith('audio/')) return;
        const reader = new FileReader();
        reader.onload = (e) => setUploadedAudio(e.target?.result || null);
        reader.readAsDataURL(file);
    };

    const handleGenerate = async () => {
        if (!portraitImage) {
            setError('Please select or upload a portrait image.');
            return;
        }

        if (audioMode === 'tts' && !scriptText.trim()) {
            setError('Please enter a speech script.');
            return;
        }

        setIsGenerating(true);
        setError('');

        try {
            const res = await generateTalkingHeadApi({
                imageUrl: portraitImage,
                text: audioMode === 'tts' ? scriptText.trim() : undefined,
                voiceId: selectedVoice,
                audioUrl: audioMode === 'audio' ? uploadedAudio : undefined,
                projectId
            });

            if (res?.success && res.media) {
                setGeneratedMedia(res.media);
                showToast('AI Talking Head generated!');
            } else {
                throw new Error('Failed to generate talking avatar.');
            }
        } catch (err: any) {
            setError(err.message || 'Talking Head generation failed.');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleAddToTimeline = () => {
        if (!generatedMedia) return;

        const duration = generatedMedia.metadata?.duration || 6;
        const clip = {
            id: createId(),
            mediaId: generatedMedia.id,
            kind: 'video',
            trackId: 'video',
            name: generatedMedia.name || 'AI Talking Head',
            url: generatedMedia.url,
            start: currentTime,
            duration,
            x: 0,
            y: 0,
            width: 1280,
            height: 720,
            opacity: 1,
            volume: 1,
            thumbnails: [],
            animations: { entry: null, exit: null, emphasis: null, continuous: null, text: null, duration: 1 }
        };

        addClip(clip);
        showToast('Talking Head added to timeline!');
        if (onClose) onClose();
    };

    return (
        <aside className="ve-generate-panel talking-head-panel">
            <div className="ve-panel-header">
                <div>
                    <h2>AI Talking Head (Lip-Sync)</h2>
                </div>
                {onClose && (
                    <button className="ve-panel-close" onClick={onClose} aria-label="Close" type="button">
                        <X size={18} />
                    </button>
                )}
            </div>

            <div className="ve-generate-form th-form">
                {/* 1. Portrait Selection */}
                <div className="ve-setting-group">
                    <label>1. Select or Upload Portrait Avatar</label>
                    <div className="th-avatars-row">
                        {DEFAULT_AVATARS.map((av) => (
                            <button
                                key={av.id}
                                type="button"
                                className={`th-avatar-btn ${portraitImage === av.url ? 'active' : ''}`}
                                onClick={() => setPortraitImage(av.url)}
                            >
                                <img src={av.url} alt={av.label} className="th-avatar-img" />
                            </button>
                        ))}
                        <button
                            type="button"
                            className="th-avatar-upload-btn"
                            onClick={() => fileInputRef.current?.click()}
                            title="Upload custom portrait"
                        >
                            <Upload size={16} />
                            <span>Upload</span>
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => handleImageUpload(e.target.files?.[0])}
                        />
                    </div>
                </div>

                {/* 2. Audio / Voice Input */}
                <div className="ve-setting-group">
                    <label>2. Voice & Speech Input</label>
                    <div className="th-source-tabs">
                        <button
                            type="button"
                            className={`th-source-tab ${audioMode === 'tts' ? 'active' : ''}`}
                            onClick={() => setAudioMode('tts')}
                        >
                            <Mic size={13} />
                            <span>TTS Speech</span>
                        </button>
                        <button
                            type="button"
                            className={`th-source-tab ${audioMode === 'audio' ? 'active' : ''}`}
                            onClick={() => setAudioMode('audio')}
                        >
                            <Volume2 size={13} />
                            <span>Audio Track</span>
                        </button>
                    </div>

                    {audioMode === 'tts' ? (
                        <div className="th-tts-fields">
                            <textarea
                                value={scriptText}
                                onChange={(e) => setScriptText(e.target.value)}
                                placeholder="Enter the speech script for the avatar to speak…"
                                className="ve-textarea"
                                rows={3}
                            />

                            <div className="th-voice-select-wrap">
                                <label htmlFor="th-voice">ElevenLabs Voice</label>
                                <select
                                    id="th-voice"
                                    className="ve-ai-director-select"
                                    value={selectedVoice}
                                    onChange={(e) => setSelectedVoice(e.target.value)}
                                >
                                    <option value="21m00Tcm4TlvDq8ikWAM">Rachel (Female, American - Natural)</option>
                                    <option value="pNInz6obpgDQGcFmaJgB">Adam (Male, Deep - Narrative)</option>
                                    <option value="TxGEqnHWrfWFTfGW9XjX">Josh (Male, Young - Energetic)</option>
                                    <option value="EXAVITQu4vr4xnSDxMaL">Bella (Female, Expressive)</option>
                                    <option value="ErXwobaYiN019PkySvjV">Antoni (Male, Crisp)</option>
                                </select>
                            </div>
                        </div>
                    ) : (
                        <div className="th-audio-upload-zone" onClick={() => audioInputRef.current?.click()}>
                            <Volume2 size={20} className="th-audio-icon" />
                            <p>{uploadedAudio ? 'Audio track ready' : 'Click to upload voice audio'}</p>
                            <span>MP3, WAV</span>
                            <input
                                ref={audioInputRef}
                                type="file"
                                accept="audio/*"
                                className="sr-only"
                                onChange={(e) => handleAudioUpload(e.target.files?.[0])}
                            />
                        </div>
                    )}
                </div>

                {error && <div className="ve-generate-error">{error}</div>}

                {/* Generate / Action Buttons */}
                {!generatedMedia ? (
                    <button
                        className="ve-generate-action"
                        type="button"
                        onClick={handleGenerate}
                        disabled={isGenerating}
                    >
                        {isGenerating ? <Loader2 className="ve-spin" size={16} /> : <Sparkles size={16} />}
                        {isGenerating ? 'Synthesizing & Lip-Syncing...' : '✨ Generate Lip-Sync Avatar (40 credits)'}
                    </button>
                ) : (
                    <div className="th-result-section">
                        <div className="th-result-preview">
                            <video src={generatedMedia.url} controls autoPlay loop className="th-result-video" />
                        </div>
                        <button
                            className="ve-generate-action th-add-timeline-btn"
                            type="button"
                            onClick={handleAddToTimeline}
                        >
                            <Check size={16} />
                            <span>Add Talking Head to Timeline</span>
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
}
