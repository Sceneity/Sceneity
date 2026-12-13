import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Mic, Upload, X, Sparkles, Check, FileAudio } from 'lucide-react';
import axios from 'axios';
import AudioRecorder from './AudioRecorder';
import './AudioModals.css';

export default function VoiceCloneModal({ isOpen, onClose, onVoiceCloned }: any) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [file, setFile] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    if (!isOpen) return null;

    const handleFileChange = (e: any) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleClone = async () => {
        if (!name.trim()) {
            setError('Please enter a name for your custom voice');
            return;
        }
        if (!file) {
            setError('Please upload or record a clear audio sample (10-60 seconds)');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('description', description);
            formData.append('sample', file);

            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/voice-clone', formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (res.data?.success) {
                setSuccess(true);
                if (onVoiceCloned) onVoiceCloned(res.data.voice);
                setTimeout(() => {
                    setSuccess(false);
                    onClose();
                }, 1500);
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to clone voice');
        } finally {
            setLoading(false);
        }
    };

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content voice-clone-modal">
                <div className="audio-modal-header">
                    <h3><Sparkles className="icon-gold" size={20} /> Instant AI Voice Cloning</h3>
                    <button type="button" className="close-btn" onClick={onClose}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    {success ? (
                        <div className="modal-success-state">
                            <Check size={48} className="success-icon" />
                            <h4>Voice Cloned Successfully!</h4>
                            <p>Your custom voice is now ready in your Voice library.</p>
                        </div>
                    ) : (
                        <>
                            <div className="form-group">
                                <label>Voice Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. My Voice Profile, Narrator Mark"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label>Description (Optional)</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Professional podcast host tone"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label>Record Voice Sample (Live Mic)</label>
                                <AudioRecorder
                                    maxSeconds={60}
                                    label="Record 15-60s Voice Sample"
                                    onRecordingComplete={(blob: any, recordedFile: any) => setFile(recordedFile)}
                                />
                            </div>

                            <div style={{ textAlign: 'center', margin: '4px 0 10px', fontSize: '12px', color: '#9ca3af', fontWeight: 600 }}>OR UPLOAD SAMPLE FILE</div>

                            <div className="form-group">
                                <div className="upload-box">
                                    <input type="file" accept="audio/*" id="voice-sample-input" onChange={handleFileChange} hidden />
                                    <label htmlFor="voice-sample-input" className="upload-label">
                                        <Upload size={20} />
                                        <span>{file ? file.name : 'Click or drop audio sample (MP3/WAV, 10-60s)'}</span>
                                    </label>
                                </div>
                            </div>

                            {error && <div className="audio-error-msg">{error}</div>}

                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={onClose} disabled={loading}>Cancel</button>
                                <button type="button" className="btn-primary" onClick={handleClone} disabled={loading}>
                                    {loading ? 'Cloning Voice...' : 'Clone Voice Profile'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}
