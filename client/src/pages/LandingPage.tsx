import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { preloadRoute } from '../utils/routePreloader';

import { 
    FiImage, FiVideo, FiZap, FiDollarSign, FiCheckCircle, FiChevronDown, 
    FiChevronUp, FiArrowRight, FiArrowUpRight, FiSliders, FiMaximize2, 
    FiCopy, FiCheck, FiDownload, FiPlay, FiSearch,
    FiMessageCircle, FiMic, FiVolume2, FiEdit3, FiGlobe,
    FiCpu, FiStar, FiGrid, FiRefreshCw, FiLayers, FiX
} from 'react-icons/fi';
import { WandSparkles, Film, Sparkles, Layers as LayersIcon, SlidersHorizontal, Split, Flame } from 'lucide-react';

import createImageImg from '../assets/create-image.png';
import editImageImg from '../assets/edit-image.png';
import generateVideoImg from '../assets/generate-video.png';
import editVideoImg from '../assets/edit-video.png';
import audioBgImg from '../assets/audio-bg.png';
import heroBgSplashImg from '../assets/hero-bg-splash.jpg';

import authService from '../services/authService';
import Logo from '../components/common/Logo';
import Menu from '../assets/icons/Menu';
import './LandingPage.css';

// Featured AI Showcase Prompts for Hero Explorer
const HERO_ROLLING_FEATURES = [
    { icon: <FiImage size={15} />, title: 'Prompt-Based AI Image Creation', tag: 'IMAGE GENERATOR' },
    { icon: <FiVideo size={15} />, title: 'AI Video Creation from Prompts', tag: 'VIDEO CREATOR' },
    { icon: <FiMaximize2 size={15} />, title: 'Image Editing and Enhancement Tools', tag: 'IMAGE EDITING' },
    { icon: <Film size={15} />, title: 'Multi-Track Browser Video Timeline', tag: 'VIDEO EDITOR' },
    { icon: <FiMic size={15} />, title: 'Spatial Voiceover & Soundtrack Synthesizer', tag: 'AUDIO SCORE' },
    { icon: <FiCpu size={15} />, title: 'Creative AI Tools in One Workspace', tag: 'AI TOOLS' }
];

const HERO_VERTICAL_ROLL_ITEMS = [
    { icon: <FiImage size={14} />, title: 'Create images from prompts', path: '/image' },
    { icon: <FiMaximize2 size={14} />, title: 'Edit and refine images', path: '/image-editor' },
    { icon: <FiImage size={14} />, title: 'Draft storyboards & renders', path: '/image' },
    { icon: <FiVideo size={14} />, title: 'Create videos from prompts', path: '/video' },
    { icon: <FiImage size={14} />, title: 'Generate photorealistic images', path: '/image' },
    { icon: <FiVideo size={14} />, title: 'Explore AI video tools', path: '/video' },
    { icon: <FiMic size={14} />, title: 'Synthesize spatial voices & audio', path: '/audio' }
];

const HERO_CREATOR_PROMPTS = [
    {
        id: 'splash',
        title: 'Artistic Paint Splash Lightbulb',
        badge: 'AI Image Creation',
        prompt: 'A glass lightbulb surrounded by fluid colorful paint splashes in cyan, magenta, orange, and purple',
        image: heroBgSplashImg,
        tags: ['Creative Art', 'Color', 'Digital Illustration'],
        author: '@elena_design',
        path: '/image'
    },
    {
        id: 'samurai',
        title: 'Cyberpunk Samurai in Rain',
        badge: 'AI Image Example',
        prompt: 'Futuristic cyberpunk samurai warrior standing under neon rain, reflection on wet asphalt, 85mm lens, cinematic 8k lighting',
        image: createImageImg,
        tags: ['Photorealism', 'Cinematic', 'Digital Art'],
        author: '@marcus_vfx',
        path: '/image'
    },
    {
        id: 'drone',
        title: 'Cinematic FPV Drone Motion',
        badge: 'AI Video Example',
        prompt: 'High speed FPV drone camera sweeping over neon lit sci-fi metropolis, motion blur, 60fps cinematic frame',
        image: generateVideoImg,
        tags: ['Video', 'Camera Motion', 'Creative Prompt'],
        author: '@studio_lumi',
        path: '/video'
    },
    {
        id: 'upscale',
        title: 'Image Detail Enhancement',
        badge: 'Image Editing Example',
        prompt: 'Fantasy castle suspended above floating islands, intricate gothic architecture, volumetric golden hour clouds, extreme micro-detail enhancement',
        image: editImageImg,
        tags: ['Image Editing', 'Detail', 'Lighting'],
        author: '@alex_artist',
        path: '/image-editor'
    }
];

