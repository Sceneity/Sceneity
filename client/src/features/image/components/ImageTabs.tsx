import React, { useRef } from 'react';
import { useImageStore } from '../hooks/useImageStore';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Wand2, Image, Scissors } from 'lucide-react';

const ImageTabs = () => {
    const {
        activeTab, setActiveTab,
        generatedImage, generatedMeta,
    } = useImageStore();
    const navigate = useNavigate();
    const location = useLocation();
    const generatedId = useRef(`generated-${crypto.randomUUID()}`);

    const tabs = [
        {
            id: 'design',
            label: 'Generate',
            path: '/image',
            icon: <Wand2 size={16} />
        },
        {
            id: 'gallery',
            label: 'Gallery',
            path: '/image?tab=gallery',
            icon: <Image size={16} />
        },
        {
            id: 'edit',
            label: 'Editor',
            path: '/image-editor',
            icon: <Scissors size={16} />
        }
    ];

    // Detect active tab from route or query params
    const getActiveTab = () => {
        if (location.pathname.startsWith('/image-editor')) return 'edit';
        const searchParams = new URLSearchParams(location.search);
        const tabParam = searchParams.get('tab');
        if (tabParam === 'gallery') return 'gallery';
        if (location.pathname === '/image') return 'design';
        return activeTab;
    };

    const currentTab = getActiveTab();

    const handleTabClick = (tab: any) => {
        setActiveTab(tab.id);

        if (tab.id === 'edit') {
            const imageToEdit = generatedImage;
            navigate(tab.path, {
                state: imageToEdit ? {
                    importedImage: imageToEdit,
                    importedMeta: {
                        id: generatedMeta?.id ? `gallery-${generatedMeta.id}` : generatedId.current,
                        prompt: generatedMeta?.prompt || 'Generated image',
                        provider: generatedMeta?.provider,
                        source: 'generated',
                    },
                } : undefined,
            });
            return;
        }

        navigate(tab.path);
    };

    return (
        <div className="image-tabs-container">
            <div className="image-tabs">
                {tabs.map((tab) => {
                    const isActive = currentTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            className={`image-tab ${isActive ? 'active' : ''}`}
                            onClick={() => handleTabClick(tab)}
                        >
                            {isActive && (
                                <Motion.div
                                    layoutId={`active-tab-${location.pathname.startsWith('/image-editor') ? 'editor' : 'main'}`}
                                    className="active-tab-bg"
                                    transition={{
                                        type: 'spring',
                                        stiffness: 400,
                                        damping: 30
                                    }}
                                />
                            )}

                            <span className="tab-icon">
                                {tab.icon}
                            </span>
                            <span className="tab-label">
                                {tab.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default React.memo(ImageTabs);
