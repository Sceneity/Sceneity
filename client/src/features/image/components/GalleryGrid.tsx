import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { 
    FiImage, FiHeart, FiDownload, FiTrash2, FiEdit2, FiX, 
    FiChevronLeft, FiChevronRight 
} from 'react-icons/fi';
import { useImageStore } from '../hooks/useImageStore';
import { useGalleryQuery, useGalleryMutations } from '../hooks/useGallery';
import { downloadImage } from '../utils/downloadImage';
import { normalizeImageUrl } from '../utils/imageUrl';
import './GalleryGrid.css';
import { useNavigate } from 'react-router-dom';
import Masonry, { ResponsiveMasonry } from 'react-responsive-masonry';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';

const imageFallback =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#f1f5f9"/><path d="M196 408h248L365 304l-58 74-38-48-73 78z" fill="#cbd5e1"/><circle cx="248" cy="236" r="34" fill="#cbd5e1"/></svg>');

const GalleryImage = ({ image, alt = '' }: any) => {
    const src = normalizeImageUrl(image?.image_url || image?.url || image?.image);

    const handleFallback = (e: any) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = imageFallback;
    };

    return (
        <LazyLoadImage
            className="gallery-card-img"
            src={src || imageFallback}
            alt={alt || 'Generated asset'}
            effect="blur"
            placeholder={<div className="gen-skeleton-card" style={{ margin: 0, width: '100%', height: '100%', minHeight: '220px', position: 'relative' }} />}
            onError={handleFallback}
            wrapperProps={{ style: { display: 'block', width: '100%', height: '100%', position: 'relative' } }}
        />
    );
};

