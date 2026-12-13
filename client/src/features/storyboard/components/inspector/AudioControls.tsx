import React from 'react';
import { Mic, Volume2, Music, User, Sliders, Play, Speaker } from 'lucide-react';
import './AudioControls.css';

export default function AudioControls({ shot, onUpdateShot }: any) {
    const audioMeta = shot.metadata?.audio || {};

    const handleMetaChange = (field: any, value: any) => {
        onUpdateShot(shot.id, {
            metadata: {
                ...shot.metadata,
                audio: { ...audioMeta, [field]: value }
            }
        });
    };

    const appendSfx = (tag: any) => {
        const currentSfx = shot.sfx_text || '';
        const newSfx = currentSfx ? `${currentSfx}, ${tag}` : tag;
        onUpdateShot(shot.id, { sfx_text: newSfx });
    };

    return (
        <div className="audio-controls-container">
            {/* Dialogue */}
            <div className="audio-field-group">
                <label className="audio-label">
                    <Mic size={12} style={{ color: '#106876' }} />
                    <span>Dialogue / Spoken Lines</span>
                </label>
                
                <input
                    type="text"
                    value={audioMeta.characterSpeaking || ''}
                    onChange={(e) => handleMetaChange('characterSpeaking', e.target.value)}
                    placeholder="Character speaking (e.g., John)"
                    className="audio-input mb-2"
                />
                
                <textarea
                    rows={2}
                    value={shot.dialogue || ''}
                    onChange={(e) => onUpdateShot(shot.id, { dialogue: e.target.value })}
                    placeholder="e.g., 'We have less than two minutes before the system locks down.'"
                    className="audio-textarea mb-2"
                />
                
                <div className="grid grid-cols-2 gap-2">
                    <select
                        value={audioMeta.deliveryStyle || 'Conversational'}
                        onChange={(e) => handleMetaChange('deliveryStyle', e.target.value)}
                        className="audio-select"
                    >
                        {['Conversational', 'Whispered', 'Shouted', 'Commanding', 'Emotional', 'Monotone', 'Sarcastic'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                    <select
                        value={audioMeta.emotionalTone || 'Neutral'}
                        onChange={(e) => handleMetaChange('emotionalTone', e.target.value)}
                        className="audio-select"
                    >
                        {['Neutral', 'Happy', 'Sad', 'Angry', 'Fearful', 'Surprised', 'Disgusted', 'Determined'].map(opt => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Voiceover */}
            <div className="audio-field-group">
                <label className="audio-label">Narrator / Voiceover</label>
                <textarea
                    rows={2}
                    value={shot.voiceover_text || ''}
                    onChange={(e) => onUpdateShot(shot.id, { voiceover_text: e.target.value })}
                    placeholder="e.g., 'Deep beneath the city, the silence was deafening.'"
                    className="audio-textarea"
                />
            </div>

            {/* Sound Effects */}
            <div className="audio-field-group">
                <label className="audio-label">
                    <Volume2 size={12} style={{ color: '#106876' }} />
                    <span>Sound Effects (SFX)</span>
                </label>
                <input
                    type="text"
                    value={shot.sfx_text || ''}
                    onChange={(e) => onUpdateShot(shot.id, { sfx_text: e.target.value })}
                    placeholder="e.g., 'Heavy rain, distant siren, muffled footsteps'"
                    className="audio-input mb-2"
                />
                <div className="flex flex-wrap gap-1">
                    {['Footsteps', 'Door', 'Gunshot', 'Rain', 'Wind', 'Car', 'Crowd', 'Glass Break', 'Explosion', 'Thunder', 'Typing', 'Phone Ring'].map(tag => (
                        <button
                            key={tag}
                            onClick={() => appendSfx(tag)}
                            className="audio-pill-btn"
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            </div>

            {/* Ambience */}
            <div className="audio-field-group">
                <label className="audio-label">
                    <Speaker size={12} style={{ color: '#106876' }} />
                    <span>Ambience</span>
                </label>
                <select
                    value={audioMeta.ambiencePreset || ''}
                    onChange={(e) => handleMetaChange('ambiencePreset', e.target.value)}
                    className="audio-select mb-2"
                >
                    <option value="">Select Ambience Preset...</option>
                    {['City Streets', 'Dense Forest', 'Quiet Office', 'Busy Street', 'Ocean Waves', 'Night Crickets', 'Rain Interior', 'Industrial Hum', 'Coffee Shop', 'Subway', 'Hospital', 'Nightclub'].map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
                <input
                    type="text"
                    value={audioMeta.ambienceNotes || ''}
                    onChange={(e) => handleMetaChange('ambienceNotes', e.target.value)}
                    placeholder="Ambience notes (e.g., low frequency rumble)"
                    className="audio-input"
                />
            </div>

            {/* Music */}
            <div className="audio-field-group">
                <label className="audio-label">
                    <Music size={12} style={{ color: '#106876' }} />
                    <span>Music Mood / Score Cue</span>
                </label>
                <input
                    type="text"
                    value={shot.music || ''}
                    onChange={(e) => onUpdateShot(shot.id, { music: e.target.value })}
                    placeholder="e.g., 'Tense analog synth drone, low cello'"
                    className="audio-input mb-2"
                />
                <div className="grid grid-cols-2 gap-2 mb-2">
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500">BPM (40-200)</span>
                        <input
                            type="number"
                            min="40" max="200"
                            value={audioMeta.bpm || ''}
                            onChange={(e) => handleMetaChange('bpm', parseInt(e.target.value))}
                            className="audio-input"
                            placeholder="e.g. 120"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500 flex justify-between">
                            <span>Intensity</span>
                            <span>{audioMeta.intensity || 50}</span>
                        </span>
                        <input
                            type="range"
                            min="0" max="100"
                            value={audioMeta.intensity || 50}
                            onChange={(e) => handleMetaChange('intensity', parseInt(e.target.value))}
                            className="audio-range"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500">Start Time (s)</span>
                        <input
                            type="number"
                            min="0"
                            value={audioMeta.musicStartTime || ''}
                            onChange={(e) => handleMetaChange('musicStartTime', parseInt(e.target.value))}
                            className="audio-input"
                            placeholder="0"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-slate-500">End Time (s)</span>
                        <input
                            type="number"
                            min="0"
                            value={audioMeta.musicEndTime || ''}
                            onChange={(e) => handleMetaChange('musicEndTime', parseInt(e.target.value))}
                            className="audio-input"
                            placeholder="10"
                        />
                    </div>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={audioMeta.fadeInOut || false}
                        onChange={(e) => handleMetaChange('fadeInOut', e.target.checked)}
                        className="accent-[#106876]"
                    />
                    Fade In / Out
                </label>
            </div>
        </div>
    );
}
