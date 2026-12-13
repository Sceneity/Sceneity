import React, { useRef, useState } from 'react';
import { FiUploadCloud, FiAlertCircle, FiCheck, FiLoader } from 'react-icons/fi';
import { Image as ImageIcon } from 'lucide-react';
import { useImageStore } from '../hooks/useImageStore';
import { useReferences } from '../hooks/useReferences';

const StyleReferenceUpload = () => {
    const {
        isUploadingReference,
        uploadingImagePreview,
        referenceUploadProgress,
        referenceError,
        styleReference
    } = useImageStore();
    const { uploadFile } = useReferences();
    const fileInputRef = useRef<any>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isUploadingReference) setIsDragging(true);
    };

    const handleDragLeave = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (isUploadingReference) return;

        const file = e.dataTransfer.files?.[0];
        if (file) {
            uploadFile(file);
        }
    };

    const handleFileChange = (e: any) => {
        const file = e.target.files?.[0];
        if (file) {
            uploadFile(file);
        }
        e.target.value = '';
    };

    const isCurrentUploadActive = styleReference?.type === 'upload' && styleReference?.url;

    return (
        <div className="style-ref-upload-container">
            <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isUploadingReference}
            />

            <div
                className={`style-ref-dropzone ${isDragging ? 'is-dragging' : ''} ${isUploadingReference ? 'is-uploading' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !isUploadingReference && fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                    }
                }}
            >
                {isUploadingReference ? (
                    <div className="style-ref-upload-state">
                        {uploadingImagePreview ? (
                            <div className="style-ref-upload-preview-wrap">
                                <img src={uploadingImagePreview} alt="Uploading preview" />
                                <div className="style-ref-upload-spinner-overlay">
                                    <FiLoader className="spinner-icon" size={24} />
                                </div>
                            </div>
                        ) : (
                            <div className="style-ref-upload-icon-wrap is-pulse">
                                <FiUploadCloud size={28} />
                            </div>
                        )}
                        <div className="style-ref-upload-text">
                            <strong>Uploading style reference…</strong>
                            <span>{referenceUploadProgress}% complete</span>
                        </div>
                        <div className="style-ref-progress-track">
                            <div
                                className="style-ref-progress-fill"
                                style={{ width: `${referenceUploadProgress}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="style-ref-empty-upload-state">
                        <div className="style-ref-upload-icon-wrap">
                            <FiUploadCloud size={26} />
                        </div>
                        <div className="style-ref-upload-text">
                            <strong>Choose an image or drag & drop here</strong>
                            <span>JPG, PNG, or WebP · Up to 10 MB</span>
                        </div>
                        <button
                            type="button"
                            className="style-ref-browse-btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                fileInputRef.current?.click();
                            }}
                        >
                            Browse file
                        </button>
                    </div>
                )}
            </div>

            {isCurrentUploadActive && !isUploadingReference && (
                <div className="style-ref-current-upload-banner">
                    <div className="style-ref-current-thumb">
                        <img src={(styleReference?.thumbnail || styleReference?.url || undefined) as string | undefined} alt="Current upload" />
                        <span className="style-ref-badge-check"><FiCheck size={12} /></span>
                    </div>
                    <div className="style-ref-current-info">
                        <strong>Active custom image:</strong>
                        <span>{styleReference.name || 'Uploaded reference'}</span>
                    </div>
                </div>
            )}

            {referenceError && (
                <div className="style-ref-error-banner" role="alert">
                    <FiAlertCircle size={16} />
                    <span>{referenceError}</span>
                </div>
            )}
        </div>
    );
};

export default React.memo(StyleReferenceUpload);
