import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, X, Trash2, Plus, Loader } from 'lucide-react';
import { audioService } from '../../../services/audioService';
import './AudioModals.css';

export default function PronunciationModal({ isOpen, onClose }: any) {
    const [pronunciations, setPronunciations] = useState<any[]>([]);
    const [word, setWord] = useState('');
    const [alias, setAlias] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            loadPronunciations();
        }
    }, [isOpen]);

    const loadPronunciations = async () => {
        try {
            setLoading(true);
            const res = await audioService.getPronunciations();
            if (res?.success) {
                setPronunciations(res.pronunciations || []);
            }
        } catch {
            setError('Failed to load pronunciations');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (e: any) => {
        e.preventDefault();
        if (!word.trim() || !alias.trim()) return;

        try {
            setError('');
            const res = await audioService.addPronunciation({ word, alias });
            if (res?.success) {
                setPronunciations([res.pronunciation, ...pronunciations]);
                setWord('');
                setAlias('');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to add pronunciation');
        }
    };

    const handleRemove = async (id: any) => {
        try {
            await audioService.removePronunciation(id);
            setPronunciations(pronunciations.filter(p => p.id !== id));
        } catch {
            setError('Failed to remove pronunciation');
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content voice-clone-modal">
                <div className="audio-modal-header">
                    <h3><BookOpen className="icon-gold" size={20} /> Pronunciation Dictionary</h3>
                    <button type="button" className="close-btn" onClick={onClose}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '16px' }}>
                        Teach the AI how to pronounce specific words, names, or acronyms by providing a phonetic alias.
                    </p>

                    <form onSubmit={handleAdd} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                        <input
                            type="text"
                            placeholder="Word (e.g. AI)"
                            value={word}
                            onChange={(e) => setWord(e.target.value)}
                            style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #e5e7eb' }}
                        />
                        <input
                            type="text"
                            placeholder="Sounds like (e.g. Ay Eye)"
                            value={alias}
                            onChange={(e) => setAlias(e.target.value)}
                            style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #e5e7eb' }}
                        />
                        <button type="submit" disabled={!word.trim() || !alias.trim()} className="btn-secondary" style={{ padding: '8px 12px' }}>
                            <Plus size={16} />
                        </button>
                    </form>

                    {error && <div className="modal-error" style={{ marginBottom: '12px' }}>{error}</div>}

                    <div className="pronunciations-list" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '20px' }}><Loader className="spin" size={24} /></div>
                        ) : pronunciations.length === 0 ? (
                            <p style={{ textAlign: 'center', color: '#9ca3af', padding: '20px 0' }}>No custom pronunciations added yet.</p>
                        ) : (
                            pronunciations.map(p => (
                                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: '#f9fafb', borderRadius: '6px', marginBottom: '8px', border: '1px solid #f3f4f6' }}>
                                    <div>
                                        <strong style={{ color: '#111827' }}>{p.word}</strong>
                                        <span style={{ margin: '0 8px', color: '#9ca3af' }}>→</span>
                                        <span style={{ color: '#4b5563' }}>{p.alias}</span>
                                    </div>
                                    <button onClick={() => handleRemove(p.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="audio-modal-footer">
                    <button type="button" className="audio-primary-btn" onClick={onClose}>Done</button>
                </div>
            </div>
        </div>,
        document.body
    );
}
