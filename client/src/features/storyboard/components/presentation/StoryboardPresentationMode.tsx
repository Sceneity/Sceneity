import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, ArrowLeft, ArrowRight, Play, Pause, Camera, Clock, Film } from 'lucide-react';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import './StoryboardPresentationMode.css';

export default function StoryboardPresentationMode({ storyboard, scenes = [] }: any) {
    const { presentationMode, setPresentationMode, selectedShotId, setSelectedShotId } = useStoryboardUIStore();
    const [isAutoplay, setIsAutoplay] = useState(false);
    const autoplayTimerRef = useRef<any>(null);

    // Flatten all shots
    const deckShots = useMemo(() => {
        const list: any[] = [];
        scenes.forEach((scene: any) => {
            (scene.shots || []).forEach((shot: any) => {
                list.push({
                    shot,
                    sceneId: scene.id,
                    sceneNumber: scene.scene_number || 1,
                    sceneTitle: scene.title || scene.description || `Scene ${scene.scene_number || 1}`,
                    duration: Number(shot.duration) || 3.0
                });
            });
        });
        return list;
    }, [scenes]);

    const activeIndex = deckShots.findIndex((s) => s.shot.id === selectedShotId);
    const currentIndex = activeIndex !== -1 ? activeIndex : 0;
    const currentItem = deckShots[currentIndex] || null;
    const activeShot = currentItem?.shot || null;

    const handlePrev = () => {
        if (currentIndex > 0) {
            setSelectedShotId(deckShots[currentIndex - 1].shot.id);
        }
    };

    const handleNext = () => {
        if (currentIndex < deckShots.length - 1) {
            setSelectedShotId(deckShots[currentIndex + 1].shot.id);
        } else if (isAutoplay && deckShots.length > 0) {
            setSelectedShotId(deckShots[0].shot.id);
        }
    };

    // Autoplay interval timer
    useEffect(() => {
        if (!isAutoplay) {
            if (autoplayTimerRef.current) clearTimeout(autoplayTimerRef.current);
            return;
        }

        const duration = (currentItem?.duration || 4) * 1000;
        autoplayTimerRef.current = setTimeout(() => {
            handleNext();
        }, Math.max(2500, duration));

        return () => {
            if (autoplayTimerRef.current) clearTimeout(autoplayTimerRef.current);
        };
    }, [isAutoplay, currentIndex, currentItem]);

    // Keyboard navigation
    useEffect(() => {
        if (!presentationMode) return;
        const handleKeyDown = (e: any) => {
            if (e.key === 'ArrowLeft') handlePrev();
            if (e.key === 'ArrowRight' || e.key === ' ') handleNext();
            if (e.key === 'Escape') setPresentationMode(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [presentationMode, currentIndex, deckShots]);

    if (!presentationMode) return null;

    return (
        <div className="storyboard-presentation-overlay">
            {/* Top Bar */}
            <div className="presentation-top-bar">
                <div className="presentation-title-group">
                    <span className="presentation-title">{storyboard?.title || 'Storyboard Pitch'}</span>
                    <span className="presentation-separator">•</span>
                    <span className="presentation-scene-info">
                        Scene {currentItem?.sceneNumber}: {currentItem?.sceneTitle}
                    </span>
                </div>

                <div className="presentation-actions">
                    <span className="presentation-counter">
                        {currentIndex + 1} / {deckShots.length}
                    </span>

                    <button
                        type="button"
                        onClick={() => setIsAutoplay(!isAutoplay)}
                        className={`presentation-autoplay-btn ${isAutoplay ? 'active' : ''}`}
                    >
                        {isAutoplay ? <Pause size={13} /> : <Play size={13} />}
                        <span>{isAutoplay ? 'Pause' : 'Autoplay'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setPresentationMode(false)}
                        className="presentation-close-btn"
                        title="Exit Presentation Mode (Esc)"
                    >
                        <X size={20} />
                    </button>
                </div>
            </div>

            {/* Main Stage View */}
            <div className="storyboard-presentation-stage">
                {/* Prev Button */}
                <button
                    type="button"
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className="presentation-nav-btn presentation-nav-prev"
                >
                    <ArrowLeft size={20} />
                </button>

                {/* Shot Slide Canvas */}
                <div className="presentation-center-content">
                    <div className="storyboard-slide-frame">
                        {activeShot?.video_url ? (
                            <video
                                src={activeShot.video_url}
                                autoPlay
                                loop
                                muted
                                className="slide-media-element"
                            />
                        ) : (activeShot?.image_url || activeShot?.media_url) ? (
                            <img
                                src={activeShot.image_url || activeShot.media_url}
                                alt={activeShot.title || 'Slide'}
                                className="slide-media-element"
                            />
                        ) : (
                            <div className="slide-empty-state">
                                <Film size={40} className="slide-empty-icon" />
                                <h3 className="slide-empty-title">
                                    {activeShot?.title || `Shot ${currentIndex + 1}`}
                                </h3>
                                <p className="slide-empty-desc">
                                    {activeShot?.visual_prompt || activeShot?.action || 'Shot details in development.'}
                                </p>
                            </div>
                        )}

                        {/* Subtitle Dialogue Overlay */}
                        {activeShot?.dialogue && (
                            <div className="storyboard-subtitle-overlay">
                                <span className="storyboard-subtitle-pill">
                                    "{activeShot.dialogue}"
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Metadata strip below preview */}
                    <div className="presentation-slide-meta">
                        <div className="presentation-meta-left">
                            <span className="presentation-shot-title">
                                {activeShot?.title || `Shot ${currentIndex + 1}`}
                            </span>
                            <span className="presentation-spec-item">
                                <Camera size={12} />
                                {activeShot?.focal_length || '35mm'} • {activeShot?.shot_type || 'wide'} • {activeShot?.movement || 'static'}
                            </span>
                        </div>
                        <span className="presentation-spec-item">
                            <Clock size={12} />
                            {activeShot?.duration || 3.0}s
                        </span>
                    </div>
                </div>

                {/* Next Button */}
                <button
                    type="button"
                    onClick={handleNext}
                    disabled={currentIndex === deckShots.length - 1}
                    className="presentation-nav-btn presentation-nav-next"
                >
                    <ArrowRight size={20} />
                </button>
            </div>

            {/* Bottom Filmstrip */}
            <div className="presentation-filmstrip custom-scrollbar">
                {deckShots.map((item, idx) => {
                    const isSelected = idx === currentIndex;
                    const sh = item.shot;
                    return (
                        <button
                            key={sh.id || idx}
                            type="button"
                            onClick={() => setSelectedShotId(sh.id)}
                            className={`presentation-filmstrip-item ${isSelected ? 'selected' : ''}`}
                        >
                            {(sh.image_url || sh.media_url) ? (
                                <img
                                    src={sh.image_url || sh.media_url}
                                    alt=""
                                    className="filmstrip-thumb-img"
                                />
                            ) : (
                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>
                                    #{idx + 1}
                                </div>
                            )}
                            <span className="filmstrip-item-num">
                                {idx + 1}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
