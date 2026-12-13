import { useState, useRef } from 'react';
import { Mic2, Waves, Sparkles, Wand2, FileAudio, Type, BookOpen, ChevronRight } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import { VOICE_SCRIPT_PRESETS } from '../constants/presets';
import { AUDIO_OUTPUT_FORMATS, ELEVEN_TTS_MODELS, OPENAI_TTS_MODELS } from '../constants/voices';
import { useAudioContext } from '../context/useAudioContext';
import AudioDropdown from './AudioDropdown';
import VoiceSelector from './VoiceSelector';
import VoiceCloneModal from './VoiceCloneModal';
import VoiceDesignModal from './VoiceDesignModal';
import PronunciationModal from './PronunciationModal';
import AudioRecorder from './AudioRecorder';
import './VoicePanel.css';

const EMOTIONS = [
    { id: 'Default', label: 'Default' },
    { id: 'Happy', label: 'Happy' },
    { id: 'Sad', label: 'Sad' },
    { id: 'Angry', label: 'Angry' },
    { id: 'Whispering', label: 'Whispering' },
    { id: 'Excited', label: 'Excited' }
];

export default function VoicePanel() {
    const { voice } = useAudioContext();
    const [cloneModalOpen, setCloneModalOpen] = useState(false);
    const [designModalOpen, setDesignModalOpen] = useState(false);
    const [pronunciationModalOpen, setPronunciationModalOpen] = useState(false);
    const fileInputRef = useRef<any>(null);

    const handleKeyDown = (event: any) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            voice.generateVoice();
        }
    };

    const handleFileChange = (e: any) => {
        if (e.target.files && e.target.files[0]) {
            voice.setSourceFile(e.target.files[0]);
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content audio-sheet-content-voice">
            {voice.selectorOpen ? <VoiceSelector /> : (
                <>
                    <div className="audio-panel-header">
                        <div className="audio-panel-title">
                            <div className="creator-icon"><Mic2 size={20} /></div>
                            <div><h2>Voice & Clone Studio</h2></div>
                        </div>
                    </div>
                    
                    <div className="audio-tab-form-body">
                        <div className="voice-options-bar">
                            <button
                                type="button"
                                className="voice-option-btn"
                                onClick={() => setPronunciationModalOpen(true)}
                                title="Pronunciation Dictionary"
                            >
                                <BookOpen size={14} />
                                <span>Pronunciations</span>
                            </button>
                            <button
                                type="button"
                                className="voice-option-btn"
                                onClick={() => setDesignModalOpen(true)}
                                title="AI Voice Design"
                            >
                                <Wand2 size={14} />
                                <span>Design Voice</span>
                            </button>
                            <button
                                type="button"
                                className="voice-option-btn voice-option-primary"
                                onClick={() => setCloneModalOpen(true)}
                                title="Clone Voice Sample"
                            >
                                <Sparkles size={14} className="icon-gold" />
                                <span>Clone Voice</span>
                            </button>
                        </div>

                        <div className="audio-sfx-tabs" role="tablist" style={{ marginBottom: '16px', display: 'flex', gap: '12px', background: '#f9fafb', padding: '4px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                            <button type="button" className={voice.mode === 'tts' ? 'active' : ''} onClick={() => voice.setMode('tts')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', borderRadius: '6px', background: voice.mode === 'tts' ? '#fff' : 'transparent', boxShadow: voice.mode === 'tts' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', border: 'none', cursor: 'pointer' }}>
                                <Type size={16} /><span>Text to Speech</span>
                            </button>
                            <button type="button" className={voice.mode === 'sts' ? 'active' : ''} onClick={() => voice.setMode('sts')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', borderRadius: '6px', background: voice.mode === 'sts' ? '#fff' : 'transparent', boxShadow: voice.mode === 'sts' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none', border: 'none', cursor: 'pointer' }}>
                                <FileAudio size={16} /><span>Speech to Speech</span>
                            </button>
                        </div>

                        <div className="audio-field-group">
                            <label className="audio-field-label">Title</label>
                            <input type="text" value={voice.title} onChange={(event) => voice.setTitle(event.target.value)} placeholder="Name your speech / voiceover..." disabled={voice.loading} className="audio-panel-input" />
                        </div>
                        
                        {voice.mode === 'tts' ? (
                            <div className="audio-field-group">
                                <label className="audio-field-label">Speech Script</label>
                                <textarea value={voice.text} onChange={(event) => voice.setText(event.target.value)} onKeyDown={handleKeyDown} placeholder="Write a short product intro, narration, ad read, or explainer script..." disabled={voice.loading} className="audio-prompt audio-clean-textarea" />
                            </div>
                        ) : (
                            <div className="sts-input-container">
                                <div style={{ marginBottom: '12px' }}>
                                    <AudioRecorder
                                        maxSeconds={60}
                                        label="Record Source Voice with Mic"
                                        onRecordingComplete={(blob: any, file: any) => voice.setSourceFile(file)}
                                    />
                                </div>
                                <div style={{ textAlign: 'center', margin: '8px 0', fontSize: '12px', color: '#9ca3af', fontWeight: 600 }}>OR</div>
                                <div style={{ padding: '16px', textAlign: 'center', border: '2px dashed #e5e7eb', borderRadius: '12px', background: '#f9fafb', cursor: 'pointer' }} onClick={() => fileInputRef.current?.click()}>
                                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="audio/*" style={{ display: 'none' }} />
                                    {voice.sourceFile ? (
                                        <div>
                                            <FileAudio size={28} style={{ color: '#4f46e5', margin: '0 auto 6px' }} />
                                            <p style={{ margin: 0, fontWeight: 500, color: '#111827', fontSize: '13px' }}>{voice.sourceFile.name}</p>
                                            <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>Click to change audio file</p>
                                        </div>
                                    ) : (
                                        <div>
                                            <FileAudio size={28} style={{ color: '#9ca3af', margin: '0 auto 6px' }} />
                                            <p style={{ margin: 0, fontWeight: 500, color: '#374151', fontSize: '13px' }}>Upload source audio file</p>
                                            <p style={{ margin: 0, fontSize: '11px', color: '#9ca3af' }}>Select MP3, WAV or M4A</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="audio-field-group">
                            <label className="audio-field-label">Selected Voice</label>
                            <button
                                type="button"
                                className="speech-selected-voice"
                                onClick={() => voice.setSelectorOpen(true)}
                                disabled={voice.loading}
                            >
                                <div className="speech-selected-voice-left">
                                    <div className="speech-voice-avatar-wrap">
                                        {voice.selectedVoice?.avatar ? (
                                            <img
                                                src={voice.selectedVoice.avatar}
                                                alt={voice.selectedVoice.name}
                                                className="speech-voice-avatar-img"
                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                            />
                                        ) : null}
                                        <span className="speech-voice-avatar">{voice.selectedVoice?.name?.slice(0, 1) || 'V'}</span>
                                        <span className="speech-voice-active-indicator" />
                                    </div>
                                    <div className="speech-selected-voice-info">
                                        <div className="speech-selected-voice-title-row">
                                            <strong className="speech-selected-voice-name">{voice.selectedVoice?.name || 'Select voice'}</strong>
                                            {voice.selectedVoice?.gender && (
                                                <span className="speech-voice-tag-gender">{voice.selectedVoice.gender}</span>
                                            )}
                                        </div>
                                        <p className="speech-selected-voice-desc">{voice.selectedVoice?.tone || (voice.selectedVoice as any)?.accent || 'Choose a voice for speech generation'}</p>
                                    </div>
                                </div>
                                <div className="speech-selected-voice-action">
                                    <span>Change</span>
                                    <ChevronRight size={14} />
                                </div>
                            </button>
                        </div>

                        <div className="voice-settings">
                            <label className="audio-range"><span>Stability</span><input type="range" min="0" max="1" step="0.05" value={voice.stability} onChange={(event) => voice.setStability(Number(event.target.value))} disabled={voice.loading} /></label>
                            <label className="audio-range"><span>Similarity</span><input type="range" min="0" max="1" step="0.05" value={voice.similarity} onChange={(event) => voice.setSimilarity(Number(event.target.value))} disabled={voice.loading} /></label>
                            <AudioDropdown label="Model" value={voice.model} onChange={voice.setModel} options={voice.provider === 'openai' ? OPENAI_TTS_MODELS : ELEVEN_TTS_MODELS} disabled={voice.loading} className="audio-field" />
                            <AudioDropdown label="Output" value={voice.outputFormat} onChange={voice.setOutputFormat} options={AUDIO_OUTPUT_FORMATS} disabled={voice.loading} className="audio-field" />
                            <AudioDropdown label="Emotion" value={voice.emotion} onChange={voice.setEmotion} options={EMOTIONS} disabled={voice.loading} className="audio-field" />
                            <label className="audio-range"><span>Style</span><input type="range" min="0" max="1" step="0.05" value={voice.style} onChange={(event) => voice.setStyle(Number(event.target.value))} disabled={voice.loading} /></label>
                            <label className="audio-check"><input type="checkbox" checked={voice.speakerBoost} onChange={(event) => voice.setSpeakerBoost(event.target.checked)} disabled={voice.loading} /><span>Speaker boost</span></label>
                        </div>
                    </div>

                    <div className="audio-panel-action-row">
                        <button className="audio-panel-btn" onClick={voice.generateVoice} disabled={(voice.mode === 'tts' ? !voice.text.trim() : !voice.sourceFile) || voice.loading}>
                            {voice.loading ? <FiLoader className="spin" size={17} /> : <Waves size={17} />}
                            <span>{voice.loading ? 'Rendering' : 'Generate voice'}</span>
                        </button>
                    </div>

                    <VoiceCloneModal
                        isOpen={cloneModalOpen}
                        onClose={() => setCloneModalOpen(false)}
                        onVoiceCloned={(newVoice: any) => {
                            voice.setVoice(newVoice?.id || newVoice);
                        }}
                    />
                    
                    <VoiceDesignModal
                        isOpen={designModalOpen}
                        onClose={() => setDesignModalOpen(false)}
                        onVoiceDesigned={(newVoice: any) => {
                            voice.setVoice(newVoice?.id || newVoice);
                        }}
                    />

                    <PronunciationModal
                        isOpen={pronunciationModalOpen}
                        onClose={() => setPronunciationModalOpen(false)}
                    />
                </>
            )}
        </div>
    );
}


