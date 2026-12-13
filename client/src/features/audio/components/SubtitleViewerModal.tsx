import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Download, Copy, X, Check } from 'lucide-react';
import axios from 'axios';
import './AudioModals.css';

export default function SubtitleViewerModal({ isOpen, onClose, audioTrack }: any) {
    const [srt, setSrt] = useState('');
    const [vtt, setVtt] = useState('');
    const [transcript, setTranscript] = useState('');
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('srt');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (isOpen && audioTrack) {
            fetchSubtitles();
        }
    }, [isOpen, audioTrack]);

    const fetchSubtitles = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/transcribe', {
                audioId: audioTrack?.id,
                text: audioTrack?.prompt || audioTrack?.title || 'Generated Audio Track',
                language: 'en'
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success) {
                setSrt(res.data.srt || '');
                setVtt(res.data.vtt || '');
                setTranscript(res.data.transcript || '');
            }
        } catch (err) {
            console.error('Subtitle generation error:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = () => {
        const textToCopy = activeTab === 'srt' ? srt : activeTab === 'vtt' ? vtt : transcript;
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleDownload = (format: any) => {
        const content = format === 'srt' ? srt : vtt;
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `subtitles-${audioTrack?.id || 'track'}.${format}`;
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="audio-modal-overlay">
            <div className="audio-modal-content subtitle-modal">
                <div className="audio-modal-header">
                    <h3><FileText className="icon-gold" size={20} /> Auto Subtitle & SRT Generator</h3>
                    <button type="button" className="close-btn" onClick={onClose}><X size={18} /></button>
                </div>

                <div className="audio-modal-body">
                    <div className="subtitle-tab-bar">
                        <button type="button" className={`sub-tab ${activeTab === 'srt' ? 'active' : ''}`} onClick={() => setActiveTab('srt')}>SubRip (.SRT)</button>
                        <button type="button" className={`sub-tab ${activeTab === 'vtt' ? 'active' : ''}`} onClick={() => setActiveTab('vtt')}>WebVTT (.VTT)</button>
                        <button type="button" className={`sub-tab ${activeTab === 'text' ? 'active' : ''}`} onClick={() => setActiveTab('text')}>Plain Text</button>
                    </div>

                    {loading ? (
                        <div className="subtitle-loading">Generating timestamped captions...</div>
                    ) : (
                        <pre className="subtitle-code-box">
                            {activeTab === 'srt' && (srt || 'No SRT generated')}
                            {activeTab === 'vtt' && (vtt || 'No VTT generated')}
                            {activeTab === 'text' && (transcript || 'No transcript available')}
                        </pre>
                    )}

                    <div className="modal-actions">
                        <button type="button" className="btn-secondary" onClick={handleCopy}>
                            {copied ? <Check size={16} /> : <Copy size={16} />}
                            {copied ? 'Copied!' : 'Copy to Clipboard'}
                        </button>
                        <button type="button" className="btn-primary" onClick={() => handleDownload('srt')}>
                            <Download size={16} /> Download .SRT
                        </button>
                        <button type="button" className="btn-primary" onClick={() => handleDownload('vtt')}>
                            <Download size={16} /> Download .VTT
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