// High-Resolution Upscaler & Image Enhancement Showcase Samples
const UPSCALE_SAMPLES = [
    {
        id: 'castle',
        label: 'Fantasy Architecture',
        image: editImageImg,
        badge: 'Gothic Micro-Detail',
        scale: '4x Ultra HD (4096 × 4096)',
        detail: '+98% Micro-Texture & Edges',
        hdr: 'Dynamic Range 10-Bit'
    },
    {
        id: 'samurai',
        label: 'Cyberpunk Portrait',
        image: createImageImg,
        badge: 'Cinematic Lighting',
        scale: '4x Ultra HD (3840 × 2160)',
        detail: '+95% Surface Clarity',
        hdr: 'Vivid Neon HDR'
    },
    {
        id: 'splash',
        label: 'Fluid Art Splash',
        image: heroBgSplashImg,
        badge: 'Fluid Macro Particles',
        scale: '4x Ultra HD (4096 × 4096)',
        detail: '+99% Edge Sharpness',
        hdr: 'Ultra-Wide Gamut HDR'
    }
];

// Clean FAQ Component
const FAQItem = ({ question, answer }: any) => {
    const [isOpen, setIsOpen] = useState(false);
    
    return (
        <div className={`lp-clean-faq-item ${isOpen ? 'open' : ''}`}>
            <button className="lp-clean-faq-question" onClick={() => setIsOpen(!isOpen)}>
                <span>{question}</span>
                <div className="lp-faq-icon-box">
                    {isOpen ? <FiChevronUp size={18} /> : <FiChevronDown size={18} />}
                </div>
            </button>
            {isOpen && (
                <div className="lp-clean-faq-answer">
                    <p>{answer}</p>
                </div>
            )}
        </div>
    );
};

