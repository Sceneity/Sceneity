import React, { useState, useMemo } from 'react';
import { 
    X, Search, Type, Image as ImageIcon, Sparkles, Video, Mic, Music, 
    Maximize2, Scissors, Eye, Film, Brain, UserCheck, Plus,
    Scaling, Sliders, Tv, FileText, Volume2, Box, HelpCircle, GitPullRequest, Repeat, GitMerge, Clock, Save, Share2, Download, Terminal, FileInput,
    Camera, Sun, Palette, Smile, FileCode, Wand2, Compass, ShieldCheck, ListFilter, Clapperboard, CheckCircle2, RotateCcw, Move, Globe, Folder, GitBranch
} from 'lucide-react';
import { NODE_REGISTRY, NODE_CATEGORIES } from '../types/nodeTypes';
import { useFlowStore } from '../state/useFlowStore';
import './NodeLibrary.css';

const ICON_MAP = {
    Type, Image: ImageIcon, Sparkles, Video, Mic, Music, 
    Maximize2, Scissors, Eye, Film, Brain, UserCheck,
    Scaling, Sliders, Tv, FileText, Volume2, Box, HelpCircle, GitPullRequest, Repeat, GitMerge, Clock, Save, Share2, Download, Terminal, FileInput,
    Camera, Sun, Palette, Smile, FileCode, Wand2, Compass, ShieldCheck, ListFilter, Clapperboard, CheckCircle2, RotateCcw, Move, Globe, Folder, GitBranch
};

export default function NodeLibrary() {
    const { isLibraryOpen, toggleLibrary, addNode } = useFlowStore();
    const [search, setSearch] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');

    // Exclude legacy aliases from direct library view to keep catalog clean and deduplicated
    const filteredNodes = useMemo(() => {
        const uniqueNodes = Object.values(NODE_REGISTRY).filter((n) => {
            // Filter out snake_case legacy aliases if dot-version exists
            if (['prompt_input', 'image_input', 'llm_generate', 'text_to_image', 'image_to_video', 'audio_tts', 'music_generate', 'image_upscale', 'image_remove_bg', 'timeline_output'].includes(n.type)) {
                return false;
            }
            return true;
        });

        return uniqueNodes.filter((node) => {
            const matchesSearch = node.label.toLowerCase().includes(search.toLowerCase()) || 
                                  node.description.toLowerCase().includes(search.toLowerCase());
            
            let matchesCat = activeCategory === 'all';
            if (!matchesCat) {
                if (activeCategory === 'cinematic') {
                    matchesCat = node.category === 'cinematic' || node.category === 'creative';
                } else if (activeCategory === 'logic') {
                    matchesCat = node.category === 'logic' || node.type.startsWith('logic.');
                } else if (activeCategory === 'agent') {
                    matchesCat = node.category === 'agent' && node.type.startsWith('agent.');
                } else {
                    matchesCat = node.category === activeCategory;
                }
            }
            return matchesSearch && matchesCat;
        });
    }, [search, activeCategory]);

    if (!isLibraryOpen) return null;

    return (
        <aside className="flow-drawer left">
            <div className="flow-drawer-header">
                <div className="flow-drawer-title">Node Catalog</div>
                <button type="button" className="flow-node-btn-ghost" onClick={toggleLibrary}>
                    <X size={16} />
                </button>
            </div>

            {/* Search Input */}
            <div className="flow-drawer-search">
                <Search size={14} className="flow-search-icon" />
                <input 
                    type="text" 
                    placeholder="Search AI models, logic & tools..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {/* Category Filter Pills */}
            <div className="flow-drawer-categories">
                <button 
                    type="button" 
                    className={`flow-cat-pill ${activeCategory === 'all' ? 'active' : ''}`}
                    onClick={() => setActiveCategory('all')}
                >
                    All ({filteredNodes.length})
                </button>
                {NODE_CATEGORIES.map(cat => (
                    <button 
                        key={cat.id}
                        type="button" 
                        className={`flow-cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setActiveCategory(cat.id)}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Node Items List */}
            <div className="flow-drawer-list">
                {filteredNodes.map((node) => {
                    const IconComponent = (ICON_MAP as Record<string, any>)[node.icon] || Sparkles;
                    return (
                        <div 
                            key={node.type}
                            className="flow-library-card"
                            onClick={() => {
                                addNode(node.type);
                            }}
                        >
                            <div className="flow-library-icon">
                                <IconComponent size={16} />
                            </div>
                            <div className="flow-library-info">
                                <div className="flow-library-title-row">
                                    <span className="flow-library-title">{node.label}</span>
                                    {node.estimatedCredits > 0 ? (
                                        <span className="flow-library-badge">{node.estimatedCredits} cr</span>
                                    ) : (
                                        <span className="flow-library-badge free">Free</span>
                                    )}
                                </div>
                                <div className="flow-library-desc">{node.description}</div>
                            </div>
                            <button type="button" className="flow-library-add-btn" title="Add to Canvas">
                                <Plus size={14} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
