import React, { useRef } from 'react';
import { Upload, X, Sparkles, Image, CornerDownRight } from 'lucide-react';
import './ImageToVideoUpload.css';

export default function ImageToVideoUpload({
    mode,
    setMode,
    startImage,
    setStartImage,
    endImage,
    setEndImage,
    hasImportedSeed,
}: any) {
    const startInputRef = useRef<any>(null);
    const endInputRef = useRef<any>(null);

    const handleFileRead = (file: any, setter: any) => {
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            setter(e.target?.result);
        };
        reader.readAsDataURL(file);
    };

    const handleDrop = (e: any, setter: any) => {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileRead(file, setter);
    };

    return (
        <div className="i2v-container">
            {/* Mode Switcher */}
            <div className="i2v-mode-pills">
                <button
                    type="button"
                    className={`i2v-mode-pill ${mode === 'text2video' ? 'active' : ''}`}
                    onClick={() => setMode('text2video')}
                >
                    <Sparkles size={13} />
                    <span>Text to Video</span>
                </button>
                <button
                    type="button"
                    className={`i2v-mode-pill ${mode === 'img2video' ? 'active' : ''}`}
                    onClick={() => setMode('img2video')}
                >
                    <Image size={13} />
                    <span>Image to Video (I2V)</span>
                </button>
            </div>

            {/* Image Upload Slots when in I2V Mode */}
            {mode === 'img2video' && (
                <div className="i2v-upload-slots">
                    {hasImportedSeed && (
                        <div className="i2v-imported-badge">
                            <Sparkles size={12} />
                            <span>Imported from Image Studio Canvas</span>
                        </div>
                    )}

                    <div className="i2v-frames-grid">
                        {/* Start Frame */}
                        <div className="i2v-frame-slot">
                            <div className="i2v-slot-header">
                                <span className="i2v-slot-title">Start Frame (Required)</span>
                                {startImage && (
                                    <button
                                        type="button"
                                        className="i2v-slot-clear-btn"
                                        onClick={() => setStartImage(null)}
                                        title="Remove image"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>

                            {startImage ? (
                                <div className="i2v-preview-card">
                                    <img src={startImage} alt="Start frame" className="i2v-preview-img" />
                                    <button
                                        type="button"
                                        className="i2v-change-btn"
                                        onClick={() => startInputRef.current?.click()}
                                    >
                                        Change
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className="i2v-dropzone"
                                    onClick={() => startInputRef.current?.click()}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => handleDrop(e, setStartImage)}
                                >
                                    <Upload size={18} className="i2v-drop-icon" />
                                    <p className="i2v-drop-text">Click or drop start frame</p>
                                    <span className="i2v-drop-sub">PNG, JPG, WebP</span>
                                </div>
                            )}
                            <input
                                ref={startInputRef}
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => handleFileRead(e.target.files?.[0], setStartImage)}
                            />
                        </div>

                        {/* End Frame (Optional transition) */}
                        <div className="i2v-frame-slot">
                            <div className="i2v-slot-header">
                                <span className="i2v-slot-title">End Frame (Optional)</span>
                                {endImage && (
                                    <button
                                        type="button"
                                        className="i2v-slot-clear-btn"
                                        onClick={() => setEndImage(null)}
                                        title="Remove end image"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </div>

                            {endImage ? (
                                <div className="i2v-preview-card">
                                    <img src={endImage} alt="End frame" className="i2v-preview-img" />
                                    <button
                                        type="button"
                                        className="i2v-change-btn"
                                        onClick={() => endInputRef.current?.click()}
                                    >
                                        Change
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className="i2v-dropzone secondary"
                                    onClick={() => endInputRef.current?.click()}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => handleDrop(e, setEndImage)}
                                >
                                    <CornerDownRight size={16} className="i2v-drop-icon" />
                                    <p className="i2v-drop-text">Morph to End Frame</p>
                                    <span className="i2v-drop-sub">Smooth transition</span>
                                </div>
                            )}
                            <input
                                ref={endInputRef}
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                onChange={(e) => handleFileRead(e.target.files?.[0], setEndImage)}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
