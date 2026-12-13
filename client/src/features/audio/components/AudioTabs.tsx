import { useEffect, useRef, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import GridMoreIcon from '../../../assets/icons/GridMoreIcon';
import { AUDIO_TABS, AUDIO_MORE_TABS } from '../constants/tabs';
import { useAudioContext } from '../context/useAudioContext';
import type { AudioTabId } from '../types';
import './AudioTabs.css';

interface AudioTabsProps {
    onTabChange?: (tabId: AudioTabId) => void;
}

export default function AudioTabs({ onTabChange }: AudioTabsProps) {
    const { activeTab, setActiveTab } = useAudioContext();
    const [moreOpen, setMoreOpen] = useState(false);
    const moreRef = useRef<HTMLDivElement | null>(null);

    const isMoreActive = AUDIO_MORE_TABS.some((tab) => tab.id === activeTab);
    const activeMoreTab = AUDIO_MORE_TABS.find((tab) => tab.id === activeTab);
    const ActiveMoreIcon = activeMoreTab?.icon;

    useEffect(() => {
        if (!moreOpen) return undefined;
        const handleClickOutside = (event: MouseEvent) => {
            if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
                setMoreOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [moreOpen]);

    const handleTabClick = (tabId: AudioTabId) => {
        setActiveTab(tabId);
        onTabChange?.(tabId);
    };

    const handleMoreTabClick = (tabId: AudioTabId) => {
        setActiveTab(tabId);
        onTabChange?.(tabId);
        setMoreOpen(false);
    };

    return (
        <div className="audio-tabs-container">
            <div className="audio-tabs" role="tablist" aria-label="Audio mode">
                {AUDIO_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            className={`audio-tab ${isActive ? 'active' : ''}`}
                            onClick={() => handleTabClick(tab.id)}
                        >
                            {isActive && (
                                <Motion.div
                                    layoutId="active-audio-tab"
                                    className="audio-active-tab-bg"
                                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                                />
                            )}
                            <span className="audio-tab-icon"><Icon size={16} /></span>
                            <span className="audio-tab-label">{tab.label}</span>
                        </button>
                    );
                })}

                {/* More dropdown */}
                <div className="audio-tab-more-wrapper" ref={moreRef}>
                    <button
                        type="button"
                        className={`audio-tab audio-tab-more ${isMoreActive ? 'active' : ''} ${moreOpen ? 'open' : ''}`}
                        onClick={() => setMoreOpen((prev) => !prev)}
                        aria-expanded={moreOpen}
                        aria-haspopup="true"
                    >
                        {isMoreActive && (
                            <Motion.div
                                layoutId="active-audio-tab"
                                className="audio-active-tab-bg"
                                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                            />
                        )}
                        <span className="audio-tab-icon">
                            {isMoreActive && ActiveMoreIcon ? (
                                <ActiveMoreIcon size={16} />
                            ) : (
                                <GridMoreIcon size={16} />
                            )}
                        </span>
                        <span className="audio-tab-label">
                            {isMoreActive && activeMoreTab ? activeMoreTab.label : 'More'}
                        </span>
                    </button>

                    <AnimatePresence>
                        {moreOpen && (
                            <Motion.div
                                className="audio-more-dropdown"
                                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                                transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                            >
                                {AUDIO_MORE_TABS.map((tab) => {
                                    const Icon = tab.icon;
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            className={`audio-more-dropdown-item ${isActive ? 'active' : ''}`}
                                            onClick={() => handleMoreTabClick(tab.id)}
                                        >
                                            <span className="audio-more-dropdown-icon"><Icon size={16} /></span>
                                            <span className="audio-more-dropdown-label">{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </Motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
