import React, { useState, useMemo } from 'react';
import {
    Search,
    Filter,
    Users,
    MapPin,
    Package,
    Shirt,
    Sparkles,
    Check,
    Star,
    Layers,
    Film,
    Camera
} from 'lucide-react';
import './AssetLibrarySearch.css';

export default function AssetLibrarySearch({
    storyboard,
    scenes = [],
    characters = [],
    locations = [],
    propsList = []
}: any) {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'characters' | 'locations' | 'props' | 'costumes'

    // Mock/live assets database with versions
    const ALL_ASSETS = [
        {
            id: 'ast_char_1',
            type: 'characters',
            name: 'Alex Morgan',
            role: 'Lead Detective',
            version: 'v4 ★ Approved',
            allVersions: ['v1 (Initial)', 'v2 (Refined Eyes)', 'v3 (Trench coat fitted)', 'v4 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
            tags: ['Alex', 'Detective', 'Protagonist'],
            linkedShots: 14
        },
        {
            id: 'ast_char_2',
            type: 'characters',
            name: 'Detective Ray Chen',
            role: 'Partner',
            version: 'v2 ★ Approved',
            allVersions: ['v1 (Initial)', 'v2 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
            tags: ['Ray', 'Partner', 'Cynical'],
            linkedShots: 8
        },
        {
            id: 'ast_loc_1',
            type: 'locations',
            name: 'Detective Office',
            role: 'Main Set (INT.)',
            version: 'v3 ★ Approved',
            allVersions: ['v1 (Day draft)', 'v2 (Night rain)', 'v3 ★ (Final Neo-Noir)'],
            image: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=400&q=80',
            tags: ['Office', 'Desk', 'Rain on Glass'],
            linkedShots: 12
        },
        {
            id: 'ast_loc_2',
            type: 'locations',
            name: 'Neon Alleyway',
            role: 'Exterior (EXT.)',
            version: 'v2 ★ Approved',
            allVersions: ['v1 (Initial)', 'v2 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=400&q=80',
            tags: ['Alley', 'Puddles', 'Steam Vents'],
            linkedShots: 6
        },
        {
            id: 'ast_prop_1',
            type: 'props',
            name: 'Antique Brass Drawer Key',
            role: 'Hero Evidence Prop',
            version: 'v1 ★ Approved',
            allVersions: ['v1 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?auto=format&fit=crop&w=400&q=80',
            tags: ['Key', 'Brass', 'Evidence'],
            linkedShots: 3
        },
        {
            id: 'ast_prop_2',
            type: 'props',
            name: 'Silver Pocket Watch',
            role: 'Character Signature Item',
            version: 'v2 ★ Approved',
            allVersions: ['v1 (Concept)', 'v2 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=400&q=80',
            tags: ['Watch', 'Pocket Watch', 'Scratched'],
            linkedShots: 7
        },
        {
            id: 'ast_costume_1',
            type: 'costumes',
            name: 'Black Wool Trench Coat',
            role: 'Primary Detective Wardrobe',
            version: 'v3 ★ Approved',
            allVersions: ['v1 (Light trench)', 'v2 (Black wool)', 'v3 ★ (Approved)'],
            image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=400&q=80',
            tags: ['black coat', 'trench coat', 'wool'],
            linkedShots: 16
        }
    ];

    // Filter assets
    const filteredAssets = useMemo(() => {
        return ALL_ASSETS.filter((a) => {
            const matchesCat = activeCategory === 'all' || a.type === activeCategory;
            if (!matchesCat) return false;
            if (!searchQuery) return true;
            const q = searchQuery.toLowerCase();
            return (
                a.name.toLowerCase().includes(q) ||
                a.role.toLowerCase().includes(q) ||
                a.tags.some((t) => t.toLowerCase().includes(q))
            );
        });
    }, [activeCategory, searchQuery]);

    // Cross-reference query simulated search: "Alex + black coat + office"
    const isMultiTagSearch = searchQuery.includes('+') || searchQuery.toLowerCase().includes('alex');

    return (
        <div className="asset-library-container">
            {/* Header & Search */}
            <div className="asset-library-header">
                <div>
                    <h3 className="asset-title">Production Asset Library & Cross-Search</h3>
                    <p className="asset-subtitle">
                        Central visual database for versioned characters, locations, props & costumes with cross-shot search.
                    </p>
                </div>
            </div>

            {/* Smart Search Bar */}
            <div className="asset-search-bar">
                <Search size={14} className="search-icon" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search across all assets or cross-reference: 'Alex + black coat + office'..."
                    className="asset-search-input"
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="search-clear-btn"
                    >
                        ×
                    </button>
                )}
            </div>

            {/* Category Filter Pills */}
            <div className="asset-category-pills">
                {[
                    { id: 'all', label: 'All Assets', count: ALL_ASSETS.length },
                    { id: 'characters', label: 'Characters', count: 2 },
                    { id: 'locations', label: 'Locations', count: 2 },
                    { id: 'props', label: 'Props', count: 2 },
                    { id: 'costumes', label: 'Costumes', count: 1 }
                ].map((cat) => (
                    <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`asset-cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
                    >
                        <span>{cat.label}</span>
                        <span className="cat-count-badge">{cat.count}</span>
                    </button>
                ))}
            </div>

            {/* Asset Cards Grid */}
            <div className="asset-cards-grid">
                {filteredAssets.map((asset) => (
                    <div key={asset.id} className="asset-gallery-card">
                        <div className="asset-card-media-frame">
                            <img src={asset.image} alt={asset.name} />
                            <span className="asset-version-tag">{asset.version}</span>
                        </div>

                        <div className="asset-card-details">
                            <div className="asset-card-name-row">
                                <span className="asset-card-name">{asset.name}</span>
                                <span className="asset-card-role">{asset.role}</span>
                            </div>

                            <div className="asset-tags-strip">
                                {asset.tags.map((tag, i) => (
                                    <span key={i} className="asset-tag-pill">#{tag}</span>
                                ))}
                            </div>

                            <div className="asset-card-footer">
                                <span className="linked-shots-count">
                                    <Film size={11} />
                                    <span>{asset.linkedShots} linked shots</span>
                                </span>

                                <select className="version-picker-mini" defaultValue={asset.version}>
                                    {asset.allVersions.map((v, idx) => (
                                        <option key={idx} value={v}>{v}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
