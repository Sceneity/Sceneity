import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Film, ChevronLeft, ChevronRight, Play, Pause, Image as ImageIcon } from 'lucide-react';
import './CinemaView.css';

const CinemaView = ({ storyboard, scenes }: any) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef<any>(null);
    const filmstripRef = useRef<any>(null);

    // Flatten all shots from all scenes
    const allShots = useMemo(() => {
        if (!scenes) return [];
        return scenes.flatMap((scene: any, sIdx: any) => 
            (scene.shots || []).map((shot: any, shIdx: any) => ({
                ...shot,
                sceneNum: sIdx + 1,
                shotNum: shIdx + 1,
                globalIndex: sIdx * 1000 + shIdx // Just for stable key if needed
            }))
        );
    }, [scenes]);

    const totalShots = allShots.length;
    const currentShot = allShots[currentIndex];

    const handleNext = () => {
        if (currentIndex < totalShots - 1) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        }
    };

    const togglePlay = () => {
        setIsPlaying(prev => !prev);
    };

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: any) => {
            if (e.key === 'ArrowRight') {
                handleNext();
            } else if (e.key === 'ArrowLeft') {
                handlePrev();
            } else if (e.key === ' ') {
                e.preventDefault();
                setIsPlaying(prev => !prev);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentIndex, totalShots]);

    // Handle auto-play logic
    useEffect(() => {
        let timer: any;
        if (isPlaying && currentShot) {
            // If it's a video, we rely on the onEnded event of the video element.
            // If it's an image, wait a few seconds then move to next
            const hasVideo = !!currentShot.video_url;
            if (!hasVideo) {
                // Approximate duration or fallback
                const duration = currentShot.duration ? parseFloat(currentShot.duration) * 1000 : 3000;
                timer = setTimeout(() => {
                    if (currentIndex < totalShots - 1) {
                        setCurrentIndex(prev => prev + 1);
                    } else {
                        setIsPlaying(false);
                    }
                }, duration);
            }
        }
        return () => clearTimeout(timer);
    }, [isPlaying, currentIndex, currentShot, totalShots]);
    
    // Scroll active thumbnail into view
    useEffect(() => {
        if (filmstripRef.current) {
            const activeThumb = filmstripRef.current.children[currentIndex];
            if (activeThumb) {
                activeThumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }
        }
    }, [currentIndex]);

    const handleVideoEnded = () => {
        if (isPlaying) {
            if (currentIndex < totalShots - 1) {
                setCurrentIndex(prev => prev + 1);
            } else {
                setIsPlaying(false);
            }
        }
    };

    if (!scenes || totalShots === 0) {
        return (
            <div className="cinema-view-container">
                <div className="cinema-preview-area">
                    <div className="cinema-empty-state">
                        <Film className="cinema-empty-icon" />
                        <span className="cinema-empty-text">No shots available in this storyboard</span>
                    </div>
                </div>
            </div>
        );
    }

    let hasVideo = !!currentShot.video_url;
    let mediaUrl = hasVideo ? currentShot.video_url : (currentShot.image_url || currentShot.metadata?.imageUrl);

    if (!mediaUrl && currentShot.takes && currentShot.takes.length > 0) {
        const take = currentShot.takes.find((t: any) => t.id === currentShot.selected_take_id) || currentShot.takes[0];
        if (take) {
            mediaUrl = take.video_url || take.url || take.image_url || take.preview_url;
            hasVideo = !!take.video_url;
        }
    }

    return (
        <div className="cinema-view-container">
            <div className="cinema-preview-area">
                {mediaUrl ? (
                    <div className="cinema-media-wrapper">
                        {hasVideo ? (
                            <video 
                                ref={videoRef}
                                src={mediaUrl} 
                                className="cinema-media"
                                controls={!isPlaying}
                                autoPlay={isPlaying}
                                onEnded={handleVideoEnded}
                                playsInline
                            />
                        ) : (
                            <img src={mediaUrl} alt={`Shot ${currentShot.shotNum}`} className="cinema-media" />
                        )}
                    </div>
                ) : (
                    <div className="cinema-empty-state">
                        <Film className="cinema-empty-icon" />
                        <span className="cinema-empty-text">No generated media</span>
                    </div>
                )}

                {/* Dialogue Subtitle Overlay */}
                {currentShot.dialogue && (
                    <div className="cinema-dialogue-overlay">
                        <div className="cinema-dialogue-text">
                            {currentShot.character_name && (
                                <strong className="cinema-speaker">[{currentShot.character_name}] </strong>
                            )}
                            <span>"{currentShot.dialogue}"</span>
                        </div>
                    </div>
                )}

                {/* Audio Track for Dialogue Voiceover */}
                {currentShot.audio_url && (
                    <audio
                        src={currentShot.audio_url}
                        autoPlay={isPlaying}
                        muted={false}
                        key={`audio-${currentShot.id}`}
                    />
                )}

                <div className="cinema-navigation-controls">
                    <button 
                        className="cinema-nav-btn" 
                        onClick={handlePrev} 
                        disabled={currentIndex === 0}
                        title="Previous Shot (Left Arrow)"
                    >
                        <ChevronLeft size={24} />
                    </button>
                    <button 
                        className="cinema-nav-btn" 
                        onClick={handleNext} 
                        disabled={currentIndex === totalShots - 1}
                        title="Next Shot (Right Arrow)"
                    >
                        <ChevronRight size={24} />
                    </button>
                </div>

                <button className="cinema-play-all-btn" onClick={togglePlay} title="Play/Pause (Space)">
                    {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                    {isPlaying ? 'Pause' : 'Play All'}
                </button>
            </div>

            <div className="cinema-shot-info-bar">
                <div className="cinema-info-group">
                    <span className="cinema-info-label">Scene / Shot</span>
                    <span className="cinema-info-value">{currentShot.sceneNum} / {currentShot.shotNum}</span>
                </div>
                {currentShot.shot_type && (
                    <div className="cinema-info-group">
                        <span className="cinema-info-label">Shot Type</span>
                        <span className="cinema-info-value">{currentShot.shot_type}</span>
                    </div>
                )}
                {(currentShot.lens || currentShot.focal_length) && (
                    <div className="cinema-info-group">
                        <span className="cinema-info-label">Lens</span>
                        <span className="cinema-info-value">{currentShot.lens || currentShot.focal_length}</span>
                    </div>
                )}
                {currentShot.camera_movement && (
                    <div className="cinema-info-group">
                        <span className="cinema-info-label">Movement</span>
                        <span className="cinema-info-value">{currentShot.camera_movement}</span>
                    </div>
                )}
                {currentShot.duration && (
                    <div className="cinema-info-group">
                        <span className="cinema-info-label">Duration</span>
                        <span className="cinema-info-value">{parseFloat(currentShot.duration).toFixed(1)}s</span>
                    </div>
                )}
                {currentShot.purpose && (
                    <div className="cinema-info-group">
                        <span className="cinema-info-label">Purpose</span>
                        <span className="cinema-info-value" style={{maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                            {currentShot.purpose}
                        </span>
                    </div>
                )}
            </div>

            <div className="cinema-filmstrip" ref={filmstripRef}>
                {allShots.map((shot: any, idx: any) => {
                    const tHasVideo = !!shot.video_url;
                    const tUrl = tHasVideo ? shot.video_url : (shot.image_url || shot.metadata?.imageUrl);
                    return (
                        <div 
                            key={shot.id || `shot-${idx}`} 
                            className={`cinema-thumbnail ${idx === currentIndex ? 'active' : ''}`}
                            onClick={() => setCurrentIndex(idx)}
                            title={`Scene ${shot.sceneNum} - Shot ${shot.shotNum}`}
                        >
                            {tUrl ? (
                                tHasVideo ? (
                                    <video src={tUrl} className="cinema-media" muted preload="metadata" />
                                ) : (
                                    <img src={tUrl} alt={`Thumb ${idx}`} />
                                )
                            ) : (
                                <div className="cinema-thumbnail-empty">
                                    <ImageIcon size={16} />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default CinemaView;
