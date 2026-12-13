import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Share2, Download, Film, ExternalLink, CheckCircle2 } from 'lucide-react';

export default function OutputNode({ node, config, state, onConfigChange }: any) {
    const navigate = useNavigate();

    const isSaveAsset = node.type === 'output.save_asset';
    const isExport = node.type === 'output.export';
    const isDownload = node.type === 'output.download';
    const isTimeline = node.type === 'output.send_to_project' || node.type === 'timeline_output';
    const isPreview = node.type === 'media_preview';

    const outputs = state.outputs || {};
    const previewUrl = outputs.previewUrl || outputs.url || outputs.image || outputs.video || outputs.audio || outputs.downloadUrl;

    return (
        <div className="flow-node-content-body">
            {/* ─── Save Asset ─── */}
            {isSaveAsset && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Save size={11} className="text-[#106876]" />
                            <span>Vault Asset Name</span>
                        </label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.assetName || 'Generated Flow Asset'}
                            onChange={(e) => onConfigChange('assetName', e.target.value)}
                        />
                    </div>

                    {outputs.saved && (
                        <div className="flow-node-status-banner success">
                            <CheckCircle2 size={14} className="text-emerald-600" />
                            <span>Saved to Sceneity Vault</span>
                        </div>
                    )}
                </>
            )}

            {/* ─── Export Asset ─── */}
            {isExport && (
                <div className="flow-node-grid-2">
                    <div className="flow-field-group">
                        <label className="flow-field-label">Format</label>
                        <select
                            className="flow-select"
                            value={config.format || 'mp4'}
                            onChange={(e) => onConfigChange('format', e.target.value)}
                        >
                            <option value="mp4">MP4 Video</option>
                            <option value="png">PNG Image</option>
                            <option value="webp">WebP Image</option>
                            <option value="wav">WAV Audio</option>
                        </select>
                    </div>
                    <div className="flow-field-group">
                        <label className="flow-field-label">Resolution</label>
                        <select
                            className="flow-select"
                            value={config.resolution || '1080p'}
                            onChange={(e) => onConfigChange('resolution', e.target.value)}
                        >
                            <option value="720p">720p HD</option>
                            <option value="1080p">1080p Full HD</option>
                            <option value="4k">4K Ultra HD</option>
                        </select>
                    </div>
                </div>
            )}

            {/* ─── Direct Download ─── */}
            {isDownload && (
                <>
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Download size={11} className="text-[#106876]" />
                            <span>Download Filename</span>
                        </label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.filename || 'flow_output'}
                            onChange={(e) => onConfigChange('filename', e.target.value)}
                        />
                    </div>

                    {previewUrl && (
                        <a
                            href={previewUrl}
                            download={config.filename || 'flow_output'}
                            className="flow-btn flow-btn-primary"
                        >
                            <Download size={13} />
                            <span>Download Rendered Asset</span>
                        </a>
                    )}
                </>
            )}

            {/* ─── Timeline / Video Editor Handoff ─── */}
            {isTimeline && (
                <div className="flow-field-group">
                    <div className="flow-field-group">
                        <label className="flow-field-label">
                            <Film size={11} className="text-[#106876]" />
                            <span>Timeline Track Label</span>
                        </label>
                        <input
                            type="text"
                            className="flow-input"
                            value={config.label || 'Master Composition'}
                            onChange={(e) => onConfigChange('label', e.target.value)}
                        />
                    </div>

                    <button
                        type="button"
                        className="flow-btn flow-btn-primary"
                        onClick={() => navigate('/video-editor')}
                    >
                        <ExternalLink size={13} />
                        <span>Open in Video Editor</span>
                    </button>
                </div>
            )}

            {/* ─── Universal Preview Box ─── */}
            {(isPreview || previewUrl) && previewUrl && (
                <div className="flow-node-preview-box">
                    {outputs.type === 'video' || previewUrl.match(/\.(mp4|webm)/i) ? (
                        <video src={previewUrl} controls className="flow-node-media-video" />
                    ) : outputs.type === 'audio' || previewUrl.match(/\.(mp3|wav|ogg)/i) ? (
                        <audio src={previewUrl} controls className="flow-node-media-audio" />
                    ) : (
                        <img src={previewUrl} alt="Flow Output" className="flow-node-media-img" />
                    )}
                </div>
            )}
        </div>
    );
}
