import { useState, useMemo } from 'react';
import { CornerUpLeft, Search, X, Check, Play, Pause } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import './VoiceSelector.css';

const CATEGORY_CHIPS = ['All', 'Narration', 'Storytelling', 'Commercial', 'News', 'Conversational', 'Explainer'];

export default function VoiceSelector() {
    const { voice } = useAudioContext();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('All');
    const [playingPreviewId, setPlayingPreviewId] = useState<any>(null);

    const filteredVoices = useMemo(() => {
        if (!voice.voices) return [];
        let list = voice.voices;

        // Filter by category chip
        if (activeCategory !== 'All') {
            list = list.filter(v => 
                v.category?.toLowerCase() === activeCategory.toLowerCase() ||
                v.tone?.toLowerCase().includes(activeCategory.toLowerCase()) ||
                (v.tags && v.tags.some(t => t.toLowerCase() === activeCategory.toLowerCase()))
            );
        }

        // Filter by search query
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            list = list.filter(v => 
                v.name?.toLowerCase().includes(q) ||
                v.tone?.toLowerCase().includes(q) ||
                v.gender?.toLowerCase().includes(q) ||
                (v.tags && v.tags.some(t => t.toLowerCase().includes(q)))
            );
        }

        return list;
    }, [voice.voices, searchQuery, activeCategory]);

    const handlePlayPreview = (e: any, item: any) => {
        e.stopPropagation();
        if (!item.preview_url) return;

        if (playingPreviewId === item.id) {
            setPlayingPreviewId(null);
        } else {
            setPlayingPreviewId(item.id);
            const audio = new Audio(item.preview_url);
            audio.play();
            audio.onended = () => setPlayingPreviewId(null);
        }
    };

    return (
        <div className="speech-voice-panel">
            {/* Header */}
            <div className="speech-voice-panel-header">
                <button
                    type="button"
                    className="speech-voice-back-btn"
                    onClick={() => voice.setSelectorOpen(false)}
                    aria-label="Back to speech settings"
                    title="Back to speech settings"
                >
                    <CornerUpLeft size={18} />
                </button>
                <div className="speech-voice-header-text">
                    <h2>Choose voice</h2>
                    <p>Select a voice for speech generation.</p>
                </div>
            </div>

            {/* Controls Bar: Search & Category Filters */}
            <div className="speech-voice-controls">
                {/* Search Input */}
                <div className="speech-voice-search-bar">
                    <Search size={14} className="speech-voice-search-icon" />
                    <input
                        type="text"
                        placeholder="Search voices by name, tone, or style..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="speech-voice-search-input"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="speech-voice-clear-btn"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                        >
                            <X size={13} />
                        </button>
                    )}
                </div>

                {/* Category Chips */}
                <div className="speech-voice-category-chips">
                    {CATEGORY_CHIPS.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            className={`speech-voice-chip ${activeCategory === cat ? 'active' : ''}`}
                            onClick={() => setActiveCategory(cat)}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Scrollable Voice Cards Grid */}
            <div className="speech-voice-picker">
                {voice.isLoadingVoices && (
                    <div className="speech-voice-loading">
                        <FiLoader className="spin" size={22} />
                        <p>Loading available voices...</p>
                    </div>
                )}

                {!voice.isLoadingVoices && filteredVoices.length === 0 && (
                    <div className="speech-voice-empty">
                        <p>No voices found matching your criteria</p>
                        <button
                            type="button"
                            className="speech-voice-reset-btn"
                            onClick={() => {
                                setSearchQuery('');
                                setActiveCategory('All');
                            }}
                        >
                            Reset Filters
                        </button>
                    </div>
                )}

                {!voice.isLoadingVoices && filteredVoices.map((item) => {
                    const isSelected = voice.voice === item.id;
                    const initialLetter = item.name?.slice(0, 1)?.toUpperCase() || 'V';

                    return (
                        <button
                            key={item.id}
                            type="button"
                            className={`voice-select-card ${isSelected ? 'active' : ''}`}
                            onClick={() => {
                                voice.setVoice(item.id);
                                voice.setSelectorOpen(false);
                            }}
                            disabled={voice.loading}
                        >
                            {/* Card Top Row: Profile Pic + Details + Selection Check */}
                            <div className="voice-select-card-header">
                                <div className="voice-select-avatar-container">
                                    <div className="voice-avatar-frame">
                                        {item.avatar ? (
                                            <img
                                                src={item.avatar}
                                                alt={item.name}
                                                className="voice-avatar-image"
                                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                            />
                                        ) : null}
                                        <span className="voice-avatar-fallback">{initialLetter}</span>
                                    </div>
                                    {isSelected && <span className="voice-avatar-online-dot" />}
                                </div>

                                <div className="voice-select-content">
                                    <div className="voice-select-name-row">
                                        <strong className="voice-select-name">{item.name}</strong>
                                        {item.gender && (
                                            <span className="voice-badge voice-badge-gender">{item.gender}</span>
                                        )}
                                    </div>
                                    <p className="voice-select-desc">{item.tone}</p>
                                </div>

                                <div className="voice-select-actions">
                                    {item.preview_url && (
                                        <button
                                            type="button"
                                            className={`voice-preview-btn ${playingPreviewId === item.id ? 'playing' : ''}`}
                                            onClick={(e) => handlePlayPreview(e, item)}
                                            title={playingPreviewId === item.id ? 'Pause Preview' : 'Play Voice Preview'}
                                        >
                                            {playingPreviewId === item.id ? <Pause size={13} /> : <Play size={13} />}
                                        </button>
                                    )}

                                    {isSelected && (
                                        <div className="voice-select-check-badge">
                                            <Check size={13} strokeWidth={2.5} />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Tags pill row */}
                            {item.tags && item.tags.length > 0 && (
                                <div className="voice-select-footer-tags">
                                    {item.tags.map((tag, i) => (
                                        <span key={i} className="voice-sub-tag">#{tag}</span>
                                    ))}
                                </div>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
