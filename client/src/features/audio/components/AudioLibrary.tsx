import { useState, useMemo, useRef, useEffect } from 'react';
import { Mic2, Music2, Volume2, Search, ArrowUpDown, ChevronDown, Check, RotateCcw, Settings2 } from 'lucide-react';
import { FiDownload, FiLoader, FiTrash2, FiHeart } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import { formatDate, formatTime } from '../utils/formatters';
import { isMusicItem, isSoundEffectItem, isVoiceoverItem } from '../utils/audioHelpers';
import { resolveAudioUrl } from '../utils/mediaUtils';
import EmptyState from './EmptyState';
import SongThumbnail from './SongThumbnail';
import AudioFavorites from './AudioFavorites';
import AudioPlaylists from './AudioPlaylists';
import AudioFXModal from './AudioFXModal';
import './AudioLibrary.css';

const DURATION_CACHE = new Map();

export function AudioItemDuration({ item }: any) {
    const rawDuration = item?.duration ?? item?.duration_seconds ?? item?.metadata?.duration;
    const initialDuration = Number(rawDuration) > 0 ? Number(rawDuration) : (DURATION_CACHE.get(item?.id || item?.audio_url) || 0);
    const [duration, setDuration] = useState(initialDuration);

    useEffect(() => {
        const raw = item?.duration ?? item?.duration_seconds ?? item?.metadata?.duration;
        if (Number(raw) > 0) {
            setDuration(Number(raw));
            if (item?.id) DURATION_CACHE.set(item.id, Number(raw));
            return;
        }

        const cached = DURATION_CACHE.get(item?.id || item?.audio_url);
        if (cached) {
            setDuration(cached);
            return;
        }

        if (!item?.audio_url) return;

        let active = true;
        const audio = new Audio();
        audio.preload = 'metadata';
        const onLoaded = () => {
            if (active && audio.duration && Number.isFinite(audio.duration)) {
                setDuration(audio.duration);
                if (item?.id) DURATION_CACHE.set(item.id, audio.duration);
                if (item?.audio_url) DURATION_CACHE.set(item.audio_url, audio.duration);
            }
        };

        audio.addEventListener('loadedmetadata', onLoaded);
        audio.src = resolveAudioUrl(item.audio_url);

        return () => {
            active = false;
            audio.removeEventListener('loadedmetadata', onLoaded);
            audio.src = '';
        };
    }, [item?.id, item?.audio_url, item?.duration, item?.duration_seconds, item?.metadata]);

    if (!duration || duration <= 0) {
        return null;
    }

    return (
        <span className="audio-list-duration-badge" title={`Duration: ${formatTime(duration)}`}>
            {formatTime(duration)}
        </span>
    );
}

const ItemIcon = ({ item }: any) => {
    if (isSoundEffectItem(item)) return <Volume2 size={16} />;
    if (!isMusicItem(item)) return <Mic2 size={16} />;
    return <Music2 size={16} />;
};

const CATEGORY_CHIPS = [
    { id: 'all', label: 'All' },
    { id: 'music', label: 'Music' },
    { id: 'voiceover', label: 'Voice' },
    { id: 'soundfx', label: 'Sound FX' },
    { id: 'dialogue', label: 'Dialogue' },
    { id: 'dubbing', label: 'Dubbed' },
    { id: 'enhanced', label: 'Enhanced' }
];

const SORT_OPTIONS = [
    { id: 'newest', label: 'Newest First' },
    { id: 'oldest', label: 'Oldest First' },
    { id: 'title', label: 'Title (A–Z)' },
    { id: 'duration', label: 'Duration' }
];

