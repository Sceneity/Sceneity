import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    FiDownload, 
    FiCheck, 
    FiLoader, 
    FiMaximize2, 
    FiEdit2,
    FiImage, 
    FiX 
} from 'react-icons/fi';
import './ImageMessageCard.css';

const GENERIC_IMAGE_TITLE = /^(?:ai\s+)?generated\s+image$|^image(?:\s+preview)?$/i;

const getMeaningfulTitle = (value?: unknown) => {
    const label = String(value || '').trim();
    return label && !GENERIC_IMAGE_TITLE.test(label) ? label : '';
};

const getImageSourceTitle = (src?: unknown) => {
    const source = String(src || '').trim();
    if (!source || /^(?:data|blob):/i.test(source)) return '';

    try {
        const pathname = new URL(source, 'http://localhost').pathname;
        const encodedFilename = pathname.split('/').filter(Boolean).pop() || '';
        const filename = decodeURIComponent(encodedFilename).replace(/\.[a-z0-9]{2,5}$/i, '');
        if (!filename || /^[a-f0-9-]{16,}$/i.test(filename)) return '';

        const label = filename.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
        return getMeaningfulTitle(label);
    } catch {
        return '';
    }
};

export interface ImageMessageCardProps {
    src: string;
    alt?: string;
    title?: string;
    aspectRatio?: string | number | null;
}

