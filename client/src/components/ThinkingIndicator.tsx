import React from 'react';
import { FiImage, FiVideo, FiMusic } from 'react-icons/fi';
import './ThinkingIndicator.css';

const ThinkingIndicator = ({ mode = 'chat' }) => {
    if (mode === 'image') {
        return (
            <div className="skeleton-card-clean skeleton-image-full" aria-label="Loading image">
                <div className="skeleton-shimmer-gray" />
                <div className="skeleton-icon-center">
                    <FiImage />
                </div>
            </div>
        );
    }

    if (mode === 'video') {
        return (
            <div className="skeleton-card-clean skeleton-video-full" aria-label="Loading video">
                <div className="skeleton-shimmer-gray" />
                <div className="skeleton-icon-center">
                    <FiVideo />
                </div>
            </div>
        );
    }

    if (mode === 'music') {
        return (
            <div className="skeleton-card-clean skeleton-music-full" aria-label="Loading music">
                <div className="skeleton-shimmer-gray" />
                <div className="skeleton-music-center">
                    <FiMusic className="skeleton-music-icon" />
                    <div className="skeleton-gray-bars">
                        {[40, 65, 85, 50, 95, 70, 45, 90, 60, 80, 55, 75].map((h, i) => (
                            <span
                                key={i}
                                className="skeleton-bar-item"
                                style={{
                                    height: `${h}%`,
                                    animationDelay: `${i * 0.1}s`
                                }}
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className="chat-thinking-indicator"
            role="status"
            aria-live="polite"
            aria-label="Assistant is thinking"
        >
            <span className="thinking-circle" aria-hidden="true" />
        </div>
    );
};

export default ThinkingIndicator;
