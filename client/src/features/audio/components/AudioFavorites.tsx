import { useState, useEffect } from 'react';
import { Mic2, Music2, Volume2 } from 'lucide-react';
import { FiDownload, FiLoader, FiTrash2, FiHeart } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import { formatDate } from '../utils/formatters';
import { isMusicItem, isSoundEffectItem } from '../utils/audioHelpers';
import EmptyState from './EmptyState';
import SongThumbnail from './SongThumbnail';
import { AudioItemDuration } from './AudioLibrary';

const ItemIcon = ({ item }: any) => {
    if (isSoundEffectItem(item)) return <Volume2 size={16} />;
    if (!isMusicItem(item)) return <Mic2 size={16} />;
    return <Music2 size={16} />;
};

export default function AudioFavorites() {
    const { selectedItem, requestPlayback, history } = useAudioContext();
    const [favorites, setFavorites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const select = (item: any) => item.audio_url ? requestPlayback(item) : history.setSelected(item);

    const fetchFavorites = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setFavorites([]);
                setLoading(false);
                return;
            }
            const res = await fetch('/api/audio/library/favorites', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setFavorites(Array.isArray(data) ? data : []);
            } else {
                setFavorites([]);
            }
        } catch (err) {
            console.error('Error fetching favorites:', err);
            setFavorites([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFavorites();
    }, []);

    const toggleFavorite = async (event: any, item: any) => {
        event.stopPropagation();
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`/api/audio/library/favorites/${item.id}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                fetchFavorites();
            }
        } catch (e) {
            console.error('Error toggling favorite:', e);
        }
    };

    if (loading) {
        return <EmptyState loading />;
    }

    if (favorites.length === 0) {
        return (
            <EmptyState
                type="favorites"
                title="No Favorite Tracks Yet"
                description="Click the heart icon on any audio item in your library to add it to your favorites."
            />
        );
    }

    return (
        <div className="audio-list">
            {favorites.map((item) => (
                <div
                    key={item.id}
                    className={`audio-list-item ${selectedItem?.id === item.id ? 'active' : ''}`}
                    onClick={() => select(item)}
                    role="button"
                    tabIndex={0}
                >
                    {isMusicItem(item) ? <SongThumbnail item={item} /> : <span className="audio-list-icon"><ItemIcon item={item} /></span>}
                    <span className="audio-list-info">
                        <strong>{item.title || 'Untitled audio'}</strong>
                        <small>{isSoundEffectItem(item) ? 'Sound effect' : (item.genre || item.provider || 'Audio')} {item.audio_url ? '- playable' : ''}</small>
                    </span>
                    <div className="audio-list-actions">
                        <span className="audio-list-date">{formatDate(item.favorited_at || item.created_at)}</span>
                        
                        <button className="audio-list-download-btn is-favorited" onClick={(e) => toggleFavorite(e, item)} title="Remove from favorites">
                            <FiHeart fill="currentColor" size={15} strokeWidth={2.2} />
                        </button>
                        
                        {item.audio_url && <AudioItemDuration item={item} />}

                        {item.audio_url && (
                            <button type="button" className="audio-list-download-btn" onClick={(event) => history.download(item, event)} disabled={history.downloadingId === item.id} title="Download audio">
                                {history.downloadingId === item.id ? <FiLoader className="spin" size={14} /> : <FiDownload size={15} strokeWidth={2.2} />}
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}