export default function LandingPage() {
    const navigate = useNavigate();
    const isAuthenticated = authService.isAuthenticated();

    useEffect(() => {
        if (isAuthenticated) {
            navigate('/chat', { replace: true });
        }
    }, [isAuthenticated, navigate]);

    const [activePromptIndex, setActivePromptIndex] = useState(0);
    const [activeStudioTab, setActiveStudioTab] = useState('image');
    const [copiedPrompt, setCopiedPrompt] = useState(false);
    const [upscaleView, setUpscaleView] = useState('split'); // 'before' | 'after' | 'split'
    const [upscaleSliderPos, setUpscaleSliderPos] = useState(50);
    const [isDraggingSlider, setIsDraggingSlider] = useState(false);
    const [activeUpscaleSample, setActiveUpscaleSample] = useState(0);
    const upscaleMediaRef = useRef<any>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isStudioDropdownOpen, setIsStudioDropdownOpen] = useState(false);

    const currentPrompt = HERO_CREATOR_PROMPTS[activePromptIndex] ?? HERO_CREATOR_PROMPTS[0]!;
    const currentUpscaleSample = UPSCALE_SAMPLES[activeUpscaleSample] || UPSCALE_SAMPLES[0]!;

    const updateSliderPosition = (clientX: any) => {
        if (!upscaleMediaRef.current) return;
        const rect = upscaleMediaRef.current.getBoundingClientRect();
        const offsetX = Math.max(0, Math.min(clientX - rect.left, rect.width));
        const percentage = Math.round((offsetX / rect.width) * 100);
        setUpscaleSliderPos(percentage);
        setUpscaleView('split');
    };

    const handlePointerDown = (e: any) => {
        setIsDraggingSlider(true);
        updateSliderPosition(e.clientX);
    };

    const handlePointerMove = (e: any) => {
        if (!isDraggingSlider && e.buttons !== 1) return;
        updateSliderPosition(e.clientX);
    };

    const handlePointerUp = () => {
        setIsDraggingSlider(false);
    };

    const handleFeatureClick = (path: any) => {
        if (isAuthenticated) {
            navigate(path);
        } else {
            navigate('/auth', { state: { redirect: path } });
        }
    };

    const handleCopyPrompt = () => {
        navigator.clipboard.writeText(currentPrompt.prompt);
        setCopiedPrompt(true);
        setTimeout(() => setCopiedPrompt(false), 2000);
    };

    return (
        <div className="lp-clean-container">
            {/* Background Image Mesh Overlay */}
            <div className="lp-bg-image-overlay"></div>
            <div className="lp-ambient-orbs">
                <div className="lp-orb lp-orb-1"></div>
                <div className="lp-orb lp-orb-2"></div>
            </div>

            {/* Header Navigation - Overlaid Transparently on Hero */}
                <nav className="lp-clean-nav" aria-label="Main navigation">
                <Logo 
                    size="nav" 
                    className="lp-clean-logo" 
                    onClick={() => navigate('/')} 
                />
                
                <div className="lp-clean-nav-links">
                    {/* AI Studio Dropdown Nav Option */}
                    <div 
                        className="lp-nav-dropdown-wrapper"
                        onMouseEnter={() => setIsStudioDropdownOpen(true)}
                        onMouseLeave={() => setIsStudioDropdownOpen(false)}
                    >
                        <button 
                            type="button"
                            className={`lp-clean-link lp-nav-dropdown-trigger ${isStudioDropdownOpen ? 'active' : ''}`}
                            onClick={() => handleFeatureClick('/chat')}
                        >
                            <span>AI Studio</span>
                            <FiChevronDown size={14} className={`lp-dropdown-chevron ${isStudioDropdownOpen ? 'open' : ''}`} />
                        </button>

                        {isStudioDropdownOpen && (
                            <div className="lp-nav-dropdown-menu">
                                <a href="/chat" className="lp-dropdown-item" onClick={(e) => { e.preventDefault(); setIsStudioDropdownOpen(false); handleFeatureClick('/chat'); }}>
                                    <div className="lp-dropdown-icon-box"><FiMessageCircle size={16} /></div>
                                    <div className="lp-dropdown-item-info">
                                        <span className="lp-dropdown-item-title">AI Chat & Assist</span>
                                        <span className="lp-dropdown-item-desc">Multi-modal AI assistant & code studio</span>
                                    </div>
                                </a>
                                <a href="/image" className="lp-dropdown-item" onClick={(e) => { e.preventDefault(); setIsStudioDropdownOpen(false); handleFeatureClick('/image'); }}>
                                    <div className="lp-dropdown-icon-box"><FiImage size={16} /></div>
                                    <div className="lp-dropdown-item-info">
                                        <span className="lp-dropdown-item-title">AI Image Studio</span>
                                        <span className="lp-dropdown-item-desc">Create images from text prompts</span>
                                    </div>
                                </a>
                                <a href="/video" className="lp-dropdown-item" onClick={(e) => { e.preventDefault(); setIsStudioDropdownOpen(false); handleFeatureClick('/video'); }}>
                                    <div className="lp-dropdown-icon-box"><FiVideo size={16} /></div>
                                    <div className="lp-dropdown-item-info">
                                        <span className="lp-dropdown-item-title">AI Video Generator</span>
                                        <span className="lp-dropdown-item-desc">Create video from prompts and images</span>
                                    </div>
                                </a>
                                <a href="/audio" className="lp-dropdown-item" onClick={(e) => { e.preventDefault(); setIsStudioDropdownOpen(false); handleFeatureClick('/audio'); }}>
                                    <div className="lp-dropdown-icon-box"><FiMic size={16} /></div>
                                    <div className="lp-dropdown-item-info">
                                        <span className="lp-dropdown-item-title">Voice & Audio Studio</span>
                                        <span className="lp-dropdown-item-desc">Spatial voiceover & background soundtrack</span>
                                    </div>
                                </a>
                                <a href="/image-editor" className="lp-dropdown-item" onClick={(e) => { e.preventDefault(); setIsStudioDropdownOpen(false); handleFeatureClick('/image-editor'); }}>
                                    <div className="lp-dropdown-icon-box"><FiMaximize2 size={16} /></div>
                                    <div className="lp-dropdown-item-info">
                                        <span className="lp-dropdown-item-title">Image Editor</span>
                                        <span className="lp-dropdown-item-desc">Sub-pixel enhancement & studio relighting</span>
                                    </div>
                                </a>
                            </div>
                        )}
                    </div>

                    <a href="#pricing" className="lp-clean-link" onClick={(e) => { e.preventDefault(); navigate('/pricing'); }}>Pricing</a>
                </div>

                <div className="lp-clean-nav-actions">
                    {isAuthenticated ? (
                        <a href="/chat" className="lp-clean-btn lp-clean-btn-primary" onClick={(e) => { e.preventDefault(); navigate('/chat'); }}>
                            Open Studio <FiArrowRight size={14} style={{ marginLeft: 6 }} />
                        </a>
                    ) : (
                        <a href="/auth" className="lp-clean-btn lp-clean-btn-primary" onClick={(e) => { e.preventDefault(); navigate('/auth'); }}>
                            Sign In
                        </a>
                    )}

                    {/* Hamburger Button for Mobile */}
                    <button 
                        type="button" 
                        className="lp-mobile-hamburger-btn"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        aria-label="Toggle Menu"
                    >
                        {isMobileMenuOpen ? <FiX size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </nav>

            {/* Mobile Sidebar Navigation Drawer Overlay */}
            {isMobileMenuOpen && (
                <div className="lp-mobile-drawer-overlay" onClick={() => setIsMobileMenuOpen(false)}>
                    <div className="lp-mobile-drawer" onClick={(e) => e.stopPropagation()}>
                        <div className="lp-mobile-drawer-header">
                            <Logo size="nav" onClick={() => { setIsMobileMenuOpen(false); navigate('/'); }} />
                            <button className="lp-mobile-drawer-close" onClick={() => setIsMobileMenuOpen(false)}>
                                <FiX size={18} />
                            </button>
                        </div>

                        <div className="lp-mobile-drawer-links">
                            <div className="lp-mobile-drawer-group-title">AI Studios</div>

                            <a href="/chat" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                handleFeatureClick('/chat');
                            }}>
                                <FiMessageCircle size={16} /> AI Chat & Assist
                            </a>

                            <a href="/image" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                handleFeatureClick('/image');
                            }}>
                                <FiImage size={16} /> AI Image Studio
                            </a>

                            <a href="/video" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                handleFeatureClick('/video');
                            }}>
                                <FiVideo size={16} /> AI Video Generator
                            </a>

                            <a href="/audio" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                handleFeatureClick('/audio');
                            }}>
                                <FiMic size={16} /> Voice & Audio
                            </a>

                            <a href="/image-editor" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                handleFeatureClick('/image-editor');
                            }}>
                                <FiMaximize2 size={16} /> Image Editor
                            </a>

                            <div className="lp-mobile-drawer-divider"></div>

                            <a href="#pricing" className="lp-mobile-drawer-link" onClick={(e) => {
                                e.preventDefault();
                                setIsMobileMenuOpen(false);
                                navigate('/pricing');
                            }}>
                                <FiDollarSign size={16} /> Pricing
                            </a>
                        </div>

                        <div className="lp-mobile-drawer-footer">
                            {isAuthenticated ? (
                                <button className="lp-clean-btn lp-clean-btn-primary" style={{ width: '100%' }} onClick={() => { setIsMobileMenuOpen(false); navigate('/chat'); }}>
                                    Open Studio <FiArrowRight size={14} style={{ marginLeft: 6 }} />
                                </button>
                            ) : (
                                <div className="lp-mobile-drawer-auth-btns">
                                    <button className="lp-clean-btn lp-clean-btn-primary" style={{ width: '100%' }} onClick={() => { setIsMobileMenuOpen(false); navigate('/auth'); }}>
                                        Sign In
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <main>
                {/* Full Viewport Height Hero Section */}
                <section className="lp-clean-hero">
                    <div className="lp-hero-split-container">
                        {/* Left Column: Main Title, Subtitle & Action CTAs */}
                        <div className="lp-hero-content-left">
                            
                            <h1 className="lp-clean-hero-title">
                                Create with an <span className="lp-clean-text-highlight">AI Image, Video &amp; Audio Studio</span>
                            </h1>
                            
                            <p className="lp-clean-hero-subtitle">
                                Explore Sceneity AI, a creative workspace for generating images, videos, music, and audio with a range of AI tools in one place.
                            </p>
                            
                            <div className="lp-clean-hero-actions">
                                <button className="lp-clean-btn lp-clean-btn-primary lp-clean-btn-lg" onClick={() => handleFeatureClick('/image')}>
                                    Launch AI Studio <FiArrowRight size={18} style={{ marginLeft: 8 }} />
                                </button>
                            </div>
                        </div>

                        {/* Right Column: Vertical Rolling Feature Showcase */}
                        <div className="lp-hero-content-right">
                            <div className="lp-hero-vertical-roller" title="Sceneity Multi-Modal Creation Suite">
                                <div className="lp-roller-viewport">
                                    <div className="lp-roller-track">
                                        {HERO_VERTICAL_ROLL_ITEMS.concat(HERO_VERTICAL_ROLL_ITEMS).concat(HERO_VERTICAL_ROLL_ITEMS).map((item, idx) => (
                                            <div 
                                                key={idx} 
                                                className="lp-roller-line"
                                            >
                                                <span className="lp-roller-circle-badge">
                                                    {item.icon}
                                                </span>
                                                <span className="lp-roller-text">{item.title}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Interactive Hero Prompt Explorer */}
                    <div className="lp-hero-prompt-bar">
                        <div className="lp-prompt-bar-heading">
                            <div className="lp-prompt-heading-copy">
                                <span className="lp-prompt-label">Prompt ideas</span>
                                <h2>Start with a prompt</h2>
                            </div>
                            <div className="lp-prompt-chips" role="tablist" aria-label="Creator Prompts">
                                {HERO_CREATOR_PROMPTS.map((item, idx) => (
                                    <button
                                        key={item.id}
                                        role="tab"
                                        aria-selected={activePromptIndex === idx}
                                        className={`lp-prompt-chip ${activePromptIndex === idx ? 'active' : ''}`}
                                        onClick={() => setActivePromptIndex(idx)}
                                    >
                                        <span>{item.title}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="lp-prompt-console">
                            <div className="lp-prompt-console-input">
                                <div className="lp-console-text">
                                    <span className="lp-console-tag">PROMPT</span>
                                    <p className="lp-prompt-desc">{currentPrompt.prompt}</p>
                                </div>
                            </div>
                            <div className="lp-prompt-console-actions">
                                <button className="lp-copy-btn" onClick={handleCopyPrompt} title="Copy prompt to clipboard">
                                    {copiedPrompt ? <><FiCheck size={14} color="#10b981" /> <span>Copied</span></> : <><FiCopy size={14} /> <span>Copy</span></>}
                                </button>
                                <button className="lp-prompt-cta-btn" onClick={() => handleFeatureClick(currentPrompt.path || '/image')}>
                                    <span>Create with this prompt</span> <FiArrowRight size={14} />
                                </button>
                            </div>
                        </div>

                        <div className="lp-hero-prompt-card">
                            <div className="lp-prompt-card-media">
                                <img src={currentPrompt.image} alt={currentPrompt.title} fetchPriority="high" decoding="async" />
                                <div className="lp-media-badge"><Sparkles size={12} /> {currentPrompt.badge}</div>
                            </div>
                            <div className="lp-prompt-card-body">
                                <div className="lp-prompt-body-meta">
                                    <span className="lp-prompt-meta-badge">Example result</span>
                                </div>
                                <h4 className="lp-prompt-card-title">{currentPrompt.title}</h4>
                                <div className="lp-prompt-tags">
                                    {currentPrompt.tags.map(t => (
                                        <span key={t} className="lp-prompt-tag"><FiCheckCircle size={11} /> {t}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* AI STUDIOS INTERACTIVE SHOWCASE TABS */}
                <section id="studios" className="lp-studios-section">
                    <div className="lp-clean-section-header">
                        <span className="lp-clean-tagline">INTERACTIVE SHOWCASE</span>
                        <h2>Engineered for Next-Gen Content Creators</h2>
                        <p>Explore image generation, video creation, image editing, timeline editing, and audio tools from one browser workspace.</p>
                    </div>

                    {/* Studio Tabs */}
                    <div className="lp-studio-tabs">
                        <button className={`lp-studio-tab ${activeStudioTab === 'image' ? 'active' : ''}`} onClick={() => setActiveStudioTab('image')}>
                            <FiImage size={16} /> AI Image Studio
                        </button>
                        <button className={`lp-studio-tab ${activeStudioTab === 'video' ? 'active' : ''}`} onClick={() => setActiveStudioTab('video')}>
                            <FiVideo size={16} /> AI Video Generator
                        </button>
                        <button className={`lp-studio-tab ${activeStudioTab === 'upscale' ? 'active' : ''}`} onClick={() => setActiveStudioTab('upscale')}>
                            <FiMaximize2 size={16} /> Image Upscaler
                        </button>
                        <button className={`lp-studio-tab ${activeStudioTab === 'editor' ? 'active' : ''}`} onClick={() => setActiveStudioTab('editor')}>
                            <Film size={16} /> Timeline Video Editor
                        </button>
                        <button className={`lp-studio-tab ${activeStudioTab === 'audio' ? 'active' : ''}`} onClick={() => setActiveStudioTab('audio')}>
                            <FiMic size={16} /> Voice & Audio Score
                        </button>
                    </div>

                    {/* Active Studio Card Preview */}
                    <div className="lp-studio-display-card">
                        {activeStudioTab === 'image' && (
                            <div className="lp-studio-grid">
                                <div className="lp-studio-info">
                                    <span className="lp-studio-badge"><FiImage size={13} /> AI Image Generation</span>
                                    <h3>Create Images from Text Prompts</h3>
                                    <p>Describe a scene or idea and explore generated image options for concepts, illustrations, and creative projects.</p>
                                    <ul className="lp-studio-checklist">
                                        <li><FiCheckCircle size={15} /> Prompt-based image creation</li>
                                        <li><FiCheckCircle size={15} /> Creative styles and composition options</li>
                                        <li><FiCheckCircle size={15} /> Image editing tools in the workspace</li>
                                    </ul>
                                    <button className="lp-clean-btn lp-clean-btn-primary" onClick={() => handleFeatureClick('/image')}>
                                        Open Image Generator <FiArrowRight size={15} style={{ marginLeft: 6 }} />
                                    </button>
                                </div>
                                <div className="lp-studio-media">
                                    <img src={createImageImg} alt="AI Image Generator Studio" />
                                    <div className="lp-studio-media-tag"><Sparkles size={13} /> AI Image Tools</div>
                                </div>
                            </div>
                        )}

                        {activeStudioTab === 'video' && (
                            <div className="lp-studio-grid">
                                <div className="lp-studio-info">
                                    <span className="lp-studio-badge"><FiVideo size={13} /> AI Video Creation</span>
                                    <h3>Explore AI Video Generation</h3>
                                    <p>Turn a text description or image into a generated video and explore creative motion workflows.</p>
                                    <ul className="lp-studio-checklist">
                                        <li><FiCheckCircle size={15} /> Start with a prompt or an image</li>
                                        <li><FiCheckCircle size={15} /> Choose from available generation options</li>
                                        <li><FiCheckCircle size={15} /> Continue editing in the video workspace</li>
                                    </ul>
                                    <button className="lp-clean-btn lp-clean-btn-primary" onClick={() => handleFeatureClick('/video')}>
                                        Try Video Generator <FiArrowRight size={15} style={{ marginLeft: 6 }} />
                                    </button>
                                </div>
                                <div className="lp-studio-media">
                                    <img src={generateVideoImg} alt="AI Video Generator Studio" />
                                    <div className="lp-studio-media-tag"><FiPlay size={13} /> AI Video Tools</div>
                                </div>
                            </div>
                        )}

                        {activeStudioTab === 'upscale' && (
                            <div className="lp-studio-grid">
                                <div className="lp-studio-info">
                                    <span className="lp-studio-badge"><FiMaximize2 size={13} /> Image Editing</span>
                                    <h3>Refine and Upscale Images</h3>
                                    <p>Continue working with generated or uploaded images using editing and enhancement tools in the Sceneity workspace.</p>
                                    <ul className="lp-studio-checklist">
                                        <li><FiCheckCircle size={15} /> Image enhancement options</li>
                                        <li><FiCheckCircle size={15} /> Tools for refining visual details</li>
                                        <li><FiCheckCircle size={15} /> Editing tools for image projects</li>
                                    </ul>
                                    <button className="lp-clean-btn lp-clean-btn-primary" onClick={() => handleFeatureClick('/image-editor')}>
                                        Open Image Editor <FiArrowRight size={15} style={{ marginLeft: 6 }} />
                                    </button>
                                </div>
                                <div className="lp-studio-media">
                                    <img src={editImageImg} alt="AI image editing preview" />
                                    <div className="lp-studio-media-tag"><FiMaximize2 size={13} /> Image Editing Tools</div>
                                </div>
                            </div>
                        )}

                        {activeStudioTab === 'editor' && (
                            <div className="lp-studio-grid">
                                <div className="lp-studio-info">
                                    <span className="lp-studio-badge"><Film size={13} /> Multi-Track Timeline</span>
                                    <h3>Full Browser Video Timeline Editor</h3>
                                    <p>Stitch AI video clips, align multi-channel audio tracks, apply color grading overlays, trim segments, and burn animated captions in one space.</p>
                                    <ul className="lp-studio-checklist">
                                        <li><FiCheckCircle size={15} /> Multi-layer video timeline with drag-and-drop</li>
                                        <li><FiCheckCircle size={15} /> Audio waveform sync and voiceover alignment</li>
                                        <li><FiCheckCircle size={15} /> Export ready for YouTube, Shorts & TikTok</li>
                                    </ul>
                                    <button className="lp-clean-btn lp-clean-btn-primary" onClick={() => handleFeatureClick('/video-editor')}>
                                        Launch Video Editor <FiArrowRight size={15} style={{ marginLeft: 6 }} />
                                    </button>
                                </div>
                                <div className="lp-studio-media">
                                    <img src={editVideoImg} alt="AI Multi-Track Video Timeline Editor" />
                                    <div className="lp-studio-media-tag"><Film size={13} /> Timeline Compositor</div>
                                </div>
                            </div>
                        )}

                        {activeStudioTab === 'audio' && (
                            <div className="lp-studio-grid">
                                <div className="lp-studio-info">
                                    <span className="lp-studio-badge"><FiMic size={13} /> Audio & Music Studio</span>
                                    <h3>AI Soundtrack & Spatial Voice Generator</h3>
                                    <p>Produce royalty-free cinematic music scores, realistic multi-speaker podcast voiceovers, and custom sound effects tuned for your visual projects.</p>
                                    <ul className="lp-studio-checklist">
                                        <li><FiCheckCircle size={15} /> Genre-based background soundtrack generation</li>
                                        <li><FiCheckCircle size={15} /> Natural emotional voice cloning & dialogue studio</li>
                                        <li><FiCheckCircle size={15} /> Instant sound design and ambient audio FX</li>
                                    </ul>
                                    <button className="lp-clean-btn lp-clean-btn-primary" onClick={() => handleFeatureClick('/audio')}>
                                        Generate Audio & Voice <FiArrowRight size={15} style={{ marginLeft: 6 }} />
                                    </button>
                                </div>
                                <div className="lp-studio-media">
                                    <img src={audioBgImg} alt="AI Audio & Music Studio" />
                                    <div className="lp-studio-media-tag"><FiZap size={13} /> Spatial Sound FX</div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {/* MAGNIFIC-STYLE DETAIL ENHANCER DEMO SECTION */}
                <section id="upscaler" className="lp-upscale-demo-section">
                    <div className="lp-clean-section-header">
                        <span className="lp-clean-tagline">ULTRA-HIGH RESOLUTION</span>
                        <h2>Image Enhancement Preview</h2>
                        <p>Explore image editing and enhancement workflows in the Sceneity creative workspace.</p>
                    </div>

                    <div className="lp-upscale-demo-card">
                        <div className="lp-upscale-toggles">
                            <button 
                                className={`lp-upscale-toggle-btn ${upscaleView === 'before' ? 'active' : ''}`}
                                onClick={() => {
                                    setUpscaleView('before');
                                    setUpscaleSliderPos(100);
                                }}
                            >
                                Before editing
                            </button>
                            <button 
                                className={`lp-upscale-toggle-btn ${upscaleView === 'after' ? 'active' : ''}`}
                                onClick={() => {
                                    setUpscaleView('after');
                                    setUpscaleSliderPos(0);
                                }}
                            >
                                ✨ Enhanced image preview
                            </button>
                            <button 
                                className={`lp-upscale-toggle-btn ${upscaleView === 'split' ? 'active' : ''}`}
                                onClick={() => {
                                    setUpscaleView('split');
                                    setUpscaleSliderPos(50);
                                }}
                            >
                                <Split size={14} style={{ marginRight: 6 }} /> Interactive Split Slider
                            </button>
                        </div>

                        <div 
                            className={`lp-upscale-media-box ${isDraggingSlider ? 'is-dragging' : ''}`}
                            ref={upscaleMediaRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerLeave={handlePointerUp}
                        >
                            {/* Base Layer: Enhanced 4K Preview Image */}
                            <img 
                                src={currentUpscaleSample.image} 
                                alt="AI image enhancement preview" 
                                className="lp-upscale-preview-img is-enhanced"
                                draggable={false}
                            />

                            {/* Draft Layer: Clipped dynamically by slider */}
                            <div 
                                className="lp-upscale-draft-layer"
                                style={{
                                    clipPath: upscaleView === 'after' 
                                        ? 'polygon(0 0, 0 0, 0 100%, 0 100%)' 
                                        : upscaleView === 'before' 
                                        ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' 
                                        : `polygon(0 0, ${upscaleSliderPos}% 0, ${upscaleSliderPos}% 100%, 0 100%)`
                                }}
                            >
                                <img 
                                    src={currentUpscaleSample.image} 
                                    alt="Before editing draft image preview" 
                                    className="lp-upscale-preview-img is-draft"
                                    draggable={false}
                                />
                            </div>

                            {/* Draggable Divider Line & Handle */}
                            {upscaleView === 'split' && (
                                <div 
                                    className="lp-upscale-divider"
                                    style={{ left: `${upscaleSliderPos}%` }}
                                >
                                    <div className="lp-upscale-handle" title="Drag to compare before & after">
                                        <Split size={14} />
                                    </div>
                                </div>
                            )}

                            {/* Floating Corner Badges */}
                            <div className="lp-upscale-floating-badge lp-upscale-badge-left">
                                <span className="lp-badge-dot before"></span>
                                Before: Raw Draft
                            </div>
                            <div className="lp-upscale-floating-badge lp-upscale-badge-right">
                                <Sparkles size={12} className="lp-badge-icon" />
                                After: 4K Neural Enhanced
                            </div>

                            {/* Dynamic Technical Overlay Stats */}
                            <div className="lp-upscale-overlay-stats">
                                <div>
                                    <span>Scale:</span>{' '}
                                    {upscaleView === 'before' 
                                        ? '1x (1024 × 1024)' 
                                        : upscaleView === 'after' 
                                        ? currentUpscaleSample.scale 
                                        : `1x ↔ ${currentUpscaleSample.scale}`}
                                </div>
                                <div>
                                    <span>Detail:</span>{' '}
                                    {upscaleView === 'before' 
                                        ? 'Original Raw Draft' 
                                        : upscaleView === 'after' 
                                        ? currentUpscaleSample.detail 
                                        : `Draft ↔ ${currentUpscaleSample.detail}`}
                                </div>
                                <div>
                                    <span>HDR:</span>{' '}
                                    {upscaleView === 'before' 
                                        ? 'Standard Dynamic Range' 
                                        : upscaleView === 'after' 
                                        ? currentUpscaleSample.hdr 
                                        : `SDR ↔ ${currentUpscaleSample.hdr}`}
                                </div>
                            </div>
                        </div>

                        {/* Presets & Sample Selector */}
                        <div className="lp-upscale-sample-selector">
                            <span className="lp-upscale-sample-label">Preview Samples:</span>
                            {UPSCALE_SAMPLES.map((sample, idx) => (
                                <button
                                    key={sample.id}
                                    type="button"
                                    className={`lp-upscale-sample-btn ${activeUpscaleSample === idx ? 'active' : ''}`}
                                    onClick={() => setActiveUpscaleSample(idx)}
                                >
                                    {sample.label}
                                </button>
                            ))}
                        </div>

                        <button className="lp-clean-btn lp-clean-btn-primary lp-clean-btn-lg" onClick={() => handleFeatureClick('/image-editor')}>
                            Explore Image Editing <FiArrowRight size={18} style={{ marginLeft: 8 }} />
                        </button>
                    </div>
                </section>

                {/* CREATIVE AI TOOLS */}
                <section id="models" className="lp-models-section">
                    <div className="lp-clean-section-header">
                        <span className="lp-clean-tagline">FOUNDATION MODELS</span>
                        <h2>Creative Tools in One Workspace</h2>
                        <p>Explore image, video, audio, and editing tools together in Sceneity.</p>
                    </div>

                    <div className="lp-models-grid">
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiImage size={22} /></div>
                            <h3>AI Image Generation</h3>
                            <p>Explore text-to-image creation for concepts, illustrations, and visual ideas.</p>
                            <span className="lp-model-tag">Image Art</span>
                        </div>
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiMaximize2 size={22} /></div>
                            <h3>Image Editing</h3>
                            <p>Refine images with editing and enhancement tools in the creative workspace.</p>
                            <span className="lp-model-tag">Image Tools</span>
                        </div>
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiVideo size={22} /></div>
                            <h3>AI Video Generation</h3>
                            <p>Explore prompt-based video creation and image animation workflows.</p>
                            <span className="lp-model-tag">Video Tools</span>
                        </div>
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiMessageCircle size={22} /></div>
                            <h3>AI Chat</h3>
                            <p>Work with AI chat tools for questions, writing, and creative exploration.</p>
                            <span className="lp-model-tag">Reasoning LLM</span>
                        </div>
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiMic size={22} /></div>
                            <h3>AI Music & Audio</h3>
                            <p>Explore music and audio generation for creative projects.</p>
                            <span className="lp-model-tag">Audio Score</span>
                        </div>
                        <div className="lp-model-card">
                            <div className="lp-model-icon"><FiVolume2 size={22} /></div>
                            <h3>AI Voice & Speech</h3>
                            <p>Generate realistic voiceovers, character voices, and multilingual speech.</p>
                            <span className="lp-model-tag">Voice Studio</span>
                        </div>
                    </div>
                </section>

                {/* 3-STEP CREATOR PIPELINE */}
                <section className="lp-pipeline-section">
                    <div className="lp-clean-section-header">
                        <span className="lp-clean-tagline">CREATOR WORKFLOW</span>
                        <h2>From Idea to Final Asset in 3 Steps</h2>
                        <p>Move from an initial idea to generated and edited creative assets in one workspace.</p>
                    </div>

                    <div className="lp-pipeline-grid">
                        <div className="lp-pipeline-card">
                            <div className="lp-pipeline-step-no">01</div>
                            <h3>Prompt & Synthesize</h3>
                            <p>Describe your concept in natural language or upload reference images.</p>
                        </div>
                        <div className="lp-pipeline-card">
                            <div className="lp-pipeline-step-no">02</div>
                            <h3>Enhance & Canvas Edit</h3>
                            <p>Refine images, work with video, and use available editing tools.</p>
                        </div>
                        <div className="lp-pipeline-card">
                            <div className="lp-pipeline-step-no">03</div>
                            <h3>Export Commercial Assets</h3>
                            <p>Export creative assets for your projects and publishing workflows.</p>
                        </div>
                    </div>
                </section>

                {/* FAQ SECTION */}
                <section className="lp-clean-faq-section">
                    <div className="lp-clean-section-header">
                        <h2>Frequently Asked Questions</h2>
                        <p>Everything you need to know about Sceneity AI tools and subscriptions.</p>
                    </div>

                    <div className="lp-clean-faq-container">
                        <FAQItem 
                            question="What is Sceneity?"
                            answer="Sceneity is an online creative workspace with AI-assisted image, video, music, audio, and editing tools."
                        />
                        <FAQItem 
                            question="What can I create with Sceneity?"
                            answer="You can explore AI-assisted image, video, music, and audio creation, then continue working with available editing tools."
                        />
                        <FAQItem 
                            question="Can I edit my AI videos directly on Sceneity?"
                            answer="Sceneity includes video editing tools. Available features and export options are shown in the video workspace."
                        />
                        <FAQItem 
                            question="Can I try Sceneity?"
                            answer="See the current plans and any available introductory credits on the pricing page."
                        />
                    </div>
                </section>

                {/* CTA BANNER */}
                <section className="lp-clean-cta-section">
                    <div className="lp-clean-cta-box">
                        <h2>Start Creating Art with AI Today</h2>
                        <p>Explore AI tools for images, videos, music, and audio in one creative workspace.</p>
                        <a href="/auth" className="lp-clean-btn lp-clean-btn-primary lp-clean-btn-lg" onClick={(e) => { e.preventDefault(); navigate('/auth'); }}>
                            Sign In <FiArrowRight size={18} style={{ marginLeft: 8 }} />
                        </a>
                        <span className="lp-clean-cta-note"><FiCheckCircle size={13} color="#10b981" /> Free registration • No credit card required</span>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="lp-clean-footer">
                <div className="lp-clean-footer-inner">
                    <div className="lp-clean-footer-brand">
                        <Logo size="lg" className="lp-footer-logo" onClick={() => navigate('/')} aria-label="Sceneity home" />
                        <p>One creative workspace for ideas that move across images, video, and sound.</p>
                        <a href="/auth" className="lp-footer-start-link" onClick={(e) => { e.preventDefault(); navigate('/auth'); }}>Start creating <FiArrowUpRight size={16} /></a>
                    </div>

                    <div className="lp-clean-footer-links">
                        <div className="lp-clean-link-col">
                            <h4>Tools</h4>
                            <a href="/image" onClick={(e) => { e.preventDefault(); navigate('/image'); }}>Image Generator</a>
                            <a href="/image-editor" onClick={(e) => { e.preventDefault(); navigate('/image-editor'); }}>Image Editor</a>
                            <a href="/video" onClick={(e) => { e.preventDefault(); navigate('/video'); }}>Video Generator</a>
                            <a href="/audio" onClick={(e) => { e.preventDefault(); navigate('/audio'); }}>Audio Studio</a>
                        </div>

                        <div className="lp-clean-link-col">
                            <h4>Company</h4>
                            <a href="/pricing" onClick={(e) => { e.preventDefault(); navigate('/pricing'); }}>Pricing</a>
                            <a href="/credits" onClick={(e) => { e.preventDefault(); navigate('/credits'); }}>Credits</a>
                            <a href="/contact" onClick={(e) => { e.preventDefault(); navigate('/contact'); }}>Contact</a>
                        </div>

                        <div className="lp-clean-link-col">
                            <h4>Legal</h4>
                            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>Privacy Policy</a>
                            <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }}>Terms of Service</a>
                            <a href="/refund-policy" onClick={(e) => { e.preventDefault(); navigate('/refund-policy'); }}>Refund Policy</a>
                        </div>
                    </div>
                </div>

                <div className="lp-clean-footer-bottom">
                    <span>&copy; {new Date().getFullYear()} Sceneity AI</span>
                    <span className="lp-footer-bottom-note">Made for the curious and creative.</span>
                    <a href="/terms" onClick={(e) => { e.preventDefault(); navigate('/terms'); }}>Terms &amp; Privacy</a>
                </div>
            </footer>
        </div>
    );
}

