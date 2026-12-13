import React, { useState } from 'react';
import { FiVideo, FiDownload, FiCheck, FiLoader } from 'react-icons/fi';
import './VideoMessageCard.css';

export interface VideoMessageCardProps {
    src: string;
    title?: string;
    status?: string;
    jobId?: string;
    provider?: string;
}

export default function VideoMessageCard({ src, title, status = 'completed', jobId, provider }: VideoMessageCardProps) {
    const [downloading, setDownloading] = useState(false);
    const [downloaded, setDownloaded] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);

    const displayTitle = title || 'AI Generated Video';
    const normalizedStatus = String(status || (src ? 'completed' : 'processing')).toLowerCase();
    const isProcessing = !src && ['pending', 'queued', 'processing', 'submitted'].includes(normalizedStatus);

    const handleDownload = async (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (downloading || !src) return;
        setDownloading(true);
        try {
            const response = await fetch(src);
            if (!response.ok) throw new Error(`Video request failed (${response.status})`);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            const cleanTitle = displayTitle.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() || 'AI_Generated_Video';
            const extension = blob.type === 'video/webm'
                ? 'webm'
                : blob.type === 'video/quicktime'
                    ? 'mov'
                    : 'mp4';
            a.download = `${cleanTitle}.${extension}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
            setDownloaded(true);
            setTimeout(() => setDownloaded(false), 2500);
        } catch (err) {
            console.error('Download failed, using direct link:', err);
            const a = document.createElement('a');
            a.href = src;
            a.download = displayTitle || 'video.mp4';
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="video-message-card">
            <div className="video-message-header">
                <div className="video-message-title-group">
                    <div className="video-message-icon-badge">
                        <FiVideo size={18} />
                    </div>
                    <div className="video-message-meta">
                        <div className="video-message-title" title={displayTitle}>
                            {displayTitle}
                        </div>
                        <div className="video-message-subtitle">
                            {isProcessing
                                ? `Generation ${normalizedStatus}${provider ? ` • ${provider}` : ''}`
                                : 'AI Generated Motion Video'}
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    className={`video-message-download-btn ${downloaded ? 'downloaded' : ''}`}
                    onClick={handleDownload}
                    title="Download Video"
                    disabled={loadFailed || !src}
                >
                    {downloading ? (
                        <FiLoader size={15} className="spin-icon" />
                    ) : downloaded ? (
                        <FiCheck size={15} />
                    ) : (
                        <FiDownload size={15} />
                    )}
                    <span className="video-message-download-text">
                        {downloading ? 'Downloading...' : downloaded ? 'Saved' : 'Download'}
                    </span>
                </button>
            </div>

            <div className="video-message-preview-wrap">
                {isProcessing ? (
                    <div className="video-message-processing" role="status">
                        <FiLoader size={28} className="spin-icon" />
                        <strong>Video generation in progress</strong>
                        <span>{jobId ? `Job ${jobId}` : 'The provider is processing this video.'}</span>
                    </div>
                ) : loadFailed || !src ? (
                    <div className="video-message-error" role="status">
                        <FiVideo size={28} />
                        <strong>Video preview unavailable</strong>
                        <span>The generated video could not be loaded.</span>
                    </div>
                ) : (
                    <video
                        controls
                        src={src}
                        className="video-message-preview"
                        onError={() => setLoadFailed(true)}
                    />
                )}
            </div>
        </div>
    );
}
