import React from 'react';
import { ImagePlus } from 'lucide-react';
import { useImageStore } from '../hooks/useImageStore';
import { useReferences } from '../hooks/useReferences';
import StyleReferencePreview from './StyleReferencePreview';

const ReferencesPanel = () => {
    const {
        styleReference,
        isUploadingReference,
        uploadingImagePreview,
        referenceUploadProgress,
        referenceError
    } = useImageStore();

    const { openReferencePicker, removeStyleReference, setStyleStrength } = useReferences();

    const hasActiveReference = Boolean(styleReference?.url || styleReference?.image);
    const isUploading = isUploadingReference && Boolean(uploadingImagePreview);

    return (
        <div className="controls-section style-reference-section">
            <div className="style-reference-heading">
                <div className="style-reference-title-wrap">
                    <span className="controls-label">Style Reference</span>
                    <p>Guide the look, texture, and mood of your generated image.</p>
                </div>
                <span className="style-reference-optional">Optional</span>
            </div>

            {hasActiveReference || isUploading ? (
                <StyleReferencePreview
                    styleReference={styleReference}
                    isUploadingReference={isUploadingReference}
                    uploadingImagePreview={uploadingImagePreview}
                    referenceUploadProgress={referenceUploadProgress}
                    onOpenPicker={openReferencePicker}
                    onRemove={removeStyleReference}
                    onStrengthChange={setStyleStrength}
                />
            ) : (
                <button
                    className="style-reference-empty"
                    type="button"
                    onClick={openReferencePicker}
                    aria-label="Add style reference"
                >
                    <span className="style-reference-empty-icon">
                        <ImagePlus size={18} />
                    </span>
                    <span className="style-reference-empty-text">
                        <strong>Add style reference</strong>
                        <small>Choose a preset or upload custom image</small>
                    </span>
                </button>
            )}

            {referenceError && (
                <p className="style-reference-error" role="alert">
                    {referenceError}
                </p>
            )}
        </div>
    );
};

export default React.memo(ReferencesPanel);