export default function ImageMessageCard({ src, alt, title, aspectRatio }: ImageMessageCardProps) {
    const navigate = useNavigate();
    const [downloading, setDownloading] = useState(false);
    const [downloaded, setDownloaded] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [computedAspectRatio, setComputedAspectRatio] = useState<string | number | null>(aspectRatio || null);
    const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);

    const displayTitle = getMeaningfulTitle(title)
        || getMeaningfulTitle(alt)
        || getImageSourceTitle(src)
        || (imageDimensions ? `Image · ${imageDimensions.width} × ${imageDimensions.height}` : 'Image preview');

    useEffect(() => {
        if (aspectRatio) {
            setComputedAspectRatio(aspectRatio);
        }
    }, [aspectRatio]);

    // Handle Escape key & lock background scroll when lightbox is open
    useEffect(() => {
        if (!isLightboxOpen) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsLightboxOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = originalOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isLightboxOpen]);

    const handleDownload = async (e: any) => {
        e.preventDefault();
        e.stopPropagation();
        if (downloading) return;
        setDownloading(true);
        try {
            const response = await fetch(src);
            if (!response.ok) throw new Error(`Image request failed (${response.status})`);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            const cleanTitle = displayTitle.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() || 'Image';
            const extension = blob.type === 'image/png'
                ? 'png'
                : blob.type === 'image/webp'
                    ? 'webp'
                    : blob.type === 'image/gif'
                        ? 'gif'
                        : blob.type === 'image/avif'
                            ? 'avif'
                            : 'jpg';
            a.download = `${cleanTitle}.${extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
            setDownloaded(true);
            setTimeout(() => setDownloaded(false), 2500);
        } catch (err) {
            console.error('Download failed, using direct link:', err);
            const a = document.createElement('a');
            a.href = src;
            a.download = displayTitle || 'image.png';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } finally {
            setDownloading(false);
        }
    };

    const handleEdit = (e: any) => {
        e.preventDefault();
        e.stopPropagation();

        const source = String(src || '');
        const fingerprint = source.length > 8192
            ? `${source.slice(0, 4096)}${source.slice(-4096)}${source.length}`
            : source;
        let hash = 0;
        for (let index = 0; index < fingerprint.length; index += 1) {
            hash = ((hash << 5) - hash + fingerprint.charCodeAt(index)) | 0;
        }
        const projectId = `chat-${Math.abs(hash)}`;

        navigate(`/image-editor/${encodeURIComponent(projectId)}`, {
            state: {
                importedImage: src,
                importedMeta: {
                    id: projectId,
                    prompt: displayTitle,
                    source: 'chat',
                },
            },
        });
    };

    return (
        <>
            <div className="image-message-card">
                <div 
                    className={`image-message-preview-wrap ${imageLoaded ? 'loaded' : 'loading'}`}
                    style={computedAspectRatio ? { aspectRatio: computedAspectRatio } : {}}
                    onClick={() => !loadFailed && setIsLightboxOpen(true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !loadFailed && setIsLightboxOpen(true)}
                    aria-label="View full size image"
                >
                    {loadFailed ? (
                        <div className="image-message-error" role="status">
                            <FiImage size={28} />
                            <strong>Image preview unavailable</strong>
                        </div>
                    ) : (
                        <>
                            {!imageLoaded && (
                                <div className="image-message-skeleton">
                                    <FiLoader size={22} className="spin-icon skeleton-icon" />
                                </div>
                            )}
                            <img
                                src={src}
                                alt={displayTitle}
                                className={`image-message-preview ${imageLoaded ? 'loaded' : 'loading'}`}
                                loading="eager"
                                decoding="async"
                                onLoad={(e) => {
                                    setImageLoaded(true);
                                    const img = e.currentTarget;
                                    if (img && img.naturalWidth && img.naturalHeight) {
                                        setImageDimensions({
                                            width: img.naturalWidth,
                                            height: img.naturalHeight,
                                        });
                                        setComputedAspectRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
                                    }
                                }}
                                onError={() => {
                                    setLoadFailed(true);
                                    setImageLoaded(true);
                                }}
                            />

                            {/* Floating Buttons ON Image */}
                            {imageLoaded && (
                                <div className="image-message-overlay-actions" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        type="button"
                                        className="image-overlay-btn"
                                        onClick={handleEdit}
                                        title="Edit Image"
                                        aria-label="Edit image"
                                    >
                                        <FiEdit2 size={15} />
                                    </button>

                                    <button
                                        type="button"
                                        className="image-overlay-btn"
                                        onClick={() => setIsLightboxOpen(true)}
                                        title="Fullscreen"
                                        aria-label="Fullscreen preview"
                                    >
                                        <FiMaximize2 size={15} />
                                    </button>

                                    <button
                                        type="button"
                                        className={`image-overlay-btn download-btn ${downloaded ? 'downloaded' : ''}`}
                                        onClick={handleDownload}
                                        title="Download Image"
                                        aria-label="Download image"
                                    >
                                        {downloading ? (
                                            <FiLoader size={15} className="spin-icon" />
                                        ) : downloaded ? (
                                            <FiCheck size={15} />
                                        ) : (
                                            <FiDownload size={15} />
                                        )}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Lightbox Fullscreen Modal (Simple & Clean White Theme) */}
            {isLightboxOpen && (
                <div 
                    className="image-lightbox-overlay"
                    onClick={() => setIsLightboxOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={displayTitle}
                >
                    <div className="image-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
                        <div className="image-lightbox-header-info">
                            <span className="image-lightbox-title" title={displayTitle}>{displayTitle}</span>
                        </div>
                        <div className="image-lightbox-controls">
                            <button
                                type="button"
                                className="image-lightbox-btn"
                                onClick={handleEdit}
                                title="Edit Image"
                                aria-label="Edit image"
                            >
                                <FiEdit2 size={15} />
                                <span>Edit</span>
                            </button>
                            <button
                                type="button"
                                className={`image-lightbox-btn primary-download ${downloaded ? 'downloaded' : ''}`}
                                onClick={handleDownload}
                                title="Download Image"
                            >
                                {downloading ? (
                                    <FiLoader size={15} className="spin-icon" />
                                ) : downloaded ? (
                                    <FiCheck size={15} />
                                ) : (
                                    <FiDownload size={15} />
                                )}
                                <span>{downloading ? 'Downloading...' : downloaded ? 'Saved' : 'Download'}</span>
                            </button>
                            <button
                                type="button"
                                className="image-lightbox-close"
                                onClick={() => setIsLightboxOpen(false)}
                                title="Close Preview (Esc)"
                                aria-label="Close modal"
                            >
                                <FiX size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="image-lightbox-content" onClick={(e) => e.stopPropagation()}>
                        <img 
                            src={src} 
                            alt={displayTitle} 
                            className="image-lightbox-image" 
                        />
                    </div>
                </div>
            )}
        </>
    );
}
