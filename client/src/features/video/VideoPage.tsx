import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import apiClient from '../../services/apiClient';
import {
    FiVideo, FiZap, FiGrid,
    FiHeart, FiTrash2, FiEdit2
} from 'react-icons/fi';
import {
    Clapperboard, Timer, Orbit, Eye, Move, Maximize,
    ScanLine, CircleDot, Aperture, Video,
    Download, Pencil, Share2, Plus, Sparkles,
    Play, Pause, Copy, ExternalLink,
    Volume2, VolumeX, Maximize2, Minimize2, SkipBack, SkipForward,
    Sliders, X, ChevronDown, Film, Palette, Tv
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import Header from '../../components/Header';
import Masonry, { ResponsiveMasonry } from 'react-responsive-masonry';
import { LazyLoadComponent } from 'react-lazy-load-image-component';
import { useVideoGalleryQuery, useVideoGalleryMutations } from './hooks/useVideoGallery';
import { useCreditsQuery, useBillingInfoQuery, useChatHistoryQuery, useInvalidation } from '../../hooks/useQueryHooks';
import ImageToVideoUpload from './components/ImageToVideoUpload';
import CameraMotionControl from './components/CameraMotionControl';
import MagicPromptControl from './components/MagicPromptControl';
import './VideoPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';

/* ── Motion style presets ── */
const MOTION_STYLES = [
    { id: 'none', name: 'Auto', icon: Clapperboard },
    { id: 'cinematic', name: 'Cinematic', icon: Aperture },
    { id: 'slow-motion', name: 'Slow‑Mo', icon: Timer },
    { id: 'drone', name: 'Drone', icon: Eye },
    { id: 'timelapse', name: 'Timelapse', icon: ScanLine },
    { id: 'handheld', name: 'Handheld', icon: Move },
    { id: 'tracking', name: 'Tracking', icon: Move },
    { id: 'zoom', name: 'Zoom', icon: Maximize },
    { id: 'orbit', name: 'Orbit', icon: Orbit },
    { id: 'static', name: 'Static', icon: CircleDot },
    { id: 'first-person', name: 'POV', icon: Video },
    { id: 'cyberpunk', name: 'Cyberpunk', icon: Tv },
    { id: 'vintage-film', name: 'Vintage', icon: Film },
    { id: 'anime', name: 'Anime', icon: Palette },
];

const DURATION_PRESETS = [
    { id: 3, label: '3s' },
    { id: 5, label: '5s' },
    { id: 8, label: '8s' },
    { id: 10, label: '10s' },
    { id: 15, label: '15s', badge: 'PRO' },
    { id: 20, label: '20s', badge: 'POWER' },
];

const SIZE_PRESETS = [
    { id: '16:9', w: 1280, h: 720, label: '16:9' },
    { id: '9:16', w: 720, h: 1280, label: '9:16' },
    { id: '1:1', w: 1024, h: 1024, label: '1:1' },
    { id: '4:3', w: 1024, h: 768, label: '4:3' },
    { id: '21:9', w: 1680, h: 720, label: '21:9' },
];

const FPS_PRESETS = [
    { id: 24, label: '24 fps', badge: 'CINEMA', minTier: 'free' },
    { id: 30, label: '30 fps', badge: 'STD', minTier: 'free' },
    { id: 60, label: '60 fps', badge: 'PRO', minTier: 'pro' },
];

const tierOrder = { free: 0, basic: 1, pro: 2, power: 3, admin: 4 };

const QUALITY_PRESETS = [
    { id: '480', label: '480p', minTier: 'free' },
    { id: '720', label: '720p', minTier: 'free' },
    { id: '1080', label: '1080p', minTier: 'pro' },
    { id: '2k', label: '2K', minTier: 'power' },
    { id: '4k', label: '4K', minTier: 'power' },
];

const VideoSettingDropdown = ({ label, value, options, onChange, showRatio = false }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    const [isDropUp, setIsDropUp] = useState(false);
    const dropdownRef = useRef<any>(null);
    const selectedOption = options.find((option: any) => option.id === value) || options[0];

    useEffect(() => {
        if (!isOpen) return undefined;
        const handleClickOutside = (event: any) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        const updateDirection = () => {
            if (!dropdownRef.current) return;
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 220;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        };

        updateDirection();
        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('resize', updateDirection);
        window.addEventListener('scroll', updateDirection, true);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('resize', updateDirection);
            window.removeEventListener('scroll', updateDirection, true);
        };
    }, [isOpen]);

    const handleToggle = () => {
        if (!isOpen && dropdownRef.current) {
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 220;
            setIsDropUp(spaceBelow < menuHeight && spaceAbove > spaceBelow);
        }
        setIsOpen((open) => !open);
    };

    return (
        <div className="v-setting-item">
            <span className="v-controls-label">{label}</span>
            <div className={`v-setting-dropdown-container ${isDropUp ? 'dropup' : ''} ${isOpen ? 'is-open' : ''}`} ref={dropdownRef}>
                <button
                    className="v-setting-dropdown-btn"
                    type="button"
                    onClick={handleToggle}
                    aria-expanded={isOpen}
                >
                    <span className="v-setting-dropdown-value">
                        {showRatio && (
                            <span className="v-ratio-preview-wrap">
                                <span className={`v-ratio-preview v-ratio-${String(selectedOption?.id || '16-9').replace(':', '-')}`} />
                            </span>
                        )}
                        <span>{selectedOption?.label || value}</span>
                    </span>
                    <ChevronDown size={16} className={`v-setting-dropdown-chevron ${isOpen ? 'open' : ''}`} />
                </button>

                {isOpen && (
                    <div className="v-setting-dropdown-menu">
                        {options.map((option: any) => (
                            <button
                                key={option.id}
                                type="button"
                                className={`v-setting-dropdown-option ${option.id === value ? 'active' : ''}`}
                                disabled={option.disabled}
                                onClick={() => {
                                    if (option.disabled) return;
                                    onChange(option.id);
                                    setIsOpen(false);
                                }}
                            >
                                <span className="v-setting-dropdown-option-main">
                                    {showRatio && (
                                        <span className="v-ratio-preview-wrap">
                                            <span className={`v-ratio-preview v-ratio-${String(option.id).replace(':', '-')}`} />
                                        </span>
                                    )}
                                    <span>{option.label}</span>
                                </span>
                                {option.badge && <span className="v-setting-dropdown-badge">{option.badge}</span>}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default function VideoPage() {
    const navigate = useNavigate();
    const location = useLocation();

    /* ── Sidebar ── */
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);

    // Data fetched via React Query
    const { data: chatHistory = [] } = useChatHistoryQuery();
    const { data: billingData } = useBillingInfoQuery();
    useCreditsQuery();
    const { invalidateCredits, invalidateGallery } = useInvalidation();

    const userTier = billingData?.billing?.tier || 'free';

    useEffect(() => {
        if (billingData?.success && billingData?.billing) {
            const tier = String(billingData.billing.tier || 'free');
            const order = (tierOrder as Record<string, number>)[tier] || 0;
            if (order >= 3) { setSelectedProvider('kling-pro'); setSelectedQuality('4k'); }
            else if (order >= 2) { setSelectedProvider('kling-standard'); setSelectedQuality('720'); }
            else if (order >= 1) { setSelectedProvider('wan-2.1'); setSelectedQuality('720'); }
            else { setSelectedProvider('minimax'); setSelectedQuality('720'); }
        }
    }, [billingData]);

    /* ── Tab ── */
    const [activeTab, setActiveTab] = useState('generate'); // 'generate' | 'gallery'
    const [isMobileSettingsOpen, setIsMobileSettingsOpen] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const requestedTab = params.get('tab') || location.state?.tab;

        if (requestedTab === 'generate' || requestedTab === 'gallery') {
            setActiveTab(requestedTab);
        }
    }, [location.search, location.state?.tab]);

    /* ── Generate State ── */
    const [mode, setMode] = useState(location.state?.seedImage ? 'img2video' : 'text2video');
    const [startImage, setStartImage] = useState(location.state?.seedImage || null);
    const [endImage, setEndImage] = useState<any>(null);
    const [hasImportedSeed, setHasImportedSeed] = useState(Boolean(location.state?.seedImage));

    const [prompt, setPrompt] = useState(location.state?.prompt || '');
    const [negativePrompt, setNegativePrompt] = useState('');
    const [selectedStyle, setSelectedStyle] = useState('none');
    const [selectedCameraMotion, setSelectedCameraMotion] = useState('none');
    const [motionStrength, setMotionStrength] = useState(1.0);
    const [selectedDuration, setSelectedDuration] = useState(5);
    const [selectedFps, setSelectedFps] = useState(24);
    const [selectedSize, setSelectedSize] = useState('16:9');
    const [selectedProvider, setSelectedProvider] = useState('fal');
    const [selectedQuality, setSelectedQuality] = useState('720');
    const [generatedVideo, setGeneratedVideo] = useState<any>(null);
    const [generatedMeta, setGeneratedMeta] = useState<any>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [genProgress, setGenProgress] = useState(0);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [genError, setGenError] = useState<any>(null);

    useEffect(() => {
        if (location.state?.seedImage) {
            setStartImage(location.state.seedImage);
            setMode('img2video');
            setHasImportedSeed(true);
        }
        if (location.state?.prompt) {
            setPrompt(location.state.prompt);
        }
    }, [location.state?.seedImage, location.state?.prompt]);


    // Credits are now managed by React Query

    /* ── Custom Player State ── */
    const videoRef = useRef<any>(null);
    const progressRef = useRef<any>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [showVolume, setShowVolume] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [withAudio, setWithAudio] = useState(false);
    const controlsTimerRef = useRef<any>(null);
    const intervalRef = useRef<any>(null);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, []);

    /* ── Gallery State ── */
    const { data: gallery = [], isLoading: galleryLoading, isError, error, refetch, isFetching } = useVideoGalleryQuery();
    const { handleFavorite, handleDeleteVideo } = useVideoGalleryMutations();

    const promptRef = useRef<any>(null);
    const playerWrapperRef = useRef<any>(null);

    /* ── Custom Player Handlers ── */
    const formatTime = (t: any) => {
        if (!t || isNaN(t)) return '0:00';
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const togglePlay = useCallback(() => {
        const v = videoRef.current;
        if (!v) return;
        if (v.paused) { 
            v.play()
                .then(() => setIsPlaying(true))
                .catch(() => {});
        }
        else { v.pause(); setIsPlaying(false); }
    }, []);

    const handleTimeUpdate = useCallback(() => {
        const v = videoRef.current;
        if (!v) return;
        setCurrentTime(v.currentTime);
        setProgress(v.duration ? (v.currentTime / v.duration) * 100 : 0);
    }, []);

    const handleLoadedMetadata = useCallback(() => {
        const v = videoRef.current;
        if (v) setDuration(v.duration);
    }, []);

    const handleProgressClick = useCallback((e: any) => {
        const v = videoRef.current;
        const bar = progressRef.current;
        if (!v || !bar) return;
        const rect = bar.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        v.currentTime = pct * v.duration;
    }, []);

    const handleVolumeChange = useCallback((e: any) => {
        const val = parseFloat(e.target.value);
        setVolume(val);
        if (videoRef.current) {
            videoRef.current.volume = val;
            setIsMuted(val === 0);
        }
    }, []);

    const toggleMute = useCallback(() => {
        const v = videoRef.current;
        if (!v) return;
        if (isMuted) {
            v.muted = false;
            setIsMuted(false);
            v.volume = volume || 1;
        } else {
            v.muted = true;
            setIsMuted(true);
        }
    }, [isMuted, volume]);

    // Fullscreen state sync
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
        };
    }, []);

    const toggleFullscreen = useCallback(() => {
        const el = playerWrapperRef.current;
        if (!el) return;
        if (!document.fullscreenElement) {
            el.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    }, []);

    const skipTime = useCallback((delta: any) => {
        const v = videoRef.current;
        if (v) v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + delta));
    }, []);

    const lastMoveRef = useRef(0);

    const handleMouseMovePlayer = useCallback(() => {
        const now = Date.now();
        if (now - lastMoveRef.current < 100) return;
        lastMoveRef.current = now;

        setShowControls(true);
        if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
        controlsTimerRef.current = setTimeout(() => {
            if (videoRef.current && !videoRef.current.paused) setShowControls(false);
        }, 2500);
    }, []);

    // Reset player state when video changes
    useEffect(() => {
        if (generatedVideo) {
            setIsPlaying(false);
            setProgress(0);
            setCurrentTime(0);
            setShowControls(true);
        }
    }, [generatedVideo]);

    const handleEditFromCanvas = useCallback((videoUrl: any) => {
        if (!videoUrl) return;
        navigate('/video-editor/new', { state: { importedVideo: videoUrl } });
    }, [navigate]);



    // Fetching is now automatically handled by React Query using useVideoGalleryQuery

    const recentVideos = useMemo(
        () => gallery.filter((vid: any) => vid.video_url).slice(0, 6),
        [gallery]
    );

    const handleRecentVideoSelect = useCallback((vid: any) => {
        if (!vid?.video_url) return;
        setGeneratedVideo(vid.video_url);
        setGeneratedMeta({
            prompt: vid.prompt,
            provider: vid.provider,
            duration: vid.duration,
            aspectRatio: vid.aspect_ratio,
            quality: vid.quality,
            source: 'recent'
        });
        setGenError(null);
    }, []);

    /* ── Generate Video ── */
    const handleGenerate = useCallback(async () => {
        if (isGenerating) return;

        // Validation for mode
        if (mode === 'img2video' && !startImage) {
            setGenError('Please select or upload a Start Frame image for Image-to-Video generation.');
            return;
        }

        if (mode === 'text2video' && !prompt.trim()) {
            setGenError('Please enter a description for the video you want to create.');
            return;
        }

        setIsGenerating(true);
        setGenError(null);
        setGeneratedVideo(null);
        setGeneratedMeta(null);
        setGenProgress(0);
        setElapsedTime(0);

        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = setInterval(() => {
            setGenProgress(prev => {
                if (prev < 30) return prev + 2;
                if (prev < 60) return prev + 1;
                if (prev < 90) return prev + 0.5;
                if (prev < 98) return prev + 0.1;
                return prev;
            });
            setElapsedTime(prev => prev + 1);
        }, 1000);

        const resMap: Record<string, number> = { '480': 480, '720': 720, '1080': 1080, '2k': 1440, '4k': 2160 };
        const targetH = resMap[selectedQuality] || 720;
        let w = 1280, h = 720;

        if (selectedSize === '16:9') { h = targetH; w = Math.round((h * 16) / 9); }
        else if (selectedSize === '9:16') { w = targetH; h = Math.round((w * 16) / 9); }
        else if (selectedSize === '1:1') { w = targetH; h = targetH; }
        else if (selectedSize === '4:3') { h = targetH; w = Math.round((h * 4) / 3); }
        else if (selectedSize === '21:9') { h = targetH; w = Math.round((h * 21) / 9); }

        // Ensure even dimensions
        w = w % 2 === 0 ? w : w + 1;
        h = h % 2 === 0 ? h : h + 1;

        try {
            const endpoint = mode === 'img2video' ? `/video/generate` : `/video/generate`;
            const payload = {
                prompt: prompt.trim() || 'cinematic motion, fluid camera movement',
                provider: selectedProvider,
                style: selectedStyle,
                cameraMotion: selectedCameraMotion,
                motionStrength,
                duration: selectedDuration,
                fps: selectedFps,
                quality: selectedQuality,
                width: w,
                height: h,
                negativePrompt: negativePrompt || undefined,
                includeAudio: withAudio,
                aspectRatio: selectedSize,
                mode,
                imageUrl: mode === 'img2video' ? startImage : undefined,
                startImageUrl: mode === 'img2video' ? startImage : undefined,
                endImageUrl: mode === 'img2video' && endImage ? endImage : undefined,
            };

            const res = await apiClient.post(endpoint, payload);

            if (res.data.success && (res.data.video || res.data.videoUrl)) {
                const vidUrl = res.data.video || res.data.videoUrl;
                setGeneratedVideo(vidUrl);
                setGeneratedMeta({
                    id: res.data.id,
                    prompt: res.data.prompt || prompt,
                    style: res.data.style || selectedStyle,
                    cameraMotion: res.data.cameraMotion || selectedCameraMotion,
                    provider: res.data.provider || selectedProvider,
                    fps: selectedFps,
                    status: res.data.status,
                    time: res.data.generationTime,
                });
            } else if (res.data.status === 'processing' || res.data.status === 'queued') {
                setGenError('Video generation queued in the background. Check your Gallery in a couple of minutes.');
            } else {
                setGenError('No video was returned. Please try a different prompt or provider.');
            }
        } catch (err: any) {
            if (err.response?.status === 402) {
                setGenError('Insufficient credits. Please upgrade or top up credits to generate video.');
            } else {
                setGenError(err.response?.data?.error || err.response?.data?.details || 'Generation failed. Please try again.');
            }
        } finally {
            if (intervalRef.current) clearInterval(intervalRef.current);
            setGenProgress(100);
            setTimeout(() => setIsGenerating(false), 500);
            invalidateCredits();
            invalidateGallery();
        }
    }, [
        prompt,
        mode,
        startImage,
        endImage,
        isGenerating,
        selectedProvider,
        selectedStyle,
        selectedCameraMotion,
        motionStrength,
        selectedDuration,
        selectedFps,
        selectedSize,
        selectedQuality,
        withAudio,
        negativePrompt,
        invalidateCredits,
        invalidateGallery
    ]);

    /* ── Download / Share / Favorite / Delete ── */
    const handleDownload = (url: any) => {
        if (!url) return;
        
        const filename = `sceneity-video-${Date.now()}.mp4`;
        const downloadUrl = `${API_BASE}/upload/proxy-download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
        
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    const handleShare = async (url: any) => {
        if (!url) return;
        try {
            await navigator.clipboard.writeText(url);
            alert('Video link copied!');
        } catch {
            window.open(url, '_blank');
        }
    };

    const handleReset = () => {
        setGeneratedVideo(null);
        setGeneratedMeta(null);
        setGenError(null);
    };

    /* ═══════ RENDER ═══════ */
    return (
        <div className="video-layout">
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onNewChat={() => navigate('/')}
                onVideoClick={() => {}}
                onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
                isDesktopOpen={isDesktopSidebarOpen}
                history={chatHistory}
                onToggleDesktop={() => setIsDesktopSidebarOpen(prev => !prev)}
            />

            <div className="video-page">
                <Header
                    logoTo="/video"
                    onMenuClick={() => window.innerWidth > 900 ? setIsDesktopSidebarOpen(p => !p) : setSidebarOpen(true)}
                    right={
                        <div className="video-tabs">
                            <button type="button" className={`video-tab ${activeTab === 'generate' ? 'active' : ''}`} onClick={() => setActiveTab('generate')}>
                                <FiZap size={14} /><span>Generate</span>
                            </button>
                            <button type="button" className={`video-tab ${activeTab === 'gallery' ? 'active' : ''}`} onClick={() => setActiveTab('gallery')}>
                                <FiGrid size={14} /><span>Gallery</span>
                            </button>
                            <button type="button" className="video-tab" onClick={() => navigate('/video-editor')}>
                                <FiEdit2 size={14} /><span>Projects</span>
                            </button>
                        </div>
                    }
                />

                {/* ══════ GENERATE TAB ══════ */}
                {activeTab === 'generate' && (
                    <div className={`video-workspace ${generatedVideo || isGenerating ? 'has-result' : 'is-empty'}`}>
                        {/* Mobile FAB */}
                        <button 
                            className="mobile-generator-fab"
                            type="button"
                            aria-label="Open generator settings"
                            onClick={() => setIsMobileSettingsOpen(true)}
                        >
                            <Sparkles size={20} />
                        </button>

                        {/* Mobile Overlay */}
                        {isMobileSettingsOpen && (
                            <div
                                className="mobile-generator-overlay"
                                role="presentation"
                                onClick={() => setIsMobileSettingsOpen(false)}
                            />
                        )}

                        {/* Left Controls */}
                        <div className={`video-controls v-generator-panel ${isMobileSettingsOpen ? 'mobile-open' : ''}`}>
                            <div className="mobile-sheet-header">
                                <h3>Video Generator Settings</h3>
                                <button
                                    className="mobile-sheet-close"
                                    type="button"
                                    aria-label="Close generator settings"
                                    onClick={() => setIsMobileSettingsOpen(false)}
                                >
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="v-controls-body">
                                {/* Mode & Keyframing (Image-to-Video / Text-to-Video) */}
                                <div className="v-controls-section">
                                    <ImageToVideoUpload
                                        mode={mode}
                                        setMode={setMode}
                                        startImage={startImage}
                                        setStartImage={setStartImage}
                                        endImage={endImage}
                                        setEndImage={setEndImage}
                                        hasImportedSeed={hasImportedSeed}
                                    />
                                </div>

                                {/* Prompt & Magic Prompt */}
                                <div className="v-controls-section">
                                    <span className="v-controls-label">Prompt</span>
                                    <div className="v-prompt-box">
                                        <textarea
                                            ref={promptRef}
                                            className="v-prompt-textarea"
                                            placeholder={mode === 'img2video' ? "Describe camera movement and motion for this image…" : "Describe the video you want to create…"}
                                            value={prompt}
                                            onChange={(e) => setPrompt(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); }
                                            }}
                                        />
                                    </div>
                                    <MagicPromptControl
                                        prompt={prompt}
                                        setPrompt={setPrompt}
                                        selectedStyle={selectedStyle}
                                        selectedCameraMotion={selectedCameraMotion}
                                        negativePrompt={negativePrompt}
                                        setNegativePrompt={setNegativePrompt}
                                    />
                                </div>

                                {/* 6-Axis Camera Motion & Strength */}
                                <div className="v-controls-section">
                                    <CameraMotionControl
                                        selectedCameraMotion={selectedCameraMotion}
                                        setSelectedCameraMotion={setSelectedCameraMotion}
                                        motionStrength={motionStrength}
                                        setMotionStrength={setMotionStrength}
                                    />
                                </div>

                                {/* Motion / Visual Styles */}
                                <div className="v-controls-section">
                                    <span className="v-controls-label">Visual Style</span>
                                    <div className="v-style-grid">
                                        {MOTION_STYLES.map((s) => {
                                            const Icon = s.icon;
                                            return (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    className={`v-style-card ${selectedStyle === s.id ? 'active' : ''}`}
                                                    onClick={() => setSelectedStyle(s.id)}
                                                >
                                                    <span className="v-style-card-icon">
                                                        <Icon size={16} />
                                                    </span>
                                                    <span className="v-style-card-name">{s.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Quality, Duration, Aspect Ratio, Audio */}
                                <div className="v-controls-section">
                                    <div className="v-settings-grid">
                                        <VideoSettingDropdown
                                            label="Quality"
                                            value={selectedQuality}
                                            onChange={setSelectedQuality}
                                            options={QUALITY_PRESETS.map((q) => ({
                                                ...q,
                                                disabled: ((tierOrder as Record<string, number>)[userTier] ?? 0) < ((tierOrder as Record<string, number>)[q.minTier] ?? 0),
                                                badge: ((tierOrder as Record<string, number>)[userTier] ?? 0) < ((tierOrder as Record<string, number>)[q.minTier] ?? 0) ? q.minTier.toUpperCase() : null,
                                            }))}
                                        />

                                        <VideoSettingDropdown
                                            label="Duration"
                                            value={selectedDuration}
                                            onChange={setSelectedDuration}
                                            options={DURATION_PRESETS}
                                        />

                                        <VideoSettingDropdown
                                            label="Frame Rate"
                                            value={selectedFps}
                                            onChange={setSelectedFps}
                                            options={FPS_PRESETS.map((f) => ({
                                                ...f,
                                                disabled: f.minTier ? ((tierOrder as Record<string, number>)[userTier] ?? 0) < ((tierOrder as Record<string, number>)[f.minTier] ?? 0) : false,
                                                badge: f.minTier && ((tierOrder as Record<string, number>)[userTier] ?? 0) < ((tierOrder as Record<string, number>)[f.minTier] ?? 0) ? f.minTier.toUpperCase() : f.badge,
                                            }))}
                                        />

                                        <VideoSettingDropdown
                                            label="Aspect Ratio"
                                            value={selectedSize}
                                            onChange={setSelectedSize}
                                            options={SIZE_PRESETS}
                                            showRatio
                                        />

                                        <div className="v-setting-item v-setting-item-full">
                                            <span className="v-controls-label">Audio</span>
                                            <button
                                                className={`v-preset v-audio-btn v-audio-toggle ${withAudio ? 'active' : ''}`}
                                                type="button"
                                                onClick={() => setWithAudio(!withAudio)}
                                                title="Toggle Audio"
                                            >
                                                {withAudio ? <Volume2 size={15} /> : <VolumeX size={15} />}
                                                <span>{withAudio ? 'Voice & Ambience' : 'Muted'}</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Generate Footer */}
                            <div className="v-controls-footer">
                                <button
                                    className="v-generate-btn"
                                    onClick={() => {
                                        setIsMobileSettingsOpen(false);
                                        handleGenerate();
                                    }}
                                    disabled={isGenerating || (mode === 'text2video' && !prompt.trim()) || (mode === 'img2video' && !startImage)}
                                    aria-label="Generate Video"
                                >
                                    {isGenerating ? (
                                        <><span className="v-btn-spinner" /> Generating Video…</>
                                    ) : (
                                        <><Sparkles size={16} /> {mode === 'img2video' ? 'Animate Image (I2V)' : 'Generate Video'}</>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Right Canvas — Redesigned */}
                        <main className="video-canvas">
                            <h1 className="sr-only">AI Video Generator - Sceneity</h1>
                            {isGenerating && (
                                <div className="v-canvas-loading">
                                    <div className="v-loading-orb">
                                        <div className="v-orb-ring" />
                                        <div className="v-orb-ring delay" />
                                        <Clapperboard size={24} className="v-orb-icon" />
                                    </div>
                                    <div className="v-loading-progress-container">
                                        <div className="v-loading-progress-bar">
                                            <div className="v-loading-progress-fill" style={{ width: `${genProgress}%` }} />
                                        </div>
                                        <div className="v-loading-progress-info">
                                            <span className="v-loading-timer">{elapsedTime}s elapsed</span>
                                            <span className="v-loading-percentage">{Math.round(genProgress)}%</span>
                                        </div>
                                    </div>
                                    <div className="v-loading-dots">
                                        <span /><span /><span />
                                    </div>
                                </div>
                            )}

                            {genError && !isGenerating && (
                                <div className="v-canvas-error">
                                    <p>{genError}</p>
                                    <button className="v-canvas-chip" onClick={() => setGenError(null)}>Dismiss</button>
                                </div>
                            )}

                            {generatedVideo && !isGenerating && (
                                <div className="v-canvas-result">
                                    <div
                                        className={`v-player ${showControls ? 'show-controls' : ''}`}
                                        ref={playerWrapperRef}
                                        onMouseMove={handleMouseMovePlayer}
                                        onMouseLeave={() => { if (isPlaying) setShowControls(false); }}
                                    >
                                        {/* Hidden native video — no controls */}
                                        <video
                                            ref={videoRef}
                                            src={generatedVideo}
                                            loop
                                            playsInline
                                            preload="metadata"
                                            onClick={togglePlay}
                                            onTimeUpdate={handleTimeUpdate}
                                            onLoadedMetadata={handleLoadedMetadata}
                                            onPlay={() => setIsPlaying(true)}
                                            onPause={() => setIsPlaying(false)}
                                        />



                                        {/* Floating side actions */}
                                        <div className="v-result-overlay-actions">
                                            <button className="v-overlay-action-btn" onClick={() => handleDownload(generatedVideo)} title="Download">
                                                <Download size={18} />
                                                <span className="v-action-tooltip">Download</span>
                                            </button>
                                            <button className="v-overlay-action-btn" onClick={() => handleEditFromCanvas(generatedVideo)} title="Edit">
                                                <Pencil size={18} />
                                                <span className="v-action-tooltip">Edit</span>
                                            </button>
                                            <button className="v-overlay-action-btn" onClick={() => handleShare(generatedVideo)} title="Share">
                                                <Share2 size={18} />
                                                <span className="v-action-tooltip">Share</span>
                                            </button>
                                        </div>

                                        {/* Custom bottom controls bar */}
                                        <div className="v-player-controls">
                                            {/* Progress bar */}
                                            <div className="v-player-progress" ref={progressRef} onClick={handleProgressClick}>
                                                <div className="v-player-progress-fill" style={{ width: `${progress}%` }} />
                                                <div className="v-player-progress-thumb" style={{ left: `${progress}%` }} />
                                            </div>

                                            <div className="v-player-controls-row">
                                                {/* Left: play, skip, time */}
                                                <div className="v-player-left">
                                                    <button className="v-player-btn" onClick={togglePlay}>
                                                        {isPlaying ? <Pause size={18} /> : <Play size={18} fill="white" />}
                                                    </button>
                                                    <button className="v-player-btn small" onClick={() => skipTime(-5)}>
                                                        <SkipBack size={15} />
                                                    </button>
                                                    <button className="v-player-btn small" onClick={() => skipTime(5)}>
                                                        <SkipForward size={15} />
                                                    </button>
                                                    <span className="v-player-time">
                                                        {formatTime(currentTime)} / {formatTime(duration)}
                                                    </span>
                                                </div>

                                                {/* Right: volume, fullscreen */}
                                                <div className="v-player-right">
                                                    <div className="v-player-volume-wrap" onMouseEnter={() => setShowVolume(true)} onMouseLeave={() => setShowVolume(false)}>
                                                        <button className="v-player-btn" onClick={toggleMute}>
                                                            {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                                                        </button>
                                                        {showVolume && (
                                                            <input
                                                                type="range"
                                                                className="v-player-volume-slider"
                                                                min="0" max="1" step="0.05"
                                                                value={isMuted ? 0 : volume}
                                                                onChange={handleVolumeChange}
                                                            />
                                                        )}
                                                    </div>
                                                    <button className="v-player-btn" onClick={toggleFullscreen}>
                                                        {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bottom toolbar */}
                                    <div className="v-result-toolbar">
                                        {generatedMeta?.prompt && (
                                            <p className="v-result-meta" title={generatedMeta.prompt}>
                                                {generatedMeta.prompt}
                                            </p>
                                        )}
                                        <div className="v-toolbar-group">
                                            <button className="v-toolbar-btn icon" onClick={() => handleDownload(generatedVideo)} title="Download">
                                                <Download size={16} />
                                            </button>
                                            <button className="v-toolbar-btn icon" onClick={() => handleEditFromCanvas(generatedVideo)} title="Edit">
                                                <Pencil size={16} />
                                            </button>
                                            <button className="v-toolbar-btn icon" onClick={() => handleShare(generatedVideo)} title="Share">
                                                <Share2 size={16} />
                                            </button>
                                            <button className="v-toolbar-btn icon" onClick={() => {
                                                navigator.clipboard.writeText(generatedVideo);
                                                alert('Video URL copied!');
                                            }} title="Copy link">
                                                <Copy size={16} />
                                            </button>
                                            <button className="v-toolbar-btn icon" onClick={() => window.open(generatedVideo, '_blank')} title="Open in new tab">
                                                <ExternalLink size={16} />
                                            </button>
                                        </div>
                                        <div className="v-toolbar-divider" />
                                        <button className="v-toolbar-btn primary" onClick={handleReset}>
                                            <Plus size={15} />
                                            <span>New Video</span>
                                        </button>
                                    </div>


                                </div>
                            )}

                            {!generatedVideo && !isGenerating && !genError && (
                                <div className="v-canvas-empty">
                                    <div className="v-canvas-empty-icon">
                                        <div className="v-empty-glow" />
                                        <Play size={28} />
                                    </div>
                                    <h3>Generate a video</h3>
                                    <p>Write a prompt, choose your settings, and create a new video.</p>
                                    <div className="v-canvas-chips">
                                        <button className="v-canvas-chip" type="button" onClick={() => navigate('/video-editor')}>
                                            <FiEdit2 size={14} />
                                            Open projects
                                        </button>
                                    </div>

                                    {recentVideos.length > 0 && (
                                        <div className="recent-videos">
                                            <div className="recent-videos-header">Recent generations</div>
                                            <div className="recent-videos-grid">
                                                <ResponsiveMasonry columnsCountBreakPoints={{350: 2, 750: 3, 1024: 3}}>
                                                    <Masonry gutter="8px">
                                                        {recentVideos.map((vid: any) => (
                                                            <div key={vid.id} style={{ width: '100%', display: 'block' }}>
                                                                <LazyLoadComponent 
                                                                    placeholder={<div style={{ width: '100%', aspectRatio: '16/9', background: '#f1f5f9', borderRadius: '10px' }} />}
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        className="recent-video-card"
                                                                        onClick={() => handleRecentVideoSelect(vid)}
                                                                        title={vid.prompt || 'Recent generated video'}
                                                                    >
                                                                        <video
                                                                            src={vid.video_url}
                                                                            muted
                                                                            playsInline
                                                                            preload="metadata"
                                                                        />
                                                                    </button>
                                                                </LazyLoadComponent>
                                                            </div>
                                                        ))}
                                                    </Masonry>
                                                </ResponsiveMasonry>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </main>
                    </div>
                )}

                {/* ══════ GALLERY TAB ══════ */}
                {activeTab === 'gallery' && (
                    <div className="v-gallery-container">
                        {isFetching && !galleryLoading && <div className="fetching-indicator">Refreshing...</div>}
                        {isError && (
                            <div className="error-box">
                                <h3>Failed to load gallery</h3>
                                <p>{error?.message || 'Unknown error occurred'}</p>
                                <button className="canvas-chip" onClick={() => refetch()}>Retry</button>
                            </div>
                        )}
                        <div className="v-gallery-grid">
                            <ResponsiveMasonry columnsCountBreakPoints={{350: 2, 750: 3, 1024: 3}}>
                                <Masonry gutter="8px">
                                    {galleryLoading && (
                                        Array.from({ length: 8 }).map((_, i) => (
                                            <div key={`v-skeleton-${i}`} className="v-gallery-card video-skeleton-card">
                                                <div className="skeleton-image" />
                                            </div>
                                        ))
                                    )}
                                    {!galleryLoading && !isError && gallery.length === 0 && (
                                        <div className="v-gallery-empty">
                                            <FiVideo size={32} />
                                            <p>No videos yet. Generate your first creation!</p>
                                            <button className="v-canvas-chip" onClick={() => setActiveTab('generate')}>Go to Generate</button>
                                        </div>
                                    )}
                                    {!isError && gallery.map((vid: any) => (
                                        <div key={vid.id} style={{ width: '100%', display: 'block' }}>
                                            <LazyLoadComponent 
                                                placeholder={<div style={{ width: '100%', aspectRatio: '16/9', background: '#000', borderRadius: '12px' }} />}
                                            >
                                                <div className="v-gallery-card">
                                                    {vid.video_url ? (
                                                        <video
                                                            src={vid.video_url}
                                                            muted
                                                            loop
                                                            playsInline
                                                            preload="metadata"
                                                            onMouseEnter={(e) => {
                                                                e.currentTarget.play().catch(() => {});
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.currentTarget.pause();
                                                                e.currentTarget.currentTime = 0;
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="v-gallery-card-placeholder">
                                                            <Clapperboard size={32} />
                                                        </div>
                                                    )}

                                                    <div className="v-gallery-card-overlay">
                                                        <span className="v-gallery-card-prompt">{vid.prompt}</span>

                                                        <div className="v-gallery-card-actions">
                                                            <button
                                                                className={`v-gallery-action-btn ${vid.is_favorite ? 'fav-active' : ''}`}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleFavorite(vid.id);
                                                                }}
                                                                aria-label="Toggle Favorite"
                                                            >
                                                                <FiHeart size={14} />
                                                            </button>

                                                            {vid.video_url && (
                                                                <button
                                                                    className="v-gallery-action-btn"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDownload(vid.video_url);
                                                                    }}
                                                                    aria-label="Download Video"
                                                                >
                                                                    <Download size={14} />
                                                                </button>
                                                            )}

                                                            {vid.video_url && (
                                                                <button
                                                                    className="v-gallery-action-btn"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEditFromCanvas(vid.video_url);
                                                                    }}
                                                                    aria-label="Edit Video"
                                                                >
                                                                    <Pencil size={14} />
                                                                </button>
                                                            )}

                                                            <button
                                                                className="v-gallery-action-btn"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteVideo(vid.id);
                                                                }}
                                                                aria-label="Delete Video"
                                                            >
                                                                <FiTrash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </LazyLoadComponent>
                                        </div>
                                    ))}
                                </Masonry>
                            </ResponsiveMasonry>
                        </div>
                    </div>
                )}


            </div>
        </div>
    );
}
