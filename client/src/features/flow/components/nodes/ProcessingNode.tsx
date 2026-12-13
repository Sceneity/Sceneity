import React from 'react';
import { Scaling, Maximize2, Scissors, Film, Tv, Sliders, Terminal } from 'lucide-react';

export default function ProcessingNode({ node, config, state, onConfigChange }: any) {
    const isResize = node.type === 'image.resize';
    const isUpscale = node.type === 'image.upscale' || node.type === 'image_upscale';
    const isRemoveBg = node.type === 'image.remove_bg' || node.type === 'image_remove_bg';
    const isTrim = node.type === 'video.trim';
    const isVideoUpscale = node.type === 'video.upscale';
    const isAudioDsp = node.type === 'audio.dsp';
    const isFFmpeg = node.type === 'ffmpeg.transform';

    const outputs = state.outputs || {};

    return (
        <div className="flow-node-content-body">
            {/* ─── Image Resize ─── */}
            {isResize && (
                <div className="flow-node-grid-2">
                    <div className="flow-field-group">
                        <label className="flow-field-label">Width (px)</label>
                        <input
                            type="number"
                            className="flow-input"
                            value={config.width || 1920}
                            onChange={(e) => onConfigChange('width', parseInt(e.target.value))}
                        />
                    </div>
                    <div className="flow-field-group">
                        <label className="flow-field-label">Height (px)</label>
                        <input
                            type="number"
                            className="flow-input"
                            value={config.height || 1080}
                            onChange={(e) => onConfigChange('height', parseInt(e.target.value))}
                        />
                    </div>
                </div>
            )}

            {/* ─── Image Upscale ─── */}
            {isUpscale && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Maximize2 size={11} className="text-[#106876]" />
                        <span>Upscale Factor</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.factor || 2}
                        onChange={(e) => onConfigChange('factor', parseInt(e.target.value))}
                    >
                        <option value={2}>2x Super-Resolution (15 cr)</option>
                        <option value={4}>4x Ultra-Resolution (30 cr)</option>
                    </select>
                </div>
            )}

            {/* ─── Background Removal ─── */}
            {isRemoveBg && (
                <div className="flow-node-info-box">
                    <Scissors size={14} className="text-[#106876]" />
                    <span>Alpha cutout & transparent PNG export</span>
                </div>
            )}

            {/* ─── Video Trim ─── */}
            {isTrim && (
                <div className="flow-node-grid-2">
                    <div className="flow-field-group">
                        <label className="flow-field-label">Start Time (s)</label>
                        <input
                            type="number"
                            step="0.1"
                            className="flow-input"
                            value={config.startTime !== undefined ? config.startTime : 0}
                            onChange={(e) => onConfigChange('startTime', parseFloat(e.target.value))}
                        />
                    </div>
                    <div className="flow-field-group">
                        <label className="flow-field-label">End Time (s)</label>
                        <input
                            type="number"
                            step="0.1"
                            className="flow-input"
                            value={config.endTime !== undefined ? config.endTime : 5}
                            onChange={(e) => onConfigChange('endTime', parseFloat(e.target.value))}
                        />
                    </div>
                </div>
            )}

            {/* ─── Video Upscale ─── */}
            {isVideoUpscale && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Tv size={11} className="text-[#106876]" />
                        <span>Target Resolution</span>
                    </label>
                    <select
                        className="flow-select"
                        value={config.resolution || '4k'}
                        onChange={(e) => onConfigChange('resolution', e.target.value)}
                    >
                        <option value="2k">2K Quad HD (2560x1440)</option>
                        <option value="4k">4K Ultra HD (3840x2160)</option>
                    </select>
                </div>
            )}

            {/* ─── Audio DSP ─── */}
            {isAudioDsp && (
                <>
                    <div className="flow-field-group">
                        <div className="flow-node-slider-header">
                            <span className="flow-field-label">Volume Gain</span>
                            <span className="flow-node-slider-val">{(config.volume ?? 1.0).toFixed(1)}x</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.1"
                            value={config.volume ?? 1.0}
                            onChange={(e) => onConfigChange('volume', parseFloat(e.target.value))}
                            className="flow-slider"
                        />
                    </div>

                    <label className="flow-node-checkbox-row">
                        <input
                            type="checkbox"
                            id={`norm_${node.id}`}
                            checked={config.normalize !== false}
                            onChange={(e) => onConfigChange('normalize', e.target.checked)}
                            className="flow-node-checkbox"
                        />
                        <span>EBU R128 Loudness Normalization</span>
                    </label>
                </>
            )}

            {/* ─── FFmpeg Transform ─── */}
            {isFFmpeg && (
                <div className="flow-field-group">
                    <label className="flow-field-label">
                        <Terminal size={11} className="text-[#106876]" />
                        <span>FFmpeg Filter Arguments</span>
                    </label>
                    <input
                        type="text"
                        className="flow-input flow-node-code-input"
                        value={config.filterArgs || '-c:v copy -c:a copy'}
                        placeholder="-c:v copy -c:a copy"
                        onChange={(e) => onConfigChange('filterArgs', e.target.value)}
                    />
                </div>
            )}

            {/* Media Result Frame if processed */}
            {outputs.image && (
                <div className="flow-node-preview-box">
                    <img src={outputs.image} alt="Processed output" className="flow-node-media-img" />
                </div>
            )}
            {outputs.video && (
                <div className="flow-node-preview-box">
                    <video src={outputs.video} controls className="flow-node-media-video" />
                </div>
            )}
        </div>
    );
}
