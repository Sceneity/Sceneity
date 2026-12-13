import React, { useMemo, useState } from 'react';
import { FiCheck, FiSearch, FiX } from 'react-icons/fi';
import { Sparkles, Layers } from 'lucide-react';
import { STYLE_PRESETS, STYLE_CATEGORIES } from '../constants/styles';
import { useImageStore } from '../hooks/useImageStore';
import { useReferences } from '../hooks/useReferences';

const StylePresetGrid = ({ recentItems = [] }: { recentItems?: any[] }) => {
    const { styleReference } = useImageStore();
    const { selectStylePreset, selectStyleReference } = useReferences();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');

    const filteredPresets = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return STYLE_PRESETS.filter((preset) => {
            const matchesCategory = activeCategory === 'All' || preset.category === activeCategory;
            const matchesQuery = !query || 
                preset.name.toLowerCase().includes(query) ||
                (preset.description && preset.description.toLowerCase().includes(query)) ||
                (preset.category && preset.category.toLowerCase().includes(query)) ||
                (preset.tag && preset.tag.toLowerCase().includes(query));
            return matchesCategory && matchesQuery;
        });
    }, [searchQuery, activeCategory]);

    const activePresetId = styleReference?.type === 'preset' 
        ? (styleReference.presetId || styleReference.id) 
        : null;

    return (
        <div className="style-preset-grid-wrapper">
            {/* Filter / Search Bar */}
            <div className="style-preset-toolbar">
                <div className="style-preset-search-box">
                    <FiSearch size={15} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search presets by name or style…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        aria-label="Search presets"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="search-clear-btn"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                        >
                            <FiX size={14} />
                        </button>
                    )}
                </div>

                <div className="style-preset-categories" role="tablist">
                    {STYLE_CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type="button"
                            role="tab"
                            aria-selected={activeCategory === category}
                            className={`style-category-chip ${activeCategory === category ? 'is-active' : ''}`}
                            onClick={() => setActiveCategory(category)}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {/* Recent Presets Section if available and not searching */}
            {recentItems.length > 0 && !searchQuery && activeCategory === 'All' && (
                <div className="style-preset-section">
                    <div className="style-preset-section-header">
                        <Sparkles size={14} />
                        <span>Recently Used</span>
                    </div>
                    <div className="style-preset-grid recent-grid">
                        {(recentItems as any[]).map((item: any) => {
                            const isSelected = Boolean(
                                (styleReference?.url && styleReference.url === item.image) ||
                                (styleReference?.image && styleReference.image === item.image)
                            );

                            return (
                                <button
                                    key={`recent-${item.id}`}
                                    className={`style-preset-card is-recent ${isSelected ? 'is-selected' : ''}`}
                                    type="button"
                                    onClick={() => selectStyleReference(item)}
                                    aria-pressed={Boolean(isSelected)}
                                >
                                    <div className="style-preset-card-image">
                                        <img src={item.image} alt={item.name} loading="lazy" />
                                        {Boolean(isSelected) && (
                                            <span className="style-preset-check">
                                                <FiCheck size={14} />
                                            </span>
                                        )}
                                        <span className="style-preset-recent-tag">Recent</span>
                                    </div>
                                    <div className="style-preset-card-details">
                                        <span className="style-preset-card-name">{item.name}</span>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Presets Grid */}
            <div className="style-preset-section">
                {recentItems.length > 0 && !searchQuery && activeCategory === 'All' && (
                    <div className="style-preset-section-header">
                        <Layers size={14} />
                        <span>Curated Style Library</span>
                    </div>
                )}

                {filteredPresets.length > 0 ? (
                    <div className="style-preset-grid">
                        {filteredPresets.map((preset) => {
                            const isSelected = activePresetId === preset.id ||
                                (styleReference?.url && styleReference.url === preset.referenceUrl) ||
                                (styleReference?.thumbnail && styleReference.thumbnail === preset.thumbnail);

                            return (
                                <button
                                    key={preset.id}
                                    className={`style-preset-card ${isSelected ? 'is-selected' : ''}`}
                                    type="button"
                                    onClick={() => selectStylePreset(preset)}
                                    aria-pressed={Boolean(isSelected)}
                                    title={preset.description || preset.name}
                                >
                                    <div className="style-preset-card-image">
                                        <img
                                            src={preset.thumbnail}
                                            alt={`${preset.name} style preset`}
                                            loading="lazy"
                                        />
                                        {Boolean(isSelected) && (
                                            <span className="style-preset-check">
                                                <FiCheck size={14} />
                                            </span>
                                        )}
                                        <span className="style-preset-category-tag">{preset.category}</span>
                                    </div>
                                    <div className="style-preset-card-details">
                                        <span className="style-preset-card-name">{preset.name}</span>
                                        {preset.description && (
                                            <span className="style-preset-card-desc">{preset.description}</span>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="style-preset-empty">
                        <Layers size={26} />
                        <strong>No style presets found</strong>
                        <span>Try searching for another keyword or change the category filter.</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(StylePresetGrid);
