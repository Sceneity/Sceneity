import { useState } from 'react';
import { SlidersHorizontal, Radio, Sparkles } from 'lucide-react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import { ENHANCE_PRESETS } from '../constants/presets';
import { useAudioContext } from '../context/useAudioContext';
import { resolveAudioUrl } from '../utils/mediaUtils';
import axios from 'axios';
import './EnhancePanel.css';

export default function EnhancePanel() {
    const { enhance, selectedItem, history, requestPlayback } = useAudioContext();
    const [reverbRoom, setReverbRoom] = useState('hall');
    const [spatialLoading, setSpatialLoading] = useState(false);

    const handleSpatial8D = async () => {
        if (!selectedItem?.audio_url) return;
        setSpatialLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('/api/audio/spatial-8d', {
                audioUrl: selectedItem.audio_url,
                speed: 0.12,
                reverb: reverbRoom
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.data?.success) {
                const newItem = {
                    id: Date.now(),
                    title: `${selectedItem.title || 'Audio'} (8D Spatial)`,
                    audio_url: res.data.audioUrl,
                    genre: '8D Spatial Audio',
                    duration: selectedItem.duration || 30,
                    created_at: new Date().toISOString()
                };
                history.addGeneratedItem(newItem);
                requestPlayback(newItem);
            }
        } catch (err) {
            console.error('8D Spatial processing error:', err);
        } finally {
            setSpatialLoading(false);
        }
    };

    return (
        <div className="audio-panel-shell enhance-mobile-panel audio-sheet-content audio-sheet-content-enhance">
            <div className="audio-panel-header">
                <div className="audio-panel-title"><div className="creator-icon"><SlidersHorizontal size={20} /></div><div><h2>Enhance & 8D Spatial Studio</h2></div></div>
            </div>
            <div className="enhance-panel audio-tab-form-body">
                <div className="audio-field-group">
                    <label className="audio-field-label">Title</label>
                    <input type="text" value={enhance.title} onChange={(event) => enhance.setTitle(event.target.value)} placeholder="Name your enhanced audio..." disabled={enhance.loading} className="audio-panel-input" />
                </div>
                <div className="enhance-source-card">
                    <span>Selected audio</span>
                    <strong>{selectedItem?.title || 'Select generated audio from the queue'}</strong>
                    <small>{selectedItem?.audio_url ? selectedItem.genre || selectedItem.provider || 'Ready to enhance' : 'Music, voice, or sound effects with audio can be enhanced.'}</small>
                    {selectedItem?.audio_url && <audio controls src={resolveAudioUrl(selectedItem.audio_url)} />}
                    {selectedItem?.audio_url && selectedItem?.id && (
                        <button type="button" className="enhance-source-download-btn" onClick={(event) => history.download(selectedItem, event)} disabled={history.downloadingId === selectedItem.id}>
                            {history.downloadingId === selectedItem.id ? <FiLoader className="spin" size={15} /> : <FiDownload size={16} strokeWidth={2.2} />}
                            <span>{history.downloadingId === selectedItem.id ? 'Preparing download' : 'Download selected audio'}</span>
                        </button>
                    )}
                </div>

                <div className="enhance-preset-grid" aria-label="Enhancement presets">
                    {ENHANCE_PRESETS.map((preset) => (
                        <button key={preset.id} type="button" className={enhance.preset === preset.id ? 'active' : ''} onClick={() => enhance.setPreset(preset.id)} disabled={enhance.loading}>
                            <strong>{preset.label}</strong><span>{preset.detail}</span>
                        </button>
                    ))}
                </div>

                {/* Spatial 3D / 8D Reverb Section */}
                <div className="spatial-8d-card">
                    <div className="spatial-8d-header">
                        <span className="spatial-8d-title">
                            <Radio size={18} color="#6b7280" /> Spatial 8D Circular Panning
                        </span>
                        <select
                            value={reverbRoom}
                            onChange={(e) => setReverbRoom(e.target.value)}
                            className="spatial-reverb-select"
                        >
                            <option value="hall">Concert Hall</option>
                            <option value="studio">Studio</option>
                            <option value="cathedral">Cathedral</option>
                            <option value="cave">Cave Echo</option>
                        </select>
                    </div>

                    <button
                        type="button"
                        className="spatial-generate-btn"
                        onClick={handleSpatial8D}
                        disabled={!selectedItem?.audio_url || spatialLoading}
                    >
                        {spatialLoading ? <span className="spin-loader"></span> : <Sparkles size={16} />}
                        {spatialLoading ? 'Processing Spatial Audio...' : 'Generate 8D Spatial Audio'}
                    </button>
                </div>
            </div>

            <div className="audio-panel-action-row">
                <button className="audio-panel-btn" onClick={enhance.enhanceAudio} disabled={!selectedItem?.audio_url || enhance.loading}>
                    {enhance.loading ? <FiLoader className="spin" size={17} /> : <SlidersHorizontal size={17} />}
                    <span>{enhance.loading ? 'Enhancing' : 'Enhance audio (Standard FX)'}</span>
                </button>
            </div>
        </div>
    );
}
