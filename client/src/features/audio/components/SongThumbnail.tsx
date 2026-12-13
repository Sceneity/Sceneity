import { useState } from 'react';
import { Music2, Disc3 } from 'lucide-react';
import type { AudioItem } from '../types';
import { songCoverStyle } from '../utils/audioHelpers';
import { resolveMediaUrl } from '../utils/mediaUtils';
import './SongThumbnail.css';

interface SongThumbnailProps {
    item?: Partial<AudioItem> | null;
    size?: 'list' | 'large' | 'player';
    isPlaying?: boolean;
}

export default function SongThumbnail({ item, size = 'list', isPlaying = false }: SongThumbnailProps) {
    const [imgError, setImgError] = useState(false);

    const hasValidCover = item?.cover_url && !imgError;

    if (hasValidCover) {
        return (
            <span className={`song-thumbnail song-thumbnail-${size} ${isPlaying ? 'is-playing' : ''}`}>
                <img
                    src={resolveMediaUrl(item.cover_url)}
                    alt={item?.title ? `${item.title} cover artwork` : 'Audio track cover artwork'}
                    loading="lazy"
                    className="song-thumbnail-img"
                    onError={() => setImgError(true)}
                />
                <span className="song-thumbnail-sheen" />
                {isPlaying && (
                    <div className="song-thumbnail-equalizer">
                        <span />
                        <span />
                        <span />
                    </div>
                )}
            </span>
        );
    }

    const iconSize = size === 'large' ? 28 : size === 'player' ? 18 : 16;

    return (
        <span
            className={`song-thumbnail song-thumbnail-${size} song-thumbnail-generated ${isPlaying ? 'is-playing' : ''}`}
            style={songCoverStyle(item)}
            title={item?.title || 'Song artwork'}
        >
            <span className="song-thumbnail-disc" />
            <span className="song-thumbnail-sheen" />
            <span className="song-thumbnail-icon">
                {size === 'large' ? <Disc3 size={iconSize} /> : <Music2 size={iconSize} />}
            </span>
            {isPlaying && (
                <div className="song-thumbnail-equalizer">
                    <span />
                    <span />
                    <span />
                </div>
            )}
        </span>
    );
}
