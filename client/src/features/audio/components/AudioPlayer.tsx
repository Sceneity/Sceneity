import { useState } from 'react';
import { Mic2, Pause, Play, SkipBack, SkipForward, Volume2, FileText, Settings2, SlidersHorizontal, Video, Repeat } from 'lucide-react';
import { FiDownload, FiLoader } from 'react-icons/fi';
import { useAudioContext } from '../context/useAudioContext';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import { formatTime } from '../utils/formatters';
import { isMusicItem, isSoundEffectItem, isVoiceoverItem } from '../utils/audioHelpers';
import { resolveAudioUrl } from '../utils/mediaUtils';
import SongThumbnail from './SongThumbnail';
import SubtitleViewerModal from './SubtitleViewerModal';
import StemMixerModal from './StemMixerModal';
import AudiogramModal from './AudiogramModal';
import AudioFXModal from './AudioFXModal';
import './AudioPlayer.css';

const KindIcon = ({ item }: any) => isSoundEffectItem(item) ? <Volume2 size={16} /> : <Mic2 size={16} />;

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function AudioPlayer({ isSidebarCollapsed = false }) {
    const { selectedItem, playableItems, playbackRequest, requestPlayback, clearPlaybackRequest, history } = useAudioContext();
    const [subModalOpen, setSubModalOpen] = useState(false);
    const [stemModalOpen, setStemModalOpen] = useState(false);
    const [audiogramModalOpen, setAudiogramModalOpen] = useState(false);
    const [fxModalOpen, setFxModalOpen] = useState(false);

    const [speedIndex, setSpeedIndex] = useState(1);
    const [isLooping, setIsLooping] = useState(false);

    const {
        playerRef, isPlaying, setIsPlaying, currentTime, setCurrentTime, duration, selectedIndex,
        playAtIndex, toggle, handleLoadedMetadata, handleTimeUpdate, handleSeek,
        startSeeking, cancelSeeking, commitSeek, handleEnded
    } = useAudioPlayer({ selectedItem, playableItems, playbackRequest, requestPlayback, clearPlaybackRequest });

    if (!selectedItem?.audio_url) return null;
    const subtitle = isVoiceoverItem(selectedItem)
        ? 'Voiceover'
        : isSoundEffectItem(selectedItem)
            ? 'Sound effect'
            : selectedItem.genre || selectedItem.provider || 'Music';

    const cycleSpeed = () => {
        const nextIdx = (speedIndex + 1) % SPEEDS.length;
        setSpeedIndex(nextIdx);
        if (playerRef.current) {
            playerRef.current.playbackRate = SPEEDS[nextIdx] ?? 1;
        }
    };

    const toggleLoop = () => {
        const nextLoop = !isLooping;
        setIsLooping(nextLoop);
        if (playerRef.current) {
            playerRef.current.loop = nextLoop;
        }
    };

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

    const handleTopProgressClick = (e: any) => {
        if (!duration || !playerRef.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const ratio = Math.max(0, Math.min(1, clickX / rect.width));
        const newTime = ratio * duration;
        playerRef.current.currentTime = newTime;
        setCurrentTime(newTime);
    };

    return (
        <div className={`song-fixed-player ${isSidebarCollapsed ? 'is-sidebar-collapsed' : ''}`}>
            {/* Top Micro Scrubber for Mobile */}
            <div
                className="song-player-top-progress"
                onClick={handleTopProgressClick}
                role="slider"
                aria-valuenow={currentTime}
                aria-valuemin={0}
                aria-valuemax={duration || 0}
                aria-label="Track playback progress"
                tabIndex={0}
            >
                <div className="song-player-top-progress-bar" style={{ width: `${progressPercent}%` }} />
            </div>

            <audio
                ref={playerRef}
                src={resolveAudioUrl(selectedItem.audio_url)}
                preload="metadata"
                loop={isLooping}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={handleEnded}
            />

            {/* Left: Track Thumbnail & Meta */}
            <div className="song-player-left">
                {isMusicItem(selectedItem) ? (
                    <SongThumbnail item={selectedItem} size="player" isPlaying={isPlaying} />
                ) : (
                    <span className="song-thumbnail song-thumbnail-player audio-footer-kind-icon">
                        <KindIcon item={selectedItem} />
                    </span>
                )}
                <div className="song-fixed-info">
                    <strong className="song-fixed-title">{selectedItem.title || (isSoundEffectItem(selectedItem) ? 'Untitled sound effect' : 'Untitled audio')}</strong>
                    <div className="song-fixed-meta">
                        <span className="song-fixed-subtitle">{subtitle}</span>
                        <span className="song-fixed-dot">•</span>
                        <span className="song-fixed-timing-badge" title="Playback Time">
                            <span className="song-time-current">{formatTime(currentTime)}</span>
                            <span className="song-time-sep">/</span>
                            <span className="song-time-duration">{formatTime(duration)}</span>
                        </span>
                    </div>
                </div>
            </div>

            {/* Center: Playback Navigation Controls */}
            <div className="song-player-center">
                <button
                    type="button"
                    className="song-player-ctrl-btn"
                    onClick={() => playAtIndex(selectedIndex - 1)}
                    title="Previous audio"
                    disabled={playableItems.length < 2}
                >
                    <SkipBack size={16} />
                </button>
                <button
                    type="button"
                    className="song-player-play-btn"
                    onClick={toggle}
                    title={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
                </button>
                <button
                    type="button"
                    className="song-player-ctrl-btn"
                    onClick={() => playAtIndex(selectedIndex + 1)}
                    title="Next audio"
                    disabled={playableItems.length < 2}
                >
                    <SkipForward size={16} />
                </button>
            </div>

            {/* Right: Scrubber & Tools */}
            <div className="song-player-right">
                <div className="song-player-progress">
                    <span className="song-time-label">{formatTime(currentTime)}</span>
                    <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        step="0.01"
                        value={Math.min(currentTime, duration || 0)}
                        onMouseDown={startSeeking}
                        onTouchStart={startSeeking}
                        onChange={handleSeek}
                        onMouseUp={commitSeek}
                        onTouchEnd={commitSeek}
                        onTouchCancel={cancelSeeking}
                        aria-label="Song progress"
                        className="song-progress-slider"
                    />
                    <span className="song-time-label">{formatTime(duration)}</span>
                </div>

                <div className="song-player-tools">
                    <button
                        type="button"
                        className={`song-player-tool-btn ${isLooping ? 'is-active' : ''}`}
                        onClick={toggleLoop}
                        title="Loop track"
                    >
                        <Repeat size={15} />
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn speed-btn"
                        onClick={cycleSpeed}
                        title="Playback Speed"
                    >
                        <span>{SPEEDS[speedIndex]}x</span>
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn"
                        onClick={() => setSubModalOpen(true)}
                        title="Subtitles & SRT"
                    >
                        <FileText size={15} />
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn"
                        onClick={() => setFxModalOpen(true)}
                        title="Audio EQ & Sound FX Studio"
                    >
                        <Settings2 size={15} />
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn"
                        onClick={() => setStemModalOpen(true)}
                        title="4-Track Stem Mixer"
                    >
                        <SlidersHorizontal size={15} />
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn"
                        onClick={() => setAudiogramModalOpen(true)}
                        title="Create Video Audiogram (MP4)"
                    >
                        <Video size={15} />
                    </button>

                    <button
                        type="button"
                        className="song-player-tool-btn download-btn"
                        onClick={(event) => history.download(selectedItem, event)}
                        disabled={history.downloadingId === selectedItem.id}
                        title="Download audio"
                    >
                        {history.downloadingId === selectedItem.id ? (
                            <FiLoader className="spin" size={15} />
                        ) : (
                            <FiDownload size={15} strokeWidth={2.2} />
                        )}
                    </button>
                </div>
            </div>

            {/* Modals */}
            <AudioFXModal
                isOpen={fxModalOpen}
                onClose={() => setFxModalOpen(false)}
                audioTrack={selectedItem}
            />

            <SubtitleViewerModal
                isOpen={subModalOpen}
                onClose={() => setSubModalOpen(false)}
                audioTrack={selectedItem}
            />

            <StemMixerModal
                isOpen={stemModalOpen}
                onClose={() => setStemModalOpen(false)}
                audioTrack={selectedItem}
            />

            <AudiogramModal
                isOpen={audiogramModalOpen}
                onClose={() => setAudiogramModalOpen(false)}
                audioTrack={selectedItem}
            />
        </div>
    );
}
