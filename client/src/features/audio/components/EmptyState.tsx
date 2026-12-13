import React, { type ComponentType, type ReactNode } from 'react';
import { Sparkles, Search, Heart, ListMusic, Music2, Mic2, Volume2 } from 'lucide-react';
import { FiLoader } from 'react-icons/fi';
import './EmptyState.css';

interface EmptyStateProps {
    loading?: boolean;
    type?: string;
    title?: string;
    description?: string;
    icon?: ComponentType<{ size?: number; className?: string }>;
    actionLabel?: string;
    onAction?: () => void;
    secondaryActionLabel?: string;
    onSecondaryAction?: () => void;
    children?: ReactNode;
    className?: string;
}

export default function EmptyState({
    loading = false,
    type = 'default',
    title,
    description,
    icon: CustomIcon,
    actionLabel,
    onAction,
    secondaryActionLabel,
    onSecondaryAction,
    children,
    className = ''
}: EmptyStateProps) {
    // Determine icon based on loading or type
    const renderIcon = () => {
        if (loading) {
            return <FiLoader className="spin" size={24} />;
        }
        if (CustomIcon) {
            return <CustomIcon size={24} />;
        }
        switch (type) {
            case 'search':
                return <Search size={24} />;
            case 'favorites':
                return <Heart size={24} />;
            case 'playlists':
                return <ListMusic size={24} />;
            case 'music':
                return <Music2 size={24} />;
            case 'voice':
                return <Mic2 size={24} />;
            case 'soundfx':
                return <Volume2 size={24} />;
            case 'default':
            default:
                return <Sparkles size={24} />;
        }
    };

    // Determine default title
    const getDefaultTitle = () => {
        if (title) return title;
        if (loading) return 'Loading Audio...';
        switch (type) {
            case 'search':
                return 'No Results Found';
            case 'favorites':
                return 'No Favorite Tracks';
            case 'playlists':
                return 'No Playlists Yet';
            case 'music':
                return 'No Music Generated';
            case 'voice':
                return 'No Speech Generated';
            case 'soundfx':
                return 'No Sound Effects';
            case 'default':
            default:
                return 'Library is Empty';
        }
    };

    // Determine default description
    const displayDesc = description || (typeof children === 'string' ? children : null);

    return (
        <div className={`audio-empty-container ${className}`}>
            <div className={`audio-empty-icon-wrap is-${loading ? 'loading' : type}`}>
                {renderIcon()}
            </div>

            <h4 className="audio-empty-title">{getDefaultTitle()}</h4>

            {displayDesc && <p className="audio-empty-desc">{displayDesc}</p>}
            {!displayDesc && children && typeof children !== 'string' && (
                <div className="audio-empty-desc">{children}</div>
            )}

            {(actionLabel || secondaryActionLabel) && (
                <div className="audio-empty-actions">
                    {actionLabel && (
                        <button
                            type="button"
                            className="audio-empty-btn audio-empty-btn-primary"
                            onClick={onAction}
                        >
                            {actionLabel}
                        </button>
                    )}
                    {secondaryActionLabel && (
                        <button
                            type="button"
                            className="audio-empty-btn audio-empty-btn-secondary"
                            onClick={onSecondaryAction}
                        >
                            {secondaryActionLabel}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
