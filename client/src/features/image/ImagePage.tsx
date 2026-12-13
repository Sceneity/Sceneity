import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
    FiAlertCircle, FiZap, FiX, FiHeart, FiDownload, FiEdit2, FiTrash2, 
    FiChevronLeft, FiChevronRight 
} from 'react-icons/fi';
import { Sparkles } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import ImageMagicIcon from '../../assets/icons/ImageMagicIcon';
import { useImageStore } from './hooks/useImageStore';
import Masonry, { ResponsiveMasonry } from 'react-responsive-masonry';
import { LazyLoadImage } from 'react-lazy-load-image-component';
import 'react-lazy-load-image-component/src/effects/blur.css';

import { useGalleryQuery, useGalleryMutations } from './hooks/useGallery';
import { useImageGenerate } from './hooks/useImageGenerate';
import { normalizeImageUrl } from './utils/imageUrl';
import { downloadImage } from './utils/downloadImage';
import { useChatHistoryQuery } from '../../hooks/useQueryHooks';

// Components
import Header from './components/Header';
import GalleryGrid from './components/GalleryGrid';
import PickerModal from './components/PickerModal';
import PromptBox from './components/PromptBox';
import ReferencesPanel from './components/ReferencesPanel';
import AspectRatioDropdown from './components/AspectRatioDropdown';
import QualityDropdown from './components/QualityDropdown';
import StyleSelector from './components/StyleSelector';
import PromptModifiers from './components/PromptModifiers';
import AdvancedSettings from './components/AdvancedSettings';

import './ImagePage.css';

