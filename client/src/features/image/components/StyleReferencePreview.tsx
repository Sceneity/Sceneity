import React from 'react';
import { FiX, FiRefreshCw, FiSliders, FiCheck } from 'react-icons/fi';

const StyleReferencePreview = ({
    styleReference,
    isUploadingReference,
    uploadingImagePreview,
    referenceUploadProgress,
    onOpenPicker,
    onRemove,
    onStrengthChange
}: any) => {
    if (isUploadingReference && uploadingImagePreview) {
        return (
            <div className="style-ref-preview-card is-uploading" aria-live="polite">
                <div className="style-ref-preview-media">
                    <img src={uploadingImagePreview} alt="Uploading reference" />
                </div>
                <div className="style-ref-preview-content">
                    <div className="style-ref-preview-header">
                        <strong>Uploading reference…</strong>
                        <span className="style-ref-type-badge is-loading">{referenceUploadProgress}%</span>
                    </div>
                    <div className="style-ref-progress-track">
                        <div
                            className="style-ref-progress-fill"
                            style={{ width: `${referenceUploadProgress}%` }}
                        />
                    </div>
                </div>
            </div>
        );
    }

    if (!styleReference || !styleReference.url) {
        return null;
    }

    const isPreset = styleReference.type === 'preset' || Boolean(styleReference.presetId);
    const strengthPercent = Math.round((styleReference.strength ?? 0.75) * 100);
    const thumbUrl = styleReference.thumbnail || styleReference.url || styleReference.image;

    return (
        <div className="style-ref-preview-card">
            <div className="style-ref-preview-media">
                <img src={thumbUrl} alt={styleReference.name || 'Selected style reference'} />
                <span className="style-ref-check-badge">
                    <FiCheck size={11} />
                </span>
            </div>

            <div className="style-ref-preview-content">
                <div className="style-ref-preview-header">
                    <div className="style-ref-preview-title-wrap">
                        <strong className="style-ref-preview-title">
                            {styleReference.name || 'Style reference'}
                        </strong>
                        <span className={`style-ref-type-badge ${isPreset ? 'is-preset' : 'is-upload'}`}>
                            {isPreset ? (styleReference.category || 'Preset') : 'Custom Upload'}
                        </span>
                    </div>

                    <div className="style-ref-preview-actions">
                        <button
                            type="button"
                            className="style-ref-action-btn"
                            onClick={onOpenPicker}
                            title="Change style reference"
                            aria-label="Change style reference"
                        >
                            <FiRefreshCw size={14} />
                        </button>
                        <button
                            type="button"
                            className="style-ref-action-btn is-danger"
                            onClick={onRemove}
                            title="Remove style reference"
                            aria-label="Remove style reference"
                        >
                            <FiX size={14} />
                        </button>
                    </div>
                </div>

                {/* Reference Strength Control */}
                <div className="style-ref-strength-control">
                    <div className="style-ref-strength-labels">
                        <span><FiSliders size={12} /> Influence Strength</span>
                        <strong>{strengthPercent}%</strong>
                    </div>
                    <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={strengthPercent}
                        onChange={(e) => onStrengthChange && onStrengthChange(Number(e.target.value) / 100)}
                        className="style-ref-strength-slider"
                        aria-label="Style influence strength"
                    />
                </div>
            </div>
        </div>
    );
};

export default React.memo(StyleReferencePreview);
