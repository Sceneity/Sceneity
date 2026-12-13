import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { 
    Search, Sparkles, Video, Mic, UserCheck, Upload, 
    Scissors, Maximize2, Sliders, Type, Plus, X, Film, Layers, Box, HelpCircle, Save
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import './QuickAddMenu.css';

export default function QuickAddMenu({ isOpen, onClose, position }: any) {
    const { addNode, viewport } = useFlowStore();
    const [search, setSearch] = useState('');
    const [selectedTab, setSelectedTab] = useState('all'); // all, image, video, audio, text
    const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 640);
    const inputRef = useRef<any>(null);
    const boxRef = useRef<any>(null);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 640);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useLayoutEffect(() => {
        if (!boxRef.current) return;
        if (!isMobile && position) {
            boxRef.current.style.left = `${Math.min(window.innerWidth - 340, Math.max(20, position.x))}px`;
            boxRef.current.style.top = `${Math.min(window.innerHeight - 440, Math.max(70, position.y))}px`;
        } else {
            boxRef.current.style.left = '';
            boxRef.current.style.top = '';
        }
    }, [position, isMobile]);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
        } else {
            setSearch('');
            setSelectedTab('all');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSelectNode = (nodeType: any) => {
        // Calculate canvas coordinates
        const canvasPos = position ? {
            x: Math.round((position.x - viewport.x) / viewport.zoom),
            y: Math.round((position.y - viewport.y) / viewport.zoom)
        } : null;

        addNode(nodeType, canvasPos);
        onClose();
    };

    const mostUsedItems = [
        { type: 'image.generate', label: 'Image generation', icon: Sparkles, cat: 'image' },
        { type: 'video.generate', label: 'Video generation', icon: Video, cat: 'video' },
        { type: 'audio.generate', label: 'Text to Speech', icon: Mic, cat: 'audio' },
        { type: 'character_input', label: 'Lip syncing / Character', icon: UserCheck, cat: 'video' },
        { type: 'image.input', label: 'Upload media', icon: Upload, cat: 'image' }
    ];

    const imageItems = [
        { type: 'image.resize', label: 'Edit image', icon: Scissors, cat: 'image' },
        { type: 'image.upscale', label: 'Image upscale', icon: Maximize2, cat: 'image' },
        { type: 'image.remove_bg', label: 'Remove background', icon: Scissors, cat: 'image' }
    ];

    const videoAudioItems = [
        { type: 'video.trim', label: 'Video trim & cut', icon: Film, cat: 'video' },
        { type: 'video.upscale', label: 'Video upscale (4K)', icon: Video, cat: 'video' },
        { type: 'music.generate', label: 'Music soundtrack', icon: Mic, cat: 'audio' },
        { type: 'audio.dsp', label: 'Audio DSP / Loudness', icon: Sliders, cat: 'audio' }
    ];

    const textLogicItems = [
        { type: 'text.input', label: 'Text / Prompt Input', icon: Type, cat: 'text' },
        { type: 'text.generate', label: 'LLM Reasoning / Script', icon: Sparkles, cat: 'text' },
        { type: 'logic.condition', label: 'Logic Condition (If/Else)', icon: HelpCircle, cat: 'text' },
        { type: 'output.send_to_project', label: 'Timeline Composition', icon: Layers, cat: 'video' }
    ];

    const filterList = (list: any) => {
        return list.filter( (item: any) => {
            const matchesTab = selectedTab === 'all' || item.cat === selectedTab;
            const matchesSearch = item.label.toLowerCase().includes(search.toLowerCase());
            return matchesTab && matchesSearch;
        });
    };

    const filteredMostUsed = filterList(mostUsedItems);
    const filteredImage = filterList(imageItems);
    const filteredVideoAudio = filterList(videoAudioItems);
    const filteredTextLogic = filterList(textLogicItems);

    return (
        <div className="flow-quick-menu-overlay" onClick={onClose}>
            <div 
                ref={boxRef}
                className="flow-quick-menu-box" 
                onClick={(e) => e.stopPropagation()}
            >
                {/* Search Input Bar */}
                <div className="flow-quick-search-row">
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search nodes, models..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="flow-quick-search-input"
                    />
                    {isMobile && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="flow-quick-close-btn"
                            title="Close"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                {/* Filter Tabs */}
                <div className="flow-quick-tabs">
                    {['all', 'image', 'video', 'audio', 'text'].map(tab => (
                        <button
                            key={tab}
                            type="button"
                            className={`flow-quick-tab ${selectedTab === tab ? 'active' : ''}`}
                            onClick={() => setSelectedTab(tab)}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Grouped Node Items List */}
                <div className="flow-quick-items-scroll">
                    {filteredMostUsed.length > 0 && (
                        <div className="flow-quick-group">
                            <div className="flow-quick-group-title">Most used</div>
                            {filteredMostUsed.map( (item: any) => {
                                const Icon = item.icon;
                                return (
                                    <div 
                                        key={item.type} 
                                        className="flow-quick-item"
                                        onClick={() => handleSelectNode(item.type)}
                                    >
                                        <div className="flow-quick-item-icon">
                                            <Icon size={16} />
                                        </div>
                                        <span className="flow-quick-item-label">{item.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {filteredImage.length > 0 && (
                        <div className="flow-quick-group">
                            <div className="flow-quick-group-title">Image</div>
                            {filteredImage.map( (item: any) => {
                                const Icon = item.icon;
                                return (
                                    <div 
                                        key={item.type} 
                                        className="flow-quick-item"
                                        onClick={() => handleSelectNode(item.type)}
                                    >
                                        <div className="flow-quick-item-icon">
                                            <Icon size={16} />
                                        </div>
                                        <span className="flow-quick-item-label">{item.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {filteredVideoAudio.length > 0 && (
                        <div className="flow-quick-group">
                            <div className="flow-quick-group-title">Video & Audio</div>
                            {filteredVideoAudio.map( (item: any) => {
                                const Icon = item.icon;
                                return (
                                    <div 
                                        key={item.type} 
                                        className="flow-quick-item"
                                        onClick={() => handleSelectNode(item.type)}
                                    >
                                        <div className="flow-quick-item-icon">
                                            <Icon size={16} />
                                        </div>
                                        <span className="flow-quick-item-label">{item.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {filteredTextLogic.length > 0 && (
                        <div className="flow-quick-group">
                            <div className="flow-quick-group-title">Text & Logic</div>
                            {filteredTextLogic.map( (item: any) => {
                                const Icon = item.icon;
                                return (
                                    <div 
                                        key={item.type} 
                                        className="flow-quick-item"
                                        onClick={() => handleSelectNode(item.type)}
                                    >
                                        <div className="flow-quick-item-icon">
                                            <Icon size={16} />
                                        </div>
                                        <span className="flow-quick-item-label">{item.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
