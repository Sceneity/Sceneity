import { useState } from 'react';
import { Globe, Sparkles, Languages } from 'lucide-react';
import axios from 'axios';
import { useAudioContext } from '../context/useAudioContext';
import './DubbingPanel.css';

const LANGUAGES = [
    'Spanish', 'French', 'German', 'Hindi', 'Japanese', 'Italian', 
    'Portuguese', 'Mandarin Chinese', 'Russian', 'Arabic', 'Korean', 'Dutch'
];

export default function DubbingPanel() {
    const { history, requestPlayback, selectedItem } = useAudioContext();
    const [text, setText] = useState('Welcome to our AI platform. Experience next-generation audio synthesis in real-time.');
    const [targetLanguage, setTargetLanguage] = useState('Spanish');
    const [loading, setLoading] = useState(false);
    const [translatedResult, setTranslatedResult] = useState<any>(null);
    const [error, setError] = useState('');

    const handleDubbing = async () => {
        if (!text.trim()) {
            setError('Please enter text or select a track to dub');
            return;
        }

        setLoading(true);
        setError('');
        setTranslatedResult(null);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/dubbing/translate', {
                text,
                targetLanguage,
                audioUrl: selectedItem?.audio_url || ''
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success) {
                setTranslatedResult(res.data.translatedText);
                const newItem = {
                    id: Date.now(),
                    title: `Dubbed (${targetLanguage})`,
                    audio_url: res.data.audioUrl,
                    genre: 'Dubbed Speech',
                    duration: 15,
                    created_at: new Date().toISOString()
                };
                history.addGeneratedItem(newItem);
                requestPlayback(newItem);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to generate dubbed audio');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="audio-panel-shell audio-sheet-content">
            <div className="audio-panel-header">
                <div className="audio-panel-title">
                    <div className="creator-icon"><Globe size={20} /></div>
                    <div><h2>Speech Translation & Dubbing</h2></div>
                </div>
            </div>

            <div className="audio-tab-form-body">
                <div className="audio-field-group">
                    <label className="audio-field-label">Target Language</label>
                    <select
                        className="audio-panel-input"
                        value={targetLanguage}
                        onChange={(e) => setTargetLanguage(e.target.value)}
                    >
                        {LANGUAGES.map(lang => (
                            <option key={lang} value={lang}>{lang}</option>
                        ))}
                    </select>
                </div>

                <div className="audio-field-group">
                    <label className="audio-field-label">Source Script / Text</label>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Enter text to translate and dub into target language..."
                        className="audio-prompt audio-clean-textarea"
                    />
                </div>

                {translatedResult && (
                    <div className="translated-result-card">
                        <div className="translated-result-header">
                            <Languages size={16} /> Translated Output ({targetLanguage})
                        </div>
                        <p className="translated-result-text">{translatedResult}</p>
                    </div>
                )}

                {error && <div className="audio-error-msg">{error}</div>}
            </div>

            <div className="audio-panel-action-row">
                <button
                    type="button"
                    className="audio-panel-btn"
                    onClick={handleDubbing}
                    disabled={loading}
                >
                    {loading ? <span className="spin-loader"></span> : <Sparkles size={16} />}
                    <span>{loading ? 'Translating & Dubbing...' : 'Generate Dubbed Audio'}</span>
                </button>
            </div>
        </div>
    );
}