export default function AudioLibrary() {
    const { activeTab, visibleHistory, selectedItem, history, requestPlayback, libraryTitle, emptyLibraryText } = useAudioContext();
    const [libraryMode, setLibraryMode] = useState('history'); // 'history', 'favorites', 'playlists'
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
    const [favoritedMap, setFavoritedMap] = useState<Record<string, any>>({});
    const [fxTrack, setFxTrack] = useState<any>(null);
    const sortDropdownRef = useRef<any>(null);

    const selectedSortOption = SORT_OPTIONS.find((o) => o.id === sortBy) || SORT_OPTIONS[0];

    useEffect(() => {
        const fetchFavs = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) return;
                const res = await fetch('/api/audio/library/favorites', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        const map: Record<string, boolean> = {};
                        data.forEach((item: any) => { if (item?.id) map[item.id] = true; });
                        setFavoritedMap(map);
                    }
                }
            } catch (e) {
                // ignore
            }
        };
        fetchFavs();
    }, []);

    useEffect(() => {
        if (!sortDropdownOpen) return undefined;
        const handleClickOutside = (e: any) => {
            if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target)) {
                setSortDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [sortDropdownOpen]);

    const select = (item: any) => item.audio_url ? requestPlayback(item) : history.setSelected(item);

    const toggleFavorite = async (event: any, item: any) => {
        event.stopPropagation();
        const nextState = !favoritedMap[item.id];
        setFavoritedMap(prev => ({ ...prev, [item.id]: nextState }));
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`/api/audio/library/favorites/${item.id}`, {
                method: 'POST',
                headers: { 
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            if (res.ok) {
                const result = await res.json();
                if (result && typeof result.isFavorite === 'boolean') {
                    setFavoritedMap(prev => ({ ...prev, [item.id]: result.isFavorite }));
                }
            }
        } catch (e) {
            console.error('Error toggling favorite:', e);
        }
    };

    const hasActiveFilters = categoryFilter !== 'all' || searchQuery.trim().length > 0;

    const resetFilters = () => {
        setCategoryFilter('all');
        setSearchQuery('');
        setSortBy('newest');
    };

    // Filter & Sort history items
    const filteredHistory = useMemo(() => {
        return visibleHistory
            .filter((item) => {
                // Category Filter
                if (categoryFilter === 'music') {
                    if (!isMusicItem(item)) return false;
                } else if (categoryFilter === 'voiceover') {
                    if (item.audio_type !== 'voiceover' && item.audio_type !== 'speech_to_speech') return false;
                } else if (categoryFilter === 'soundfx') {
                    if (!isSoundEffectItem(item)) return false;
                } else if (categoryFilter === 'dialogue') {
                    if (item.audio_type !== 'dialogue' && !String(item.genre).toLowerCase().includes('dialogue')) return false;
                } else if (categoryFilter === 'dubbing') {
                    if (!String(item.genre).toLowerCase().includes('dub') && !String(item.title).toLowerCase().includes('dub')) return false;
                } else if (categoryFilter === 'enhanced') {
                    if (!String(item.audio_type).includes('enhanced') && !String(item.title).toLowerCase().includes('enhanced')) return false;
                }

                // Search Query Filter
                if (searchQuery.trim()) {
                    const q = searchQuery.toLowerCase();
                    const titleMatch = (item.title || '').toLowerCase().includes(q);
                    const promptMatch = (item.prompt || '').toLowerCase().includes(q);
                    const genreMatch = (item.genre || '').toLowerCase().includes(q);
                    const providerMatch = (item.provider || '').toLowerCase().includes(q);
                    return titleMatch || promptMatch || genreMatch || providerMatch;
                }

                return true;
            })
            .sort((a, b) => {
                if (sortBy === 'oldest') {
                    return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
                } else if (sortBy === 'title') {
                    return (a.title || '').localeCompare(b.title || '');
                } else if (sortBy === 'duration') {
                    const durA = Number(a.duration) || 0;
                    const durB = Number(b.duration) || 0;
                    return durB - durA;
                }
                return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            });
    }, [visibleHistory, categoryFilter, searchQuery, sortBy]);

    return (
        <section className={`audio-content-grid no-detail ${activeTab === 'music' ? 'music-library-grid' : ''}`}>
            <section className={activeTab === 'music' ? 'audio-list-section music-library-panel' : 'audio-list-section'}>
                
                <div className="library-tabs">
                    <button 
                        type="button"
                        className={`library-tab-btn ${libraryMode === 'history' ? 'active' : ''}`}
                        onClick={() => setLibraryMode('history')} 
                    >
                        History
                    </button>
                    <button 
                        type="button"
                        className={`library-tab-btn ${libraryMode === 'favorites' ? 'active' : ''}`}
                        onClick={() => setLibraryMode('favorites')} 
                    >
                        Favorites
                    </button>
                    <button 
                        type="button"
                        className={`library-tab-btn ${libraryMode === 'playlists' ? 'active' : ''}`}
                        onClick={() => setLibraryMode('playlists')} 
                    >
                        Playlists
                    </button>
                </div>

                {libraryMode === 'history' && (
                    <div className="library-controls-bar">
                        <div className="library-controls-search-row">
                            <div className="library-search-wrapper">
                                <Search size={15} className="library-search-icon" />
                                <input
                                    type="text"
                                    className="library-search-input"
                                    placeholder="Search by title, genre, prompt..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        className="library-search-clear-btn"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Clear search"
                                    >
                                        ×
                                    </button>
                                )}
                            </div>

                            <div className="library-sort-container" ref={sortDropdownRef}>
                                <button
                                    type="button"
                                    className={`library-sort-btn ${sortDropdownOpen ? 'is-open' : ''}`}
                                    onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                                    aria-expanded={sortDropdownOpen}
                                    title="Sort audio tracks"
                                >
                                    <ArrowUpDown size={13} className="library-sort-icon" />
                                    <span className="library-sort-label">{selectedSortOption?.label}</span>
                                    <ChevronDown size={13} className={`library-sort-chevron ${sortDropdownOpen ? 'open' : ''}`} />
                                </button>
                                {sortDropdownOpen && (
                                    <div className="library-sort-menu">
                                        <div className="library-sort-menu-header">Sort By</div>
                                        {SORT_OPTIONS.map((opt) => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                className={`library-sort-option ${sortBy === opt.id ? 'active' : ''}`}
                                                onClick={() => {
                                                    setSortBy(opt.id);
                                                    setSortDropdownOpen(false);
                                                }}
                                            >
                                                <span>{opt.label}</span>
                                                {sortBy === opt.id && <Check size={14} className="library-sort-check" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="library-category-chips">
                            {CATEGORY_CHIPS.map((chip) => (
                                <button
                                    key={chip.id}
                                    type="button"
                                    className={`library-chip-btn ${categoryFilter === chip.id ? 'active' : ''}`}
                                    onClick={() => setCategoryFilter(chip.id)}
                                >
                                    {chip.label}
                                </button>
                            ))}
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="library-reset-filters-btn"
                                    onClick={resetFilters}
                                    title="Reset search & filters"
                                >
                                    <RotateCcw size={11} />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="audio-list-header">
                    {libraryTitle && (
                        <h3>
                            {libraryMode === 'history' 
                                ? (searchQuery ? `Search Results (${filteredHistory.length})` : libraryTitle) 
                                : libraryMode === 'favorites' ? 'Your Favorites' : 'Your Playlists'}
                        </h3>
                    )}
                    {libraryMode === 'history' && <span className="library-count-badge">{filteredHistory.length}</span>}
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: libraryMode === 'playlists' ? '20px' : '0' }}>
                    {libraryMode === 'favorites' && <AudioFavorites />}
                    {libraryMode === 'playlists' && <AudioPlaylists />}
                    
                    {libraryMode === 'history' && (
                        history.isLoading ? (
                            <EmptyState loading />
                        ) : filteredHistory.length === 0 ? (
                            searchQuery || categoryFilter !== 'all' ? (
                                <EmptyState
                                    type="search"
                                    title="No Audio Matches Found"
                                    description="No generated tracks match your search or filter criteria."
                                    actionLabel="Reset Search & Filters"
                                    onAction={resetFilters}
                                />
                            ) : (
                                <EmptyState
                                    type={activeTab === 'music' ? 'music' : (activeTab as string) === 'voice' ? 'voice' : activeTab === 'soundfx' ? 'soundfx' : 'default'}
                                    title={emptyLibraryText || "Your Studio Library is Empty"}
                                    description="Generate tracks using the studio panel to build your library."
                                />
                            )
                        ) : (
                            <div className="audio-list">
                                {filteredHistory.map((item) => (
                                    <div
                                        key={item.id}
                                        className={`audio-list-item ${selectedItem?.id === item.id ? 'active' : ''}`}
                                        onClick={() => select(item)}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                select(item);
                                            }
                                        }}
                                        role="button"
                                        tabIndex={0}
                                    >
                                        {isMusicItem(item) ? <SongThumbnail item={item} /> : <span className="audio-list-icon"><ItemIcon item={item} /></span>}
                                        <span className="audio-list-info">
                                            <strong>{item.title || (isSoundEffectItem(item) ? 'Untitled sound effect' : 'Untitled audio')}</strong>
                                            <small>{isSoundEffectItem(item) ? 'Sound effect' : (item.genre || item.provider || 'Audio')} {item.audio_url ? '- playable' : ''}</small>
                                        </span>
                                        <div className="audio-list-actions">
                                            <span className="audio-list-date">{formatDate(item.created_at)}</span>
                                            
                                            <button
                                                type="button"
                                                className={`audio-list-download-btn ${favoritedMap[item.id] ? 'is-favorited' : ''}`}
                                                onClick={(e) => toggleFavorite(e, item)}
                                                title={favoritedMap[item.id] ? 'Remove from favorites' : 'Add to favorites'}
                                            >
                                                <FiHeart fill={favoritedMap[item.id] ? 'currentColor' : 'none'} size={15} strokeWidth={2.2} />
                                            </button>

                                            {item.audio_url && <AudioItemDuration item={item} />}
                                            {item.audio_url && (
                                                <button
                                                    type="button"
                                                    className="audio-list-download-btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setFxTrack(item);
                                                    }}
                                                    title="Audio EQ & Sound FX Studio"
                                                    aria-label="Audio EQ & Sound FX Studio"
                                                >
                                                    <Settings2 size={14} />
                                                </button>
                                            )}
                                            {item.audio_url && (
                                                <button type="button" className="audio-list-download-btn" onClick={(event) => history.download(item, event)} disabled={history.downloadingId === item.id} title="Download audio" aria-label="Download audio">
                                                    {history.downloadingId === item.id ? <FiLoader className="spin" size={14} /> : <FiDownload size={15} strokeWidth={2.2} />}
                                                </button>
                                            )}
                                            <button className="audio-list-delete-btn" onClick={(event) => { event.stopPropagation(); history.remove(item.id); }} title="Delete from list" aria-label="Delete item">
                                                <FiTrash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    )}
                </div>
            </section>

            <AudioFXModal
                isOpen={Boolean(fxTrack)}
                onClose={() => setFxTrack(null)}
                audioTrack={fxTrack}
            />
        </section>
    );
}