const GalleryGrid = () => {
    const { setActiveTab } = useImageStore();
    const { data: gallery = [], isLoading: galleryLoading, isError, error, refetch, isFetching } = useGalleryQuery('all');
    const { handleFavorite, handleDeleteImage } = useGalleryMutations();
    const navigate = useNavigate();
    const [selectedImageIndex, setSelectedImageIndex] = useState<any>(null);

    const getEditorProjectId = useCallback((image: any, imageUrl: any) => {
        const rawId = image?.meta_id || image?.id;
        if (rawId != null) return `gallery-${rawId}`;

        let hash = 0;
        const source = String(imageUrl || Date.now());
        for (let index = 0; index < source.length; index += 1) {
            hash = ((hash << 5) - hash + source.charCodeAt(index)) | 0;
        }
        return `gallery-${Math.abs(hash)}`;
    }, []);

    const handleEditImage = useCallback((image: any, e: any) => {
        if (e) e.stopPropagation();
        const imageUrl = normalizeImageUrl(image?.image_url || image?.url || image?.image);
        if (!imageUrl) return;
        const projectId = getEditorProjectId(image, imageUrl);

        setSelectedImageIndex(null);
        navigate(`/image-editor/${encodeURIComponent(projectId)}`, {
            state: {
                importedImage: imageUrl,
                importedMeta: {
                    id: projectId,
                    prompt: image.prompt,
                    provider: image.provider,
                    source: 'gallery',
                },
            },
        });
    }, [getEditorProjectId, navigate]);

    const handlePrev = useCallback((e: any) => {
        if (e) e.stopPropagation();
        setSelectedImageIndex((prev: any) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, []);

    const handleNext = useCallback((e: any) => {
        if (e) e.stopPropagation();
        setSelectedImageIndex((prev: any) => (prev !== null && prev < gallery.length - 1 ? prev + 1 : prev));
    }, [gallery.length]);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: any) => {
            if (selectedImageIndex === null) return;
            if (e.key === 'Escape') {
                setSelectedImageIndex(null);
            } else if (e.key === 'ArrowLeft' && selectedImageIndex > 0) {
                setSelectedImageIndex( (prev: any) => prev - 1);
            } else if (e.key === 'ArrowRight' && selectedImageIndex < gallery.length - 1) {
                setSelectedImageIndex( (prev: any) => prev + 1);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedImageIndex, gallery.length]);

    // Reset selection if list changes and index is out of bounds
    useEffect(() => {
        if (selectedImageIndex !== null && selectedImageIndex >= gallery.length) {
            setSelectedImageIndex(gallery.length > 0 ? gallery.length - 1 : null);
        }
    }, [gallery.length, selectedImageIndex]);

    const selectedImage = useMemo(() => {
        return (selectedImageIndex !== null && gallery[selectedImageIndex]) ? gallery[selectedImageIndex] : null;
    }, [selectedImageIndex, gallery]);

    if (isError) {
        return (
            <div className="error-box">
                <h3>Failed to load gallery</h3>
                <p>{error?.message || 'Unknown error occurred'}</p>
                <button className="canvas-chip" onClick={() => refetch()}>Retry</button>
            </div>
        );
    }

    return (
        <div className="gallery-container">
            <div className="gallery-scroll-container">
                {isFetching && !galleryLoading && (
                    <div className="fetching-indicator">Refreshing...</div>
                )}

                {galleryLoading && (
                    <div className="gallery-grid">
                        <ResponsiveMasonry columnsCountBreakPoints={{0: 2, 600: 3, 900: 4, 1200: 5}}>
                            <Masonry gutter="16px">
                                {Array.from({ length: 10 }).map((_, i) => (
                                    <div key={`skeleton-${i}`} className="gallery-card skeleton-card" style={{ height: `${220 + (i % 3) * 60}px` }}>
                                        <div className="skeleton-image" />
                                    </div>
                                ))}
                            </Masonry>
                        </ResponsiveMasonry>
                    </div>
                )}

                {!galleryLoading && gallery.length === 0 && (
                    <div className="gallery-empty">
                        <FiImage size={40} />
                        <h3>No images found</h3>
                        <p>Open settings, describe the image, then create a new result.</p>
                        <button className="canvas-chip primary-chip" onClick={() => { setActiveTab('design'); navigate('/image'); }}>
                            Go to Generator
                        </button>
                    </div>
                )}

                {!galleryLoading && gallery.length > 0 && (
                    <div className="gallery-grid">
                        <ResponsiveMasonry columnsCountBreakPoints={{0: 2, 600: 3, 900: 4, 1200: 5}}>
                            <Masonry gutter="16px">
                                {gallery.map((img: any, index: any) => {
                                    const imgKey = img.id || `img-${index}`;
                                    const rawPrompt = img.prompt || 'Generated AI image';

                                    return (
                                        <div 
                                            key={imgKey} 
                                            className="gallery-card masonry-card"
                                            tabIndex={0}
                                            role="button"
                                            onClick={(e) => {
                                                if (!(e.target as HTMLElement).closest('.gallery-card-actions')) {
                                                    e.preventDefault();
                                                    setSelectedImageIndex(index);
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    setSelectedImageIndex(index);
                                                }
                                            }}
                                        >
                                            <GalleryImage image={img} alt={rawPrompt} />
                                            <div className="gallery-card-overlay">
                                                <span className="gallery-card-prompt">{rawPrompt}</span>
                                                <div className="gallery-card-actions">
                                                    <button
                                                        type="button"
                                                        className={`gallery-action-btn ${img.is_favorite ? 'fav-active' : ''}`}
                                                        onClick={(e) => { e.stopPropagation(); handleFavorite(img.id); }}
                                                        title={img.is_favorite ? 'Remove favorite' : 'Favorite'}
                                                        aria-label={img.is_favorite ? 'Remove favorite' : 'Favorite'}
                                                    >
                                                        <FiHeart size={16} fill={img.is_favorite ? '#e11d48' : 'none'} color={img.is_favorite ? '#e11d48' : 'currentColor'} />
                                                    </button>
                                                    <button 
                                                        type="button" 
                                                        className="gallery-action-btn" 
                                                        onClick={(e) => { e.stopPropagation(); downloadImage(normalizeImageUrl(img.image_url)); }} 
                                                        title="Download" 
                                                        aria-label="Download"
                                                    >
                                                        <FiDownload size={16} />
                                                    </button>
                                                    <button 
                                                        type="button" 
                                                        className="gallery-action-btn" 
                                                        onClick={(e) => handleEditImage(img, e)} 
                                                        title="Edit in Image Editor" 
                                                        aria-label="Edit in Image Editor"
                                                    >
                                                        <FiEdit2 size={16} />
                                                    </button>
                                                    <button 
                                                        type="button" 
                                                        className="gallery-action-btn delete-action" 
                                                        onClick={(e) => { e.stopPropagation(); if (img.id != null) handleDeleteImage(String(img.id)); }} 
                                                        title="Delete image" 
                                                        aria-label="Delete image"
                                                    >
                                                        <FiTrash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </Masonry>
                        </ResponsiveMasonry>
                    </div>
                )}
            </div>

            {/* Lightbox Modal */}
            {selectedImage && (
                <div className="gen-lightbox" onClick={() => setSelectedImageIndex(null)}>
                    <div className="gen-lightbox-content" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="gen-lightbox-close" onClick={() => setSelectedImageIndex(null)} aria-label="Close preview">
                            <FiX size={20} />
                        </button>

                        <button 
                            type="button"
                            className="gen-lightbox-nav prev" 
                            onClick={handlePrev}
                            disabled={selectedImageIndex === 0}
                            aria-label="Previous image"
                        >
                            <FiChevronLeft size={22} />
                        </button>

                        <img 
                            src={normalizeImageUrl(selectedImage.image_url)} 
                            alt={selectedImage.prompt || 'Asset image'} 
                            className="gen-lightbox-img" 
                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = imageFallback; }}
                        />

                        <button 
                            type="button"
                            className="gen-lightbox-nav next" 
                            onClick={handleNext}
                            disabled={selectedImageIndex === gallery.length - 1}
                            aria-label="Next image"
                        >
                            <FiChevronRight size={22} />
                        </button>
                        
                        <div className="gen-lightbox-bar">
                            <button
                                type="button"
                                className={`recent-action-btn ${selectedImage.is_favorite ? 'fav-active' : ''}`}
                                onClick={() => handleFavorite(selectedImage.id)}
                                title={selectedImage.is_favorite ? 'Remove favorite' : 'Favorite'}
                            >
                                <FiHeart size={16} color={selectedImage.is_favorite ? '#e11d48' : 'currentColor'} fill={selectedImage.is_favorite ? '#e11d48' : 'none'} />
                            </button>
                            <button 
                                type="button" 
                                className="recent-action-btn" 
                                onClick={() => downloadImage(normalizeImageUrl(selectedImage.image_url))} 
                                title="Download"
                            >
                                <FiDownload size={16} />
                            </button>
                            <button 
                                type="button" 
                                className="recent-action-btn" 
                                onClick={(e) => { handleEditImage(selectedImage, e); setSelectedImageIndex(null); }} 
                                title="Edit in Image Editor"
                            >
                                <FiEdit2 size={16} />
                            </button>
                            <button 
                                type="button" 
                                className="recent-action-btn delete-action" 
                                onClick={() => { if (selectedImage.id != null) { handleDeleteImage(String(selectedImage.id)); setSelectedImageIndex(null); } }} 
                                title="Delete"
                            >
                                <FiTrash2 size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default React.memo(GalleryGrid);
