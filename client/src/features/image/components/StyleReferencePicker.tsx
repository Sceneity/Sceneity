import React, { useEffect, useState } from 'react';
import { FiX, FiCheck, FiUploadCloud, FiGrid, FiLoader } from 'react-icons/fi';
import { Sparkles, Layers, Image as ImageIcon } from 'lucide-react';
import { useImageStore } from '../hooks/useImageStore';
import { useReferences } from '../hooks/useReferences';
import { fetchPickerItems } from '../services/imageService';
import StylePresetGrid from './StylePresetGrid';
import StyleReferenceUpload from './StyleReferenceUpload';

const StyleReferencePicker = () => {
    const {
        isReferencePickerOpen,
        styleReference,
        clearStyleReference,
        isUploadingReference,
        setReferenceError
    } = useImageStore();

    const { closeReferencePicker } = useReferences();
    const [activeTab, setActiveTab] = useState('presets'); // 'presets' | 'upload'
    const [recentItems, setRecentItems] = useState<any[]>([]);
    const [isLoadingRecent, setIsLoadingRecent] = useState(false);

    useEffect(() => {
        if (!isReferencePickerOpen) return undefined;

        // Auto-switch to upload tab if current selection is an upload
        if (styleReference?.type === 'upload') {
            setActiveTab('upload');
        } else {
            setActiveTab('presets');
        }

        let isCurrent = true;
        const loadRecentItems = async () => {
            setIsLoadingRecent(true);
            try {
                const data = await fetchPickerItems('style');
                if (isCurrent && data?.success && Array.isArray(data.items)) {
                    const recents = data.items.filter((item: any) => item.source === 'recent');
                    setRecentItems(recents);
                }
            } catch (err: any) {
                console.warn('[StyleReferencePicker] Could not fetch recent styles:', err.message);
            } finally {
                if (isCurrent) setIsLoadingRecent(false);
            }
        };

        loadRecentItems();

        const handleEscape = (e: any) => {
            if (e.key === 'Escape' && !isUploadingReference) {
                closeReferencePicker();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => {
            isCurrent = false;
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isReferencePickerOpen, isUploadingReference, closeReferencePicker, styleReference?.type]);

    if (!isReferencePickerOpen) return null;

    const hasSelection = Boolean(styleReference?.url || styleReference?.image);

    return (
        <div className="style-modal-overlay" onMouseDown={closeReferencePicker}>
            <div
                className="style-modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="style-modal-heading"
                onMouseDown={(e) => e.stopPropagation()}
            >
                {/* Modal Header */}
                <header className="style-modal-header">
                    <div className="style-modal-title-group">
                        <div className="style-modal-icon-badge">
                            <Sparkles size={18} />
                        </div>
                        <div>
                            <h2 id="style-modal-heading">Add Style Reference</h2>
                            <p>Guide the visual look, textures, lighting, and medium of your generated image.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="style-modal-close-btn"
                        onClick={closeReferencePicker}
                        disabled={isUploadingReference}
                        aria-label="Close modal"
                    >
                        <FiX size={18} />
                    </button>
                </header>

                {/* Segmented Tab Switch */}
                <div className="style-modal-tab-bar">
                    <button
                        type="button"
                        className={`style-modal-tab ${activeTab === 'presets' ? 'is-active' : ''}`}
                        onClick={() => setActiveTab('presets')}
                    >
                        <FiGrid size={15} />
                        <span>Style Presets</span>
                    </button>
                    <button
                        type="button"
                        className={`style-modal-tab ${activeTab === 'upload' ? 'is-active' : ''}`}
                        onClick={() => setActiveTab('upload')}
                    >
                        <FiUploadCloud size={15} />
                        <span>Upload Custom Image</span>
                    </button>
                </div>

                {/* Modal Body */}
                <div className="style-modal-body">
                    {activeTab === 'presets' ? (
                        <StylePresetGrid recentItems={recentItems} />
                    ) : (
                        <StyleReferenceUpload />
                    )}
                </div>

                {/* Modal Footer */}
                <footer className="style-modal-footer">
                    <div className="style-modal-status">
                        {hasSelection ? (
                            <div className="style-modal-selected-pill">
                                <span className="selected-dot" />
                                <span>
                                    Selected: <strong>{styleReference?.name || 'Style reference'}</strong>
                                </span>
                                <button
                                    type="button"
                                    className="clear-selection-btn"
                                    onClick={clearStyleReference}
                                    title="Remove selection"
                                >
                                    Clear
                                </button>
                            </div>
                        ) : (
                            <span className="no-selection-text">No style reference selected</span>
                        )}
                    </div>

                    <div className="style-modal-footer-actions">
                        <button
                            type="button"
                            className="style-modal-done-btn"
                            onClick={closeReferencePicker}
                            disabled={isUploadingReference}
                        >
                            Done
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default React.memo(StyleReferencePicker);