export default function ImagePage() {
    const navigate = useNavigate();
    const location = useLocation();

    const {
        activeTab, setActiveTab,
        sidebarOpen, setSidebarOpen,
        isDesktopSidebarOpen, setIsDesktopSidebarOpen,
        setEditMode,
        prompt,
        isGenerating,
        designError,
        generatedImage,
        generatedMeta,
        resetDesign,
        remixImage,
    } = useImageStore();

    const { data: gallery = [], isLoading: galleryLoading } = useGalleryQuery('all');
    const { handleFavorite, handleDeleteImage } = useGalleryMutations();
    const { data: chatHistory = [] } = useChatHistoryQuery();
    const [isMobileSettingsOpen, setIsMobileSettingsOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState<any>(null);
    const { handleDesign } = useImageGenerate();

    const imageFallback =
        'data:image/svg+xml;utf8,' +
        encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640"><rect width="640" height="640" fill="#f1f5f9"/><path d="M196 408h248L365 304l-58 74-38-48-73 78z" fill="#cbd5e1"/><circle cx="248" cy="236" r="34" fill="#cbd5e1"/></svg>');

    const handleImageFallback = useCallback((event: any) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = imageFallback;
    }, [imageFallback]);

    const getEditorProjectId = useCallback((image: any, imageUrl: any) => {
        const rawId = image?.meta_id || image?.generatedMeta?.id || (image?.id !== '__generated__' ? image?.id : null);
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

        navigate(`/image-editor/${encodeURIComponent(projectId)}`, {
            state: {
                importedImage: imageUrl,
                importedMeta: {
                    id: projectId,
                    prompt: image.prompt,
                    provider: image.provider,
                    source: image.type || 'gallery',
                },
            },
        });
    }, [getEditorProjectId, navigate]);

    // Filter out the currently generated image from gallery to avoid duplicates
    const filteredGallery = useMemo(() => {
        if (generatedImage && !isGenerating && generatedMeta?.id) {
            return gallery.filter( (img: any) => img.id !== generatedMeta.id);
        }
        return gallery;
    }, [generatedImage, isGenerating, generatedMeta, gallery]);

    const gridItems = useMemo(() => {
        const items = [];
        if (isGenerating) {
            items.push({ type: 'skeleton', id: 'skeleton' });
        } else if (generatedImage) {
            items.push({
                type: 'generated',
                id: '__generated__',
                image_url: generatedImage,
                prompt: generatedMeta?.prompt || prompt,
                provider: generatedMeta?.provider,
                meta_id: generatedMeta?.id
            });
        }
        return [...items, ...filteredGallery];
    }, [isGenerating, generatedImage, generatedMeta, prompt, filteredGallery]);

    // Build the full image list for lightbox navigation (only actual images, not skeletons)
    const allImages = useMemo(() => gridItems.filter(item => item.type !== 'skeleton'), [gridItems]);
    const lightboxImage = lightboxIndex !== null ? allImages[lightboxIndex] : null;

    const openLightboxAt = useCallback((index: any) => {
        if (index >= 0 && index < allImages.length) {
            setLightboxIndex(index);
        }
    }, [allImages.length]);

    useEffect(() => {
        document.body.style.overflow = isMobileSettingsOpen ? 'hidden' : '';
        return () => {
            document.body.style.overflow = '';
        };
    }, [isMobileSettingsOpen]);

    // Keyboard navigation for lightbox
    useEffect(() => {
        const handleKeyDown = (e: any) => {
            if (lightboxIndex === null) return;
            if (e.key === 'Escape') {
                setLightboxIndex(null);
            } else if (e.key === 'ArrowLeft' && lightboxIndex > 0) {
                setLightboxIndex( (prev: any) => prev - 1);
            } else if (e.key === 'ArrowRight' && lightboxIndex < allImages.length - 1) {
                setLightboxIndex( (prev: any) => prev + 1);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxIndex, allImages.length]);

    // Initialize state from location if provided
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const tab = params.get('tab') || location.state?.tab;
        
        if (tab && ['design', 'gallery'].includes(tab)) {
            setActiveTab(tab);
        } else if (location.pathname === '/image') {
            setActiveTab('design');
        }

        if (location.state?.mode) setEditMode?.(location.state.mode);

        // Force sidebar to collapse when navigating to this page
        setIsDesktopSidebarOpen(false);
    }, [location.search, location.pathname, location.state?.mode, location.state?.tab, setActiveTab, setEditMode, setIsDesktopSidebarOpen]);

    return (
        <div className="image-layout">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onNewChat={() => navigate('/')}
                onVideoClick={() => navigate('/video')}
                onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
                isDesktopOpen={isDesktopSidebarOpen}
                history={chatHistory}
                onToggleDesktop={() => setIsDesktopSidebarOpen(!isDesktopSidebarOpen)}
            />

            <div className="image-page">
                <Header />

                {/* ────── DESIGN TAB (Generator) ────── */}
                {activeTab === 'design' && (
                    <div className={`image-workspace ${isGenerating || designError || generatedImage ? 'has-preview' : ''}`}>
                        {/* Mobile FAB */}
                        <button 
                            className="mobile-generator-fab"
                            type="button"
                            aria-label="Open generator settings"
                            onClick={() => setIsMobileSettingsOpen(true)}
                        >
                            <Sparkles size={20} />
                        </button>

                        {/* Mobile Overlay */}
                        {isMobileSettingsOpen && (
                            <div
                                className="mobile-generator-overlay"
                                role="presentation"
                                onClick={() => setIsMobileSettingsOpen(false)}
                            />
                        )}

                        <aside className={`image-controls image-generator-panel ${isMobileSettingsOpen ? 'mobile-open' : ''}`} aria-label="Image generator controls">
                            <div className="mobile-sheet-header">
                                <h3>Generator Settings</h3>
                                <button
                                    className="mobile-sheet-close"
                                    type="button"
                                    aria-label="Close generator settings"
                                    onClick={() => setIsMobileSettingsOpen(false)}
                                >
                                    <FiX size={20} />
                                </button>
                            </div>
                            <div className="image-controls-body">
                                <ReferencesPanel />

                                <div className="controls-section">
                                    <span className="controls-label">Prompt</span>
                                    <PromptBox />
                                </div>

                                <StyleSelector />

                                <div className="dual-controls-row">
                                    <AspectRatioDropdown />
                                    <QualityDropdown />
                                </div>

                                <PromptModifiers />

                                <AdvancedSettings />
                            </div>

                            <div className="image-controls-footer">
                                <button
                                    className="generate-btn"
                                    type="button"
                                    onClick={() => {
                                        setIsMobileSettingsOpen(false);
                                        handleDesign();
                                    }}
                                    disabled={!prompt.trim() || isGenerating}
                                >
                                    {isGenerating ? (
                                        <>
                                            <span className="btn-spinner" />
                                            Generating
                                        </>
                                    ) : (
                                        <>
                                            <FiZap size={16} />
                                            Generate image
                                        </>
                                    )}
                                </button>
                            </div>
                        </aside>

                        <main className="image-canvas" aria-label="Generated image preview">
                            <h1 className="sr-only">AI Image Generator - Sceneity</h1>
                            {designError && !isGenerating && (
                                <div className="canvas-error" style={{ marginBottom: '16px' }}>
                                    <FiAlertCircle size={22} />
                                    <p>{designError}</p>
                                </div>
                            )}

                            <div className="recent-generations-grid">
                                {gridItems.length === 0 ? (
                                    <div className="generator-empty-state">
                                        <ImageMagicIcon className="generator-empty-icon" />
                                        <h2>Generate your first image</h2>
                                        <p>Open settings, describe the image, then create a new result.</p>
                                    </div>
                                ) : (
                                    <ResponsiveMasonry columnsCountBreakPoints={{0: 2, 600: 3, 900: 4, 1240: 5}}>
                                        <Masonry gutter="14px">
                                            {gridItems.map((item, idx) => {
                                                if (item.type === 'skeleton') {
                                                    return (
                                                        <div key="skeleton" className="gen-skeleton-card" style={{ height: '260px' }}>
                                                            <div className="skeleton-pulse-content">
                                                                <span className="btn-spinner" />
                                                                <span>Creating image...</span>
                                                            </div>
                                                        </div>
                                                    );
                                                }

                                                if (item.type === 'generated') {
                                                    return (
                                                        <div
                                                            key="__generated__"
                                                            className="recent-generation-card gen-result-card featured-result"
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={() => openLightboxAt(0)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                    e.preventDefault();
                                                                    openLightboxAt(0);
                                                                }
                                                            }}
                                                        >
                                                            <div className="new-result-badge">
                                                                <Sparkles size={13} />
                                                                <span>New Result</span>
                                                            </div>
                                                            <LazyLoadImage 
                                                                src={normalizeImageUrl(item.image_url)} 
                                                                alt={item.prompt || 'Generated image'} 
                                                                effect="blur" 
                                                                placeholder={<div className="gen-skeleton-card" style={{ margin: 0, width: '100%', height: '100%', minHeight: '220px', position: 'relative' }} />} 
                                                                onError={handleImageFallback} 
                                                                wrapperProps={{ style: { display: 'block', width: '100%', height: '100%', position: 'relative' } }} 
                                                            />
                                                            <div className="recent-generation-overlay">
                                                                <span className="recent-generation-prompt">{item.prompt}</span>
                                                                <div className="recent-generation-actions">
                                                                    <button type="button" className="recent-action-btn" onClick={(e) => { e.stopPropagation(); downloadImage(normalizeImageUrl(item.image_url)); }} title="Download" aria-label="Download">
                                                                        <FiDownload size={16} />
                                                                    </button>
                                                                    <button type="button" className="recent-action-btn" onClick={(e) => handleEditImage(item, e)} title="Edit in Image Editor" aria-label="Edit">
                                                                        <FiEdit2 size={16} />
                                                                    </button>
                                                                    <button type="button" className="recent-action-btn delete-action" onClick={(e) => { e.stopPropagation(); if (item.meta_id != null) { handleDeleteImage(String(item.meta_id)); resetDesign(); } else { resetDesign(); } }} title="Delete" aria-label="Delete">
                                                                        <FiTrash2 size={16} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                }

                                                // Gallery item
                                                const lightboxIdx = allImages.findIndex(img => (img.id || img.image_url) === (item.id || item.image_url));
                                                const itemKey = item.id || `gen-${idx}`;

                                                return (
                                                    <div
                                                        key={itemKey}
                                                        className="recent-generation-card"
                                                        role="button"
                                                        tabIndex={0}
                                                        onClick={() => openLightboxAt(lightboxIdx >= 0 ? lightboxIdx : 0)}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter' || e.key === ' ') {
                                                                e.preventDefault();
                                                                openLightboxAt(lightboxIdx >= 0 ? lightboxIdx : 0);
                                                            }
                                                        }}
                                                        title={item.prompt || 'Generated image'}
                                                    >
                                                        <LazyLoadImage 
                                                            src={normalizeImageUrl(item.image_url)} 
                                                            alt={item.prompt || 'Generated image'} 
                                                            effect="blur" 
                                                            placeholder={<div className="gen-skeleton-card" style={{ margin: 0, width: '100%', height: '100%', minHeight: '220px', position: 'relative' }} />} 
                                                            onError={handleImageFallback} 
                                                            wrapperProps={{ style: { display: 'block', width: '100%', height: '100%', position: 'relative' } }} 
                                                        />
                                                        <div className="recent-generation-overlay">
                                                            <span className="recent-generation-prompt">{item.prompt}</span>
                                                            <div className="recent-generation-actions">
                                                                <button type="button" className={`recent-action-btn ${item.is_favorite ? 'fav-active' : ''}`} onClick={(e) => { e.stopPropagation(); handleFavorite(item.id); }} title={item.is_favorite ? 'Remove favorite' : 'Favorite'} aria-label="Favorite">
                                                                    <FiHeart size={16} fill={item.is_favorite ? '#e11d48' : 'none'} color={item.is_favorite ? '#e11d48' : 'currentColor'} />
                                                                </button>
                                                                <button type="button" className="recent-action-btn" onClick={(e) => { e.stopPropagation(); downloadImage(normalizeImageUrl(item.image_url)); }} title="Download" aria-label="Download">
                                                                    <FiDownload size={16} />
                                                                </button>
                                                                <button type="button" className="recent-action-btn" onClick={(e) => handleEditImage(item, e)} title="Edit in Image Editor" aria-label="Edit">
                                                                    <FiEdit2 size={16} />
                                                                </button>
                                                                <button type="button" className="recent-action-btn delete-action" onClick={(e) => { e.stopPropagation(); if (item.id != null) handleDeleteImage(String(item.id)); }} title="Delete" aria-label="Delete">
                                                                    <FiTrash2 size={16} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </Masonry>
                                    </ResponsiveMasonry>
                                )}
                            </div>
                        </main>

                        {/* ────── LIGHTBOX MODAL ────── */}
                        {lightboxImage && (
                            <div className="gen-lightbox" onClick={() => setLightboxIndex(null)}>
                                <div className="gen-lightbox-content" onClick={(e) => e.stopPropagation()}>
                                    <button className="gen-lightbox-close" onClick={() => setLightboxIndex(null)} aria-label="Close preview"><FiX size={20} /></button>
                                    <button className="gen-lightbox-nav prev" disabled={lightboxIndex <= 0} onClick={() => setLightboxIndex( (i: any) => Math.max(0, (i ?? 0) - 1))} aria-label="Previous image"><FiChevronLeft size={22} /></button>
                                    <img src={normalizeImageUrl(lightboxImage.image_url)} alt={lightboxImage.prompt || 'Image'} className="gen-lightbox-img" onError={handleImageFallback} />
                                    <button className="gen-lightbox-nav next" disabled={lightboxIndex >= allImages.length - 1} onClick={() => setLightboxIndex( (i: any) => Math.min(allImages.length - 1, (i ?? 0) + 1))} aria-label="Next image"><FiChevronRight size={22} /></button>
                                    <div className="gen-lightbox-bar">
                                        <button className={`recent-action-btn ${lightboxImage.is_favorite ? 'fav-active' : ''}`} onClick={() => handleFavorite(lightboxImage.id)} title={lightboxImage.is_favorite ? 'Remove favorite' : 'Favorite'}>
                                            <FiHeart size={16} fill={lightboxImage.is_favorite ? '#e11d48' : 'none'} color={lightboxImage.is_favorite ? '#e11d48' : 'currentColor'} />
                                        </button>
                                        <button className="recent-action-btn" onClick={() => downloadImage(normalizeImageUrl(lightboxImage.image_url))} title="Download"><FiDownload size={16} /></button>
                                        <button className="recent-action-btn" onClick={(e) => { handleEditImage(lightboxImage, e); setLightboxIndex(null); }} title="Edit in Image Editor"><FiEdit2 size={16} /></button>
                                        <button className="recent-action-btn delete-action" onClick={() => { if (lightboxImage.id != null && lightboxImage.id !== '__generated__') { handleDeleteImage(String(lightboxImage.id)); setLightboxIndex(null); } }} title="Delete"><FiTrash2 size={16} /></button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ────── GALLERY TAB ────── */}
                {activeTab === 'gallery' && (
                    <GalleryGrid />
                )}

                {/* ────── MODALS ────── */}
                <PickerModal />
            </div>
        </div>
    );
}
