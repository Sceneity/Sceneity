import { useState, useEffect } from 'react';
import { Mic2, Music2, Volume2, Plus, ListMusic } from 'lucide-react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import { formatDate } from '../utils/formatters';
import { isMusicItem, isSoundEffectItem } from '../utils/audioHelpers';
import EmptyState from './EmptyState';
import SongThumbnail from './SongThumbnail';

const ItemIcon = ({ item }: any) => {
    if (isSoundEffectItem(item)) return <Volume2 size={16} />;
    if (!isMusicItem(item)) return <Mic2 size={16} />;
    return <Music2 size={16} />;
};

export default function AudioPlaylists() {
    const { selectedItem, requestPlayback, history } = useAudioContext();
    const [playlists, setPlaylists] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [activePlaylist, setActivePlaylist] = useState<any>(null);
    const [showCreate, setShowCreate] = useState(false);
    const [newPlaylistName, setNewPlaylistName] = useState('');

    const select = (item: any) => item.audio_url ? requestPlayback(item) : history.setSelected(item);

    const fetchPlaylists = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setPlaylists([]);
                setLoading(false);
                return;
            }
            const res = await fetch('/api/audio/library/playlists', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setPlaylists(Array.isArray(data) ? data : []);
            } else {
                setPlaylists([]);
            }
        } catch (err) {
            console.error('Error fetching playlists:', err);
            setPlaylists([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlaylists();
    }, []);

    const handleCreatePlaylist = async (e: any) => {
        e.preventDefault();
        if (!newPlaylistName.trim()) return;

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('/api/audio/library/playlists', {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json' 
                },
                body: JSON.stringify({ name: newPlaylistName })
            });
            if (res.ok) {
                setNewPlaylistName('');
                setShowCreate(false);
                fetchPlaylists();
            }
        } catch (err) {
            console.error('Error creating playlist:', err);
        }
    };

    if (loading) {
        return <EmptyState loading>Loading playlists...</EmptyState>;
    }

    if (activePlaylist) {
        return (
            <div className="audio-playlist-view">
                <div className="playlist-header" style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                    <button className="back-btn" onClick={() => setActivePlaylist(null)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', color: 'var(--text-primary)' }}>
                        ← Back
                    </button>
                    <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{activePlaylist.name}</h3>
                </div>
                
                {activePlaylist.songs?.length === 0 ? (
                    <EmptyState>This playlist is empty.</EmptyState>
                ) : (
                    <div className="audio-list">
                        {activePlaylist.songs.map((item: any) => (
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
                                    <span className="audio-list-date">{formatDate(item.created_at)}</span>
                                    {item.audio_url && (
                                        <button type="button" className="audio-list-download-btn" onClick={(event) => history.download(item, event)} disabled={history.downloadingId === item.id} title="Download audio">
                                            {history.downloadingId === item.id ? <FiLoader className="spin" size={14} /> : <FiDownload size={15} strokeWidth={2.2} />}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="audio-playlists-container">
            <div className="playlists-actions" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
                <button 
                    onClick={() => setShowCreate(!showCreate)}
                    style={{ background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' }}
                >
                    <Plus size={16} /> New Playlist
                </button>
            </div>

            {showCreate && (
                <form onSubmit={handleCreatePlaylist} style={{ display: 'flex', gap: '12px', marginBottom: '20px', padding: '16px', background: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <input 
                        type="text" 
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder="Playlist Name" 
                        autoFocus
                        style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-dark)', color: 'var(--text-primary)' }}
                    />
                    <button type="submit" style={{ background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', fontWeight: '500' }}>
                        Create
                    </button>
                </form>
            )}

            {playlists.length === 0 ? (
                <EmptyState
                    type="playlists"
                    title="No Playlists Created Yet"
                    description="Group your favorite songs, speech, and sound effects into custom playlists."
                    actionLabel={showCreate ? "Cancel" : "Create First Playlist"}
                    onAction={() => setShowCreate(!showCreate)}
                />
            ) : (
                <div className="playlists-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                    {playlists.map(playlist => (
                        <div 
                            key={playlist.id} 
                            onClick={() => setActivePlaylist(playlist)}
                            className="playlist-card"
                            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px', cursor: 'pointer', transition: 'transform 0.2s, border-color 0.2s', display: 'flex', flexDirection: 'column', gap: '12px' }}
                        >
                            <div className="playlist-icon" style={{ width: '48px', height: '48px', borderRadius: '8px', background: 'var(--bg-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                                <ListMusic size={24} />
                            </div>
                            <div>
                                <h4 style={{ margin: '0 0 4px 0', color: 'var(--text-primary)', fontSize: '16px' }}>{playlist.name}</h4>
                                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px' }}>{playlist.songs?.length || 0} tracks</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
