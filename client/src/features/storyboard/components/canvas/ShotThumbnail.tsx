import React from 'react';
import { Film, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import './ShotThumbnail.css';

export default function ShotThumbnail({ shot, isGenerating, onQuickGenerate }: any) {
    let mediaUrl = shot.image_url || shot.video_url;
    let isVideo = !!shot.video_url;

    if (!mediaUrl && shot.takes?.length > 0) {
        const selectedTake = shot.takes.find( (t: any) => t.id === shot.selected_take_id) || shot.takes[0];
        mediaUrl = selectedTake?.url || selectedTake?.image_url || selectedTake?.preview_url;
        if (selectedTake?.video_url) {
            mediaUrl = selectedTake.video_url;
            isVideo = true;
        }
    }

    if (!mediaUrl && shot.linked_assets?.length > 0) {
        const primaryAsset = shot.linked_assets?.find((a: any) => a.is_primary) || shot.linked_assets?.[0];
        mediaUrl = primaryAsset?.url;
        isVideo = primaryAsset?.role === 'generated_video';
    }

    if (isGenerating || shot.status === 'generating') {
        return (
            <div className="storyboard-generating-overlay">
                <Loader2 size={24} className="animate-spin" />
                <span className="generating-text">Generating Frame...</span>
            </div>
        );
    }

    if (mediaUrl) {
        if (isVideo) {
            return (
                <div className="storyboard-shot-thumbnail">
                    <video
                        src={mediaUrl}
                        className="storyboard-thumbnail-video"
                        muted
                        loop
                        onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                        onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                    />
                    <div className="video-thumb-badge">
                        VIDEO
                    </div>
                </div>
            );
        }
        return (
            <div className="storyboard-shot-thumbnail">
                <img
                    src={mediaUrl}
                    alt={shot.title || 'Shot thumbnail'}
                    className="storyboard-thumbnail-img"
                    decoding="async"
                />
            </div>
        );
    }

    return (
        <div className="thumbnail-placeholder">
            <Film size={20} style={{ opacity: 0.45, color: '#0284c7' }} />
            <span className="placeholder-text">Ready for Visual</span>
            {onQuickGenerate && (
                <button
                    type="button"
                    className="placeholder-generate-btn"
                    onClick={(e) => {
                        e.stopPropagation();
                        onQuickGenerate(shot.id);
                    }}
                    title="Generate Image with AI"
                >
                    <Sparkles size={11} />
                    <span>Generate Frame</span>
                </button>
            )}
        </div>
    );
}
