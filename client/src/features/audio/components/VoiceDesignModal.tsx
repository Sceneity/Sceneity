import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Wand2, X, Check } from 'lucide-react';
import { audioService } from '../../../services/audioService';
import './AudioModals.css';

export default function VoiceDesignModal({ isOpen, onClose, onVoiceDesigned }: any) {
    const [name, setName] = useState('');
    const [gender, setGender] = useState('female');
    const [age, setAge] = useState('young');
    const [accent, setAccent] = useState('american');
    const [accentStrength, setAccentStrength] = useState(1.0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    if (!isOpen) return null;

    const handleDesign = async () => {
        if (!name.trim()) {
            setError('Please enter a name for your custom voice');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const payload = {
                name,
                gender,
                age,
                accent,
                accent_strength: accentStrength
            };

            const res = await audioService.designVoice(payload);

            if (res?.success) {
                setSuccess(true);
                if (onVoiceDesigned) onVoiceDesigned(res.voice);
                setTimeout(() => {
                    setSuccess(false);
                    onClose();
                }, 1500);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Failed to design voice');
        } finally {
            setLoading(false);
        }
    };

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content voice-clone-modal">
                <div className="audio-modal-header">
                    <h3><Wand2 className="icon-gold" size={20} /> AI Voice Design</h3>
                    <button type="button" className="close-btn" onClick={onClose}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    {success ? (
                        <div className="modal-success-state">
                            <Check size={48} className="success-icon" />
                            <h4>Voice Designed Successfully!</h4>
                            <p>Your designed voice is now ready in your Voice library.</p>
                        </div>
                    ) : (
                        <>
                            <div className="form-group">
                                <label>Voice Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. British Explorer, Young Tech Reviewer"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div className="form-group" style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ flex: 1 }}>
                                    <label>Gender</label>
                                    <select value={gender} onChange={(e) => setGender(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#f9fafb' }}>
                                        <option value="female">Female</option>
                                        <option value="male">Male</option>
                                    </select>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <label>Age</label>
                                    <select value={age} onChange={(e) => setAge(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#f9fafb' }}>
                                        <option value="young">Young</option>
                                        <option value="middle_aged">Middle Aged</option>
                                        <option value="old">Old</option>
                                    </select>
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Accent</label>
                                <select value={accent} onChange={(e) => setAccent(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#f9fafb' }}>
                                    <option value="american">American</option>
                                    <option value="british">British</option>
                                    <option value="african">African</option>
                                    <option value="australian">Australian</option>
                                    <option value="indian">Indian</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Accent Strength ({accentStrength.toFixed(1)})</label>
                                <input
                                    type="range"
                                    min="0.1"
                                    max="2.0"
                                    step="0.1"
                                    value={accentStrength}
                                    onChange={(e) => setAccentStrength(Number(e.target.value))}
                                    style={{ width: '100%' }}
                                />
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                                    <span>Subtle</span>
                                    <span>Exaggerated</span>
                                </div>
                            </div>

                            {error && <div className="modal-error">{error}</div>}
                        </>
                    )}
                </div>

                {!success && (
                    <div className="audio-modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>Cancel</button>
                        <button type="button" className="audio-primary-btn" onClick={handleDesign} disabled={loading || !name.trim()}>
                            {loading ? 'Designing...' : 'Generate Voice'}
                        </button>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}
