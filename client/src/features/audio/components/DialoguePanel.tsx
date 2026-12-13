import { useState } from 'react';
import { Users, Plus, Trash2, Sparkles } from 'lucide-react';
import axios from 'axios';
import { useAudioContext } from '../context/useAudioContext';
import './DialoguePanel.css';

const VOICE_OPTIONS = [
    { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (US Female)' },
    { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam (US Male)' },
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Soft Female)' },
    { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (Clear Male)' },
    { id: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli (Story Female)' }
];

export default function DialoguePanel() {
    const { history, requestPlayback } = useAudioContext();
    const [title, setTitle] = useState('Podcast Intro Scene');
    const [lines, setLines] = useState([
        { speaker: 'Host (Rachel)', voiceId: '21m00Tcm4TlvDq8ikWAM', text: 'Welcome back to Sceneity AI Podcast! Today we have an exciting guest.' },
        { speaker: 'Guest (Adam)', voiceId: 'pNInz6obpgDQGcFmaJgB', text: 'Thanks for having me, Rachel! Excited to discuss next-gen AI creative tools.' }
    ]);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');

    const handleAddLine = () => {
        setLines([
            ...lines,
            { speaker: 'Host (Rachel)', voiceId: '21m00Tcm4TlvDq8ikWAM', text: '' }
        ]);
    };

    const handleLineChange = (index: number, field: 'speaker' | 'voiceId' | 'text', value: string) => {
        const updated = [...lines];
        if (updated[index]) {
            updated[index][field] = value;
        }
        setLines(updated);
    };

    const handleRemoveLine = (index: number) => {
        setLines(lines.filter((_, i) => i !== index));
    };

    const handleGenerateDialogue = async () => {
        if (lines.some(l => !l.text.trim())) {
            setError('Please complete text for all dialogue lines');
            return;
        }

        setGenerating(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/dialogue/generate', {
                title,
                script: lines
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success) {
                const newItem = {
                    id: res.data.dialogue?.id || Date.now(),
                    title,
                    audio_url: res.data.audioUrl,
                    genre: 'Dialogue',
                    duration: res.data.dialogue?.duration || 12,
                    created_at: new Date().toISOString()
                };
                history.addGeneratedItem(newItem);
                requestPlayback(newItem);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate multi-voice dialogue');
        } finally {
            setGenerating(false);
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content">
            <div className="audio-panel-header">
                <div className="audio-panel-title">
                    <div className="creator-icon"><Users size={20} /></div>
                    <div><h2>Multi-Voice Dialogue Studio</h2></div>
                </div>
            </div>

            <div className="audio-tab-form-body">
                <div className="audio-field-group">
                    <label className="audio-field-label">Scene / Project Title</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Interview Episode #1"
                        className="audio-panel-input"
                    />
                </div>

                <div className="dialogue-lines-container">
                    {lines.map((line, idx) => (
                        <div key={idx} className="dialogue-line-card">
                            <div className="line-header">
                                <input
                                    type="text"
                                    className="dialogue-speaker-input"
                                    placeholder="Speaker Name"
                                    value={line.speaker}
                                    onChange={(e) => handleLineChange(idx, 'speaker', e.target.value)}
                                />
                                <select
                                    className="dialogue-voice-select"
                                    value={line.voiceId}
                                    onChange={(e) => handleLineChange(idx, 'voiceId', e.target.value)}
                                >
                                    {VOICE_OPTIONS.map(v => (
                                        <option key={v.id} value={v.id}>{v.name}</option>
                                    ))}
                                </select>
                                <button type="button" className="dialogue-remove-btn" onClick={() => handleRemoveLine(idx)} title="Remove line">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                            <textarea
                                placeholder="Enter dialogue line..."
                                value={line.text}
                                onChange={(e) => handleLineChange(idx, 'text', e.target.value)}
                                className="dialogue-textarea"
                            />
                        </div>
                    ))}
                </div>

                <button type="button" className="add-line-btn" onClick={handleAddLine}>
                    <Plus size={16} /> Add Dialogue Line
                </button>

                {error && <div className="audio-error-msg">{error}</div>}
            </div>

            <div className="audio-panel-action-row">
                <button
                    type="button"
                    className="audio-panel-btn"
                    onClick={handleGenerateDialogue}
                    disabled={generating}
                >
                    {generating ? <span className="spin-loader"></span> : <Sparkles size={16} />}
                    <span>{generating ? 'Generating Dialogue...' : 'Generate Multi-Voice Dialogue'}</span>
                </button>
            </div>
        </div>
    );
}
