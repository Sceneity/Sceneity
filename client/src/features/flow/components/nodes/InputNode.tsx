import React from 'react';
import { Type, Image, Video, Volume2, FileText, UserCheck } from 'lucide-react';

export default function InputNode({ node, config, state, onConfigChange }: any) {
    const isPrompt = node.type === 'text.input' || node.type === 'prompt_input';
    const isImage = node.type === 'image.input' || node.type === 'image_input';
    const isVideo = node.type === 'video.input';
    const isAudio = node.type === 'audio.input';
    const isFile = node.type === 'file.input';
    const isCharacter = node.type === 'character_input';

    return (
        <div className="flow-node-content-body">
            {/* ─── Text / Prompt Input ─── */}
            {isPrompt && (
                <div className="flow-field-group">
                    <div className="flow-field-label-row">
                        <label className="flow-field-label">
                            <Type size={11} className="text-[#106876]" />
                            <span>Input Text / Prompt</span>
                        </label>
                        <span className="flow-field-hint">Supports &#123;var&#125;</span>
                    </div>
                    <textarea
                        rows={3}
                        className="flow-textarea"
                        value={config.text || config.prompt || ''}
                        placeholder="Enter text or dynamic {variable} tokens..."
                        onChange={(e) => {
                            onConfigChange('text', e.target.value);
                            onConfigChange('prompt', e.target.value);
                        }}
                    />
                </div>
            )}

            {/* ─── Image Input ─── */}
            {isImage && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Image size={11} className="text-emerald-600" />
                        <span>Image Source URL</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.url || ''}
                        placeholder="https://... or upload image"
                        onChange={(e) => onConfigChange('url', e.target.value)}
                    />
                    {config.url && (
                        <div className="flow-node-media-box">
                            <img src={config.url} alt="Image Input Preview" className="flow-node-media-img" />
                        </div>
                    )}
                </div>
            )}

            {/* ─── Video Input ─── */}
            {isVideo && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Video size={11} className="text-purple-600" />
                        <span>Video Source URL</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.url || ''}
                        placeholder="https://... mp4 or webm"
                        onChange={(e) => onConfigChange('url', e.target.value)}
                    />
                    {config.url && (
                        <div className="flow-node-media-box">
                            <video src={config.url} controls className="flow-node-media-video" />
                        </div>
                    )}
                </div>
            )}

            {/* ─── Audio Input ─── */}
            {isAudio && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Volume2 size={11} className="text-amber-600" />
                        <span>Audio Source URL</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.url || ''}
                        placeholder="https://... mp3 or wav"
                        onChange={(e) => onConfigChange('url', e.target.value)}
                    />
                    {config.url && (
                        <audio src={config.url} controls className="flow-node-media-audio" />
                    )}
                </div>
            )}

            {/* ─── File Input ─── */}
            {isFile && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <FileText size={11} className="text-slate-600" />
                        <span>File Path / Name</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input"
                        value={config.filename || 'document.txt'}
                        placeholder="document.txt"
                        onChange={(e) => onConfigChange('filename', e.target.value)}
                    />
                </div>
            )}

            {/* ─── Character Input ─── */}
            {isCharacter && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <UserCheck size={11} className="text-rose-600" />
                        <span>Persistent Character</span>
                    </label>
                    <div className="flow-node-card-subbox">
                        <div className="flow-node-card-subbox-title">
                            {config.character?.name || 'Character Vault'}
                        </div>
                        <div className="flow-node-card-subbox-desc">
                            Auto-syncs face embeddings & wardrobe style
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
