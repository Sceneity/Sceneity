import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import apiClient from '../services/apiClient';
import { audioService } from '../services/audioService';
import axios from 'axios'; // For axios.isCancel
import './ChatPage.css';
import Sidebar from '../components/Sidebar';
import SettingsPanel from './Settings';
import ProfilePanel from '../components/ProfilePanel';
import CreditsPanel from '../components/CreditsPanel';
import ThinkingIndicator from '../components/ThinkingIndicator';
import Header from '../components/Header';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github.css';
import { FiPlus, FiMenu, FiX, FiImage, FiArrowUp, FiShoppingBag, FiStar, FiCamera, FiCpu, FiZap, FiFolder, FiVideo, FiSquare, FiHelpCircle, FiCode, FiEdit2, FiCommand, FiCopy, FiCheck, FiThumbsUp, FiThumbsDown, FiActivity, FiLoader, FiAlertCircle, FiGlobe, FiPlay, FiRefreshCw, FiTarget, FiMic, FiMusic, FiPause, FiDownload, FiVolume2, FiVolumeX } from 'react-icons/fi';
import { ChevronDown } from 'lucide-react';
import authService from '../services/authService';
import { AI_MODELS_BY_TIER } from '../config/pricing';
import { useCreditsQuery, useInvalidation } from '../hooks/useQueryHooks';
import GridMoreIcon from '../assets/icons/GridMoreIcon';
import { MusicMessageCard, ImageMessageCard, VideoMessageCard } from '../components/chat';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';
const FREE_CHAT_PROVIDER = import.meta.env.VITE_DEFAULT_CHAT_PROVIDER || 'Fast';
const CHAT_IMAGE_PROVIDER = import.meta.env.VITE_CHAT_IMAGE_PROVIDER || 'flux-2-pro';

/* ── Video Quick Mode Presets ── */
const VQ_SPEED_PRESETS = [
    { id: 'minimax', label: 'Fast' },
    { id: 'wan-2.1', label: 'Standard' },
    { id: 'kling-standard', label: 'Quality' },
    { id: 'kling-standard', label: 'Kling' },
    { id: 'kling-pro', label: 'Kling Pro' },
];
const VQ_QUALITY_PRESETS = [
    { id: '480', label: '480p' },
    { id: '720', label: '720p' },
    { id: '1080', label: '1080p' },
    { id: '2k', label: '2K' },
    { id: '4k', label: '4K' },
];
const VQ_DURATION_PRESETS = [
    { id: 3, label: '3s' },
    { id: 5, label: '5s' },
    { id: 8, label: '8s' },
    { id: 10, label: '10s' },
];
const VQ_RATIO_PRESETS = [
    { id: '16:9', label: '16:9' },
    { id: '9:16', label: '9:16' },
    { id: '1:1', label: '1:1' },
    { id: '4:3', label: '4:3' },
];

/* ── Image Quick Mode Presets ── */
const IQ_QUALITY_PRESETS = [
    { id: '720p', label: '720p' },
    { id: '1080p', label: '1080p' },
    { id: '2k', label: '2K' },
    { id: '4k', label: '4K' }
];
const IQ_RATIO_PRESETS = [
    { id: '1:1', label: '1:1' },
    { id: '16:9', label: '16:9' },
    { id: '9:16', label: '9:16' },
    { id: '2:3', label: '2:3' },
    { id: '3:4', label: '3:4' },
    { id: '4:5', label: '4:5' },
    { id: '3:2', label: '3:2' },
    { id: '4:3', label: '4:3' }
];

/* -- Music Quick Mode Presets -- */
const MQ_PROVIDER_PRESETS = [
    { id: 'suno', label: 'Suno' },
    { id: 'elevenlabs', label: 'ElevenLabs' }
];
const MQ_MODEL_PRESETS = [
    { id: 'music_v1', label: 'Music v1' },
    { id: 'music_v1_expressive', label: 'Expressive' },
    { id: 'music_v1_fast', label: 'Fast draft' }
];

/* ── Compact inline dropdown pill for video quick settings ── */
const VideoQuickPill = ({ label, value, options, onChange }: { label: string; value: string | number; options: Array<{ id: string | number; label: string }>; onChange: (val: any) => void }) => {
    const [open, setOpen] = React.useState(false);
    const ref = React.useRef<HTMLDivElement>(null);
    const selected = options.find((o) => String(o.id) === String(value)) || options[0];

    React.useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    return (
        <div className="vq-pill-wrap" ref={ref}>
            <button
                type="button"
                className={`vq-pill ${open ? 'open' : ''}`}
                onClick={() => setOpen(o => !o)}
                aria-haspopup="listbox"
                aria-expanded={open}
                title={label}
            >
                <span className="vq-pill-value">{selected?.label || value}</span>
                <ChevronDown size={11} className={`vq-pill-chevron ${open ? 'open' : ''}`} />
            </button>
            {open && (
                <div className="vq-pill-dropdown" role="listbox">
                    {options.map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            role="option"
                            aria-selected={String(opt.id) === String(value)}
                            className={`vq-pill-option ${String(opt.id) === String(value) ? 'active' : ''}`}
                            onClick={() => { onChange(opt.id); setOpen(false); }}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

const CodeBlock = ({ inline, className, children, ...props }: { inline?: boolean; className?: string; children?: React.ReactNode; [key: string]: any }) => {
    const match = /language-(\w+)/.exec(className || '');
    const [isCopied, setIsCopied] = useState(false);
    const codeRef = useRef<HTMLPreElement>(null);

    const handleCopy = () => {
        if (codeRef.current) {
            navigator.clipboard.writeText(codeRef.current.innerText);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };

    if (inline) {
        return <code className={className} {...props}>{children}</code>;
    }

    return (
        <div className="code-block-container">
            <div className="code-block-header">
                <span className="code-language">{match ? match[1] : 'code'}</span>
                <button className="copy-btn" onClick={handleCopy}>
                    {isCopied ? <FiCheck size={14} /> : <FiCopy size={14} />}
                    {isCopied ? 'Copied' : 'Copy'}
                </button>
            </div>
            <div className="code-block-content">
                <pre {...props} ref={codeRef} className={className || ''}>
                    <code className={className || ''}>
                        {children}
                    </code>
                </pre>
            </div>
        </div>
    );
};

const extractTextFromNode = (node: unknown): string => {
    if (typeof node === 'string') return node;
    if (typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(extractTextFromNode).join('');
    if (node && typeof node === 'object' && 'props' in node && (node as any).props?.children) {
        return extractTextFromNode((node as any).props.children);
    }
    return '';
};

const DATA_MEDIA_MIME_TYPES = new Set([
    'image/avif',
    'image/gif',
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'audio/aac',
    'audio/flac',
    'audio/mp4',
    'audio/mpeg',
    'audio/ogg',
    'audio/wav',
    'audio/webm'
]);

const getDataMediaType = (value: unknown): string => {
    const match = /^data:([^;,]+);base64,/i.exec(String(value || ''));
    const mimeType = match?.[1]?.toLowerCase();
    return mimeType && DATA_MEDIA_MIME_TYPES.has(mimeType) ? mimeType : '';
};

// Generated media can be a base64 data URL. Keep react-markdown's safe URL
// handling for everything else, and allow only explicit non-SVG media types.
const chatUrlTransform = (value: string): string => (
    getDataMediaType(value) ? value : defaultUrlTransform(value)
);

const MARKDOWN_COMPONENTS: Record<string, any> = {
    img: (props: any) => {
        const srcStr = String(props.src || '');
        const altText = props.alt || 'AI Generated Image';
        const isVideoSrc = getDataMediaType(srcStr).startsWith('video/') ||
            srcStr.match(/\.(mp4|webm|mov|mkv)(\?.*)?$/i);
        if (isVideoSrc) {
            return (
                <VideoMessageCard
                    src={srcStr}
                    title={altText || 'AI Generated Video'}
                />
            );
        }
        return (
            <ImageMessageCard
                src={srcStr}
                alt={altText}
            />
        );
    },
    a: (props: any) => {
        const hrefStr = String(props.href || '');
        const childText = extractTextFromNode(props.children) || props.title || '';
        const isAudio = hrefStr && (
            getDataMediaType(hrefStr).startsWith('audio/') ||
            hrefStr.match(/\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i) ||
            hrefStr.includes('/audio/') ||
            hrefStr.includes('/freesound/') ||
            childText.toLowerCase().includes('audio') ||
            childText.toLowerCase().includes('voice') ||
            childText.toLowerCase().includes('music') ||
            childText.toLowerCase().includes('song')
        );
        const isVideo = hrefStr && (
            getDataMediaType(hrefStr).startsWith('video/') ||
            hrefStr.match(/\.(mp4|webm|mov|mkv)(\?.*)?$/i) ||
            hrefStr.includes('/video/') ||
            childText.toLowerCase().includes('video')
        );
        const isImageLink = hrefStr && (
            getDataMediaType(hrefStr).startsWith('image/') ||
            hrefStr.match(/\.(png|jpg|jpeg|webp|gif)(\?.*)?$/i)
        );

        if (isAudio) {
            const cleanMusicTitle = (childText && !/AI Generated (Music|Audio)/i.test(childText)) ? childText : 'Music Track';
            return (
                <MusicMessageCard
                    src={hrefStr}
                    title={cleanMusicTitle}
                />
            );
        }
        if (isVideo) {
            return (
                <VideoMessageCard
                    src={hrefStr}
                    title={childText || 'AI Generated Video'}
                />
            );
        }
        if (isImageLink) {
            return (
                <ImageMessageCard
                    src={hrefStr}
                    alt={childText || 'AI Generated Image'}
                />
            );
        }
        return <a {...props} target="_blank" rel="noopener noreferrer" />;
    },
    code: CodeBlock,
    pre: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    p: ({ children }: { children?: React.ReactNode }) => <div className="markdown-p">{children}</div>
};

function TypewriterContent({ text, onComplete, stopAnimation }: { text: string; onComplete?: () => void; stopAnimation?: boolean }) {
    const [displayedLen, setDisplayedLen] = useState(0);
    const displayText = stopAnimation ? text : text.substring(0, displayedLen);
    const isComplete = stopAnimation || displayedLen >= text.length;

    useEffect(() => {
        if (stopAnimation || displayedLen >= text.length) return;

        const step = Math.max(5, Math.ceil(text.length / 60));
        const timer = setTimeout(() => {
            setDisplayedLen((prev) => Math.min(prev + step, text.length));
        }, 35);
        return () => clearTimeout(timer);
    }, [displayedLen, text.length, stopAnimation, text]);

    useEffect(() => {
        if (isComplete && onComplete) onComplete();
    }, [isComplete, onComplete]);

    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={MARKDOWN_COMPONENTS}
            urlTransform={chatUrlTransform}
        >
            {displayText}
        </ReactMarkdown>
    );
}

const Typewriter = (props: { text: string; onComplete?: () => void; stopAnimation?: boolean }) => <TypewriterContent key={props.text} {...props} />;

const createMessageId = () => crypto.randomUUID ? crypto.randomUUID() : `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`;

const parseMessageMetadata = (metadata: unknown): Record<string, any> => {
    if (!metadata) return {};
    if (typeof metadata === 'object' && !Array.isArray(metadata)) return metadata as Record<string, any>;
    if (typeof metadata !== 'string') return {};
    try {
        const parsed = JSON.parse(metadata);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
};

const normalizeMedia = (media: any): Record<string, any> | null => {
    if (!media || typeof media !== 'object') return null;
    const type = String(media.type || media.kind || '').toLowerCase();
    if (!['image', 'video', 'audio'].includes(type)) return null;
    const url = media.url || media.image_url || media.imageUrl || media.video_url || media.videoUrl || media.audio_url || media.audioUrl || null;
    return {
        ...media,
        type,
        url,
        status: media.status || (url ? 'completed' : 'processing')
    };
};

const extractLegacyMedia = (content: unknown): Record<string, any> | null => {
    const text = String(content || '').trim();
    if (!text.endsWith(')')) return null;
    const targetStart = text.indexOf('](');
    if (targetStart < 0) return null;
    const url = text.slice(targetStart + 2, -1);
    if (!url) return null;
    if (text.startsWith('![')) return { type: 'image', url, status: 'completed' };
    if (/^\[[^\]]*(video|clip|movie)[^\]]*\]\(/i.test(text)) {
        return { type: 'video', url, status: 'completed' };
    }
    const linkLabel = /^\[([^\]]*)\]\(/.exec(text)?.[1] || '';
    if (/(audio|voice|music|song|track)/i.test(linkLabel) ||
        /\.(mp3|wav|ogg|m4a|aac|flac)(\?.*)?$/i.test(url) ||
        /\/(audio|music)\//i.test(url)) {
        return { type: 'audio', url, title: linkLabel || 'Generated Music', status: 'completed' };
    }
    return null;
};

const getMessageMedia = (message: any) => normalizeMedia(
    message?.media || parseMessageMetadata(message?.metadata).media
) || extractLegacyMedia(message?.content ?? message?.text);

const normalizeChatMessages = (messages: any[] = []): any[] => {
    const normalized = messages.map((msg: any) => {
        const metadata = parseMessageMetadata(msg.metadata);
        const normalizedMessage = {
            ...msg,
            metadata,
            id: msg.id || createMessageId(),
            from: msg.from || (msg.role === 'assistant' ? 'bot' : 'me'),
            text: msg.text !== undefined ? msg.text : (msg.content || '')
        };
        const media = getMessageMedia(normalizedMessage);
        return media ? { ...normalizedMessage, media } : normalizedMessage;
    });

    return normalized.filter((msg, index, list) => {
        const prev = list[index - 1];
        return !(prev && prev.from === msg.from && prev.text === msg.text);
    });
};

export default function ChatPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { projectName: routeProjectName, chatId, projectId, tab: routeSettingTab } = useParams();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const folderInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const moreMenuRef = useRef<HTMLDivElement>(null);
    const abortControllersRef = useRef<Set<AbortController>>(new Set());
    const pendingRequestCountRef = useRef<number>(0);
    const persistenceQueuesRef = useRef<Map<string, Promise<any>>>(new Map());

    const [token, setToken] = useState(localStorage.getItem('token') || '');
    const [user, setUser] = useState<any>(null);
    const [message, setMessage] = useState('');
    const [messages, setMessages] = useState<any[]>([]);
    const [attachments, setAttachments] = useState<any[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(localStorage.getItem('sessionId') || '');
    const [previewAttachment, setPreviewAttachment] = useState<any>(null);

    useEffect(() => {
        if (!previewAttachment) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setPreviewAttachment(null);
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [previewAttachment]);

    useEffect(() => {
        if (location.state?.initialPrompt) {
            setMessage(location.state.initialPrompt);
        } else {
            const savedPrompt = sessionStorage.getItem('pending_prompt');
            if (savedPrompt) {
                setMessage(savedPrompt);
                sessionStorage.removeItem('pending_prompt');
            }
        }

        const savedMode = sessionStorage.getItem('pending_mode');
        if (savedMode) {
            switchMode(savedMode);
            sessionStorage.removeItem('pending_mode');
        }

        if (location.state?.attachedImage) {
            setAttachments([{
                name: 'canvas-image.png',
                type: 'image/png',
                url: location.state.attachedImage,
                preview: location.state.attachedImage
            }]);
        } else {
            try {
                const savedAttachments = sessionStorage.getItem('pending_attachments');
                if (savedAttachments) {
                    setAttachments(JSON.parse(savedAttachments));
                    sessionStorage.removeItem('pending_attachments');
                }
            } catch {
                // Ignore parsing errors for attachments
            }
        }
    }, [location.state?.initialPrompt, location.state?.attachedImage]);
    const [history, setHistory] = useState(() => {
        try {
            const raw = localStorage.getItem('chat_history');
            if (raw) {
                const parsed = JSON.parse(raw);
                // Filter out empty chats with no messages
                const cleanedHistory = parsed.filter((chat: any) => chat && chat.id && chat.messages && chat.messages.length > 0);
                const normalizedHistory = cleanedHistory.map((chat: any) => ({
                    ...chat,
                    messages: normalizeChatMessages(chat.messages)
                }));
                // Update local storage with cleaned history
                const historyChanged = cleanedHistory.length !== parsed.length ||
                    normalizedHistory.some((chat: any, index: number) => chat.messages.length !== (cleanedHistory[index]?.messages || []).length);
                if (historyChanged) {
                    localStorage.setItem('chat_history', JSON.stringify(normalizedHistory));
                }
                return normalizedHistory;
            }
            return [];
        } catch { return []; }
    });
    const historyRef = useRef(history);
    const messagesRef = useRef(messages);
    const sessionIdRef = useRef(sessionId);
    const [provider, setProvider] = useState(FREE_CHAT_PROVIDER);

    const { data: creditsData } = useCreditsQuery();
    const { invalidateCredits } = useInvalidation();

    const [deepseekMode, setDeepseekMode] = useState(false);
    const [deepseekReasonerMode, setDeepseekReasonerMode] = useState(false);
    const [productAssistantMode] = useState(false);

    const [nanoBananaMode, setNanoBananaMode] = useState(false);
    const [imageEditMode, setImageEditMode] = useState(false);
    const [stabilityMode, setStabilityMode] = useState(false);
    const [createImageMode, setCreateImageMode] = useState(false);
    const [videoMode, setVideoMode] = useState(false);
    const [voiceMode, setVoiceMode] = useState(false);

    /* ── Video Quick Settings ── */
    const [vqSpeed, setVqSpeed] = useState('minimax');
    const [vqQuality, setVqQuality] = useState('720');
    const [vqDuration, setVqDuration] = useState(5);
    const [vqRatio, setVqRatio] = useState('16:9');

    /* ── Image Quick Settings ── */
    const [iqQuality, setIqQuality] = useState('720p');
    const [iqRatio, setIqRatio] = useState('1:1');

    /* -- Music Quick Settings -- */
    const [musicProvider, setMusicProvider] = useState('suno');
    const [musicModelId, setMusicModelId] = useState('music_v1');

    const [activeModeId, setActiveModeId] = useState('chat'); // 'chat', 'deepseek', 'deepseek-reasoner', 'imagen', 'build', 'shop', etc.
    const [editImageData, setEditImageData] = useState<any>(null);
    const [isThinking, setIsThinking] = useState(false);
    const [thinkingMode, setThinkingMode] = useState('chat');
    const [isAnimating, setIsAnimating] = useState(false);
    const [stopAnimationSignal, setStopAnimationSignal] = useState(false);
    const [showMoreMenu, setShowMoreMenu] = useState(false);

    const [showCreditsPanel, setShowCreditsPanel] = useState(false);
    const [showProfilePanel, setShowProfilePanel] = useState(false);
    const [activeProjectId, setActiveProjectId] = useState(projectId || null);
    const [projectDetails, setProjectDetails] = useState<any>(null);


    const creditsPanelRef = useRef<HTMLDivElement>(null);
    const profilePanelRef = useRef<HTMLDivElement>(null);





    const [showPanel, setShowPanel] = useState(false);
    const [activeTab, setActiveTab] = useState('account');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);

    useEffect(() => { historyRef.current = history; }, [history]);
    useEffect(() => { messagesRef.current = messages; }, [messages]);
    useEffect(() => { sessionIdRef.current = sessionId; }, [sessionId]);



    // Auto-collapse sidebar only in build mode if desired, but user wants project click trigger removed


    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
                setShowMoreMenu(false);
            }

            if (creditsPanelRef.current && !creditsPanelRef.current.contains(event.target as Node)) {
                setShowCreditsPanel(false);
            }
            if (profilePanelRef.current && !profilePanelRef.current.contains(event.target as Node)) {
                setShowProfilePanel(false);
            }
        };
        if (showMoreMenu || showCreditsPanel || showProfilePanel) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showMoreMenu, showCreditsPanel, showProfilePanel]);



    useEffect(() => {
        const interceptor = axios.interceptors.response.use(
            response => response,
            error => {
                if (error.response && error.response.status === 401) handleLogout();
                return Promise.reject(error);
            }
        );
        return () => axios.interceptors.response.eject(interceptor);
    }, []);

    useEffect(() => {
        if (creditsData?.success) {
            const creditUpdate = {
                credits: creditsData.totalCredits ?? creditsData.credits ?? 0,
                totalCredits: creditsData.totalCredits ?? creditsData.credits ?? 0,
                walletCredits: creditsData.walletCredits ?? creditsData.creditBalance?.walletCredits ?? creditsData.credits ?? 0,
                planCredits: creditsData.planCredits ?? creditsData.creditBalance?.planCredits ?? 0,
                subscriptionCredits: creditsData.subscriptionCredits ?? creditsData.creditBalance?.subscriptionCredits ?? creditsData.planCredits ?? 0,
                weeklyCredits: creditsData.weeklyCredits ?? creditsData.creditBalance?.weeklyCredits ?? 100,
                purchasedCredits: creditsData.purchasedCredits ?? creditsData.creditBalance?.purchasedCredits ?? 0,
                purchasedCreditsGranted: creditsData.purchasedCreditsGranted ?? creditsData.creditBalance?.purchasedCreditsGranted ?? 0,
                usedCredits: creditsData.usedCredits ?? creditsData.creditBalance?.usedCredits ?? 0,
                nextCreditReset: creditsData.nextCreditReset ?? creditsData.creditBalance?.nextCreditReset,
                creditBalance: creditsData.creditBalance,
                plan: creditsData.plan
            };

            setUser((prev: any) => prev ? { ...prev, ...creditUpdate } : prev);
            const stored = localStorage.getItem('user');
            if (stored) {
                const userData = JSON.parse(stored);
                localStorage.setItem('user', JSON.stringify({ ...userData, ...creditUpdate }));
            }
        }
    }, [creditsData]);

    useEffect(() => {
        if (token) {
            const raw = localStorage.getItem('user');
            if (raw) setUser(JSON.parse(raw));
            apiClient.get(`/chats`)
                .then(res => { 
                    if (Array.isArray(res.data)) {
                        const mappedHistory = res.data.map(chat => ({
                            ...chat,
                            messages: normalizeChatMessages(chat.messages)
                        }));
                        setHistory(mappedHistory);
                    }
                })
                .catch(err => console.error('Fetch history failed', err));
        } else {
            try {
                const raw = localStorage.getItem('chat_history');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    setHistory(parsed.map( (chat: any) => ({
                        ...chat,
                        messages: normalizeChatMessages(chat.messages)
                    })));
                }
                else setHistory([]);
            } catch { setHistory([]); }
        }
    }, [token]);

    useEffect(() => {
        if (user) {
            const plan = getUserPlan();
            const current = provider.toLowerCase();
            if (isAdmin() || plan === 'power') return; // Full access
            
            const allowedModels = (AI_MODELS_BY_TIER as Record<string, any[]>)[String(plan)] || AI_MODELS_BY_TIER.free;
            const isValid = allowedModels.some( (m: any) => {
                const name = typeof m === 'object' ? m.name?.toLowerCase() : m.toLowerCase();
                return current.includes(name) || name.includes(current);
            });
            
            if (!isValid) setProvider(getDefaultProvider());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, provider]);

    useEffect(() => {
        if (!sessionId) {
            const id = crypto.randomUUID();
            sessionIdRef.current = id;
            setSessionId(id);
            localStorage.setItem('sessionId', id);
            // Don't add to history until the first message is sent
        }
    }, [sessionId]);

    const initialLoadDone = useRef(false);
    useEffect(() => {
        if (initialLoadDone.current) return;
        if (sessionId && history.length > 0) {
            const currentSession = history.find( (h: any) => h.id === sessionId);
            if (currentSession?.messages?.length > 0) {
                const loadedMessages = normalizeChatMessages(currentSession.messages).map(msg => ({ ...msg, shouldAnimate: false }));
                messagesRef.current = loadedMessages;
                setMessages(loadedMessages);
                initialLoadDone.current = true;
            }
        }
    }, [sessionId, history]);

    useEffect(() => {
        if (!history?.length) return;
        if (history.some( (h: any) => h.id?.startsWith('s_'))) {
            const idMapping: Record<string, string> = {};
            const newHistory = history.map( (h: any) => {
                if (h.id?.startsWith('s_')) {
                    const newId = crypto.randomUUID();
                    idMapping[h.id] = newId;
                    return { ...h, id: newId };
                }
                return h;
            });
            setHistory(newHistory);
            if (!token) localStorage.setItem('chat_history', JSON.stringify(newHistory));
            if (sessionId && idMapping[sessionId]) {
                const mappedId = idMapping[sessionId];
                if (mappedId) {
                    setSessionId(mappedId);
                    localStorage.setItem('sessionId', mappedId);
                }
            }
        }
    }, [history, sessionId, token]);

    useEffect(() => {
        if (projectId) {
            abortControllersRef.current.forEach(controller => controller.abort());
            abortControllersRef.current.clear();
            pendingRequestCountRef.current = 0;
            setIsThinking(false);
            setIsAnimating(false);
            setActiveProjectId(projectId);
            sessionIdRef.current = null;
            setSessionId(null);
            messagesRef.current = [];
            setMessages([]);
            setAttachments([]);
            if (token) {
                apiClient.get(`/projects/${projectId}`)
                    .then(res => {
                        if (res.data.success) setProjectDetails(res.data.project);
                    })
                    .catch(err => console.error('Failed to fetch project', err));
            }
        }
    }, [projectId, token]);

    useEffect(() => {
        if (chatId && chatId !== 'new' && chatId !== 'create' && chatId !== 'settings' && chatId !== 'setting' && sessionId !== chatId) {
            if (history.length > 0) {
                if (history.find( (h: any) => h.id === chatId)) loadSession(chatId);
                else navigate('/', { replace: true });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chatId, history, sessionId]);

    useEffect(() => {
        if (location.pathname === '/' || location.pathname === '/new' || location.pathname === '/create') {
            if (messages.length > 0 || (sessionId && !history.find( (h: any) => h.id === sessionId))) {
                newChat();
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.pathname]);

    const scrollContainerRef = useRef<any>(null);
    const scrollToBottom = () => {
        if (scrollContainerRef.current) {
            const { scrollHeight, clientHeight } = scrollContainerRef.current;
            scrollContainerRef.current.scrollTo({
                top: scrollHeight - clientHeight,
                behavior: 'smooth'
            });
        }
    };
    useEffect(() => { scrollToBottom(); }, [messages, isUploading, attachments, isThinking, isAnimating]);

    // Clean close settings handler with return route support
    const handleCloseSettings = useCallback(() => {
        setShowPanel(false);
        const isSettingPath = location.pathname.toLowerCase().startsWith('/setting');
        if (isSettingPath) {
            if (location.state?.from && !location.state.from.toLowerCase().startsWith('/setting') && location.state.from !== location.pathname) {
                navigate(location.state.from, { replace: true });
            } else if (window.history.length > 2) {
                navigate(-1);
            } else {
                navigate('/chat', { replace: true });
            }
        } else if (
            location.hash.startsWith('#setting') || 
            location.hash.startsWith('#account') || 
            location.hash.startsWith('#profile') ||
            location.hash.startsWith('#billing') ||
            location.hash.startsWith('#usage') ||
            location.hash.startsWith('#history') ||
            location.hash.startsWith('#search')
        ) {
            navigate(`${location.pathname}${location.search}`, { replace: true });
        }
    }, [location.pathname, location.hash, location.search, location.state, navigate]);

    // Listen for setting URLs (e.g. /settings, /settings/, /setting/usage, #setting/, #setting/usage, #settings/account, #settings, #account, #billing, etc.)
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const path = location.pathname.toLowerCase().replace(/\/+$/, '');
        const isSettingPath = path === '/settings' || path === '/setting' || path.startsWith('/settings/') || path.startsWith('/setting/');
        
        const rawHash = (location.hash || '').toLowerCase();
        const cleanHash = rawHash.replace(/^#+/, '').replace(/\/+$/, '');
        const isSettingHash = cleanHash.startsWith('setting') || 
            ['account', 'profile', 'billing', 'usage', 'history', 'search', 'preferences'].includes(cleanHash) || 
            params.get('settings') === 'open' || 
            params.get('setting') === 'open';
        
        const validTabs = ['account', 'settings', 'usage', 'billing', 'history', 'search'];
        
        if (isSettingPath || isSettingHash) {
            let targetTab = user ? 'account' : 'settings';
            
            if (isSettingPath) {
                const subPath = path.replace(/^\/settings?\/?/, '').replace(/\/+$/, '');
                if (subPath && validTabs.includes(subPath)) {
                    targetTab = subPath;
                } else if (subPath === 'preferences') {
                    targetTab = 'settings';
                } else if (subPath === 'profile') {
                    targetTab = 'account';
                } else if (routeSettingTab && validTabs.includes(routeSettingTab.toLowerCase())) {
                    targetTab = routeSettingTab.toLowerCase();
                }
            } else if (isSettingHash) {
                if (cleanHash === 'account' || cleanHash === 'profile') {
                    targetTab = 'account';
                } else if (cleanHash === 'settings' || cleanHash === 'preferences' || cleanHash === 'setting') {
                    targetTab = 'settings';
                } else if (cleanHash === 'billing') {
                    targetTab = 'billing';
                } else if (cleanHash === 'usage') {
                    targetTab = 'usage';
                } else if (cleanHash === 'history') {
                    targetTab = 'history';
                } else if (cleanHash === 'search') {
                    targetTab = 'search';
                } else if (cleanHash.startsWith('setting/') || cleanHash.startsWith('settings/')) {
                    const tabPart = cleanHash.replace(/^settings?\//, '').replace(/\/+$/, '');
                    if (validTabs.includes(tabPart)) {
                        targetTab = tabPart;
                    } else if (tabPart === 'preferences') {
                        targetTab = 'settings';
                    } else if (tabPart === 'profile') {
                        targetTab = 'account';
                    }
                } else if (params.get('tab') && validTabs.includes((params.get('tab') || '').toLowerCase())) {
                    targetTab = (params.get('tab') || '').toLowerCase();
                }
            }
            
            setActiveTab(targetTab);
            setShowPanel(true);
            setShowProfilePanel(false);
            setShowCreditsPanel(false);
            setShowMoreMenu(false);
            setIsMobileMenuOpen(false);
        } else {
            setShowPanel(false);
        }
    }, [location.pathname, location.hash, location.search, routeSettingTab, user]);

    // Sync active tab to URL
    useEffect(() => {
        if (showPanel) {
            const isSettingPath = location.pathname.toLowerCase().startsWith('/setting');
            if (isSettingPath) {
                const targetPath = `/settings/${activeTab}`;
                if (location.pathname.toLowerCase() !== targetPath.toLowerCase()) {
                    navigate(targetPath, { replace: true, state: location.state });
                }
            } else {
                const targetHash = `#setting/${activeTab}`;
                if (location.hash !== targetHash) {
                    navigate(`${location.pathname}${location.search}${targetHash}`, { replace: true });
                }
            }
        }
    }, [showPanel, activeTab, location.pathname, location.search, location.hash, location.state, navigate]);

    const handleLogout = () => {
        setToken('');
        setUser(null);
        authService.logout();
    };

    const getUserPlan = () => user?.plan?.toLowerCase() || 'free';
    const getUserRole = () => user?.role || 'user';
    const isAdmin = () => getUserRole() === 'admin';
    const getDisplayCredits = () => user?.totalCredits ?? user?.creditBalance?.totalCredits ?? user?.credits ?? 0;
    const formatCredits = (value: any) => Number(value || 0).toLocaleString();
    const getPlanLabel = () => {
        if (isAdmin()) return { label: 'Admin', class: 'plan-admin', color: '#ef4444' };
        const plan = getUserPlan();
        switch (plan) {
            case 'power': return { label: 'Power', class: 'plan-power', color: '#f59e0b' };
            case 'pro': return { label: 'Pro', class: 'plan-pro', color: '#8b5cf6' };
            case 'basic': return { label: 'Basic', class: 'plan-basic', color: '#3b82f6' };
            default: return { label: 'Free', class: 'plan-free', color: '#6b7280' };
        }
    };

    const getDefaultProvider = () => {
        if (isAdmin()) return 'Professional';
        switch (getUserPlan()) {
            case 'power': return 'Professional';
            case 'pro': return 'High Quality';
            case 'basic': return 'Balanced';
            default: return FREE_CHAT_PROVIDER;
        }
    };

    const refreshCredits = async () => {
        if (!token) return;
        invalidateCredits();
    };

    const enqueueServerSessionSave = (session: any) => {
        const queues = persistenceQueuesRef.current;
        const previous = queues.get(session.id) || Promise.resolve();
        const request = previous
            .catch(() => undefined)
            .then(() => apiClient.post('/chats', session));

        queues.set(session.id, request);
        const clearQueue = () => {
            if (queues.get(session.id) === request) queues.delete(session.id);
        };
        request.then(clearQueue, (error) => {
            console.warn('Save chat note:', error?.message || error);
            clearQueue();
        });
        return request;
    };

    const saveSessionState = (msgs: any, targetSessionId = sessionId) => {
        const updatedAt = Date.now();
        const messagesForStorage = msgs.map((msg: any) => {
            const stored = { ...msg, id: msg.id || createMessageId() };
            delete stored.shouldAnimate;
            delete stored.logs;
            // Map to server format
            if (!stored.role) stored.role = stored.from === 'bot' ? 'assistant' : 'user';
            if (stored.content === undefined) stored.content = stored.text || '';
            if (!stored.created_at && stored.ts) stored.created_at = new Date(stored.ts).toISOString();
            const media = getMessageMedia(stored);
            stored.metadata = {
                ...parseMessageMetadata(stored.metadata),
                ...(media ? { media } : {})
            };
            return stored;
        });
        const firstMessageTitle = String(messagesForStorage[0]?.text || 'New chat')
            .replace(/\[File\]\s*\S+/gi, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 80) || 'New chat';
        const h = [...historyRef.current];
        const idx = h.findIndex(s => s.id === targetSessionId);
        let sessionToSave;
        if (idx === -1) {
            sessionToSave = { id: targetSessionId, title: firstMessageTitle, messages: messagesForStorage, createdAt: Date.now(), updatedAt, projectId: activeProjectId };
            h.push(sessionToSave);
        } else {
            const existing = h[idx];
            sessionToSave = {
                ...existing,
                messages: messagesForStorage,
                updatedAt,
                title: (!existing.title || existing.title === 'New chat') ? firstMessageTitle : existing.title
            };
            if (!sessionToSave.projectId && activeProjectId) sessionToSave.projectId = activeProjectId;
            h[idx] = sessionToSave;
        }
        historyRef.current = h;
        setHistory(h);

        let persistence: Promise<any> = Promise.resolve();
        if (token) persistence = enqueueServerSessionSave(sessionToSave).catch(() => undefined);
        else localStorage.setItem('chat_history', JSON.stringify(h));

        if (msgs.length > 0 && (location.pathname === '/' || location.pathname === '/new' || location.pathname === '/create' || location.pathname.startsWith('/project/'))) {
            setTimeout(() => navigate(`/${targetSessionId}`, { replace: true }), 0);
        }
        return persistence;
    };

    const appendMessage = (newMessage: any) => {
        const nextMessages = [...messagesRef.current, newMessage];
        messagesRef.current = nextMessages;
        setMessages(nextMessages);
        return nextMessages;
    };

    // Auto-detect intent from user message text
    const detectIntent = (text: any) => {
        if (!text) return null;
        const lower = text.toLowerCase().trim();

        // Image generation patterns
        const imagePatterns = [
            /\b(generate|create|make|draw|design|paint|illustrate|render)\b.*\b(image|picture|photo|illustration|art|artwork|poster|logo|icon|banner|wallpaper|thumbnail)\b/,
            /\b(image|picture|photo|illustration|art|artwork|poster|logo|icon|banner|wallpaper|thumbnail)\b.*\b(of|for|with|showing|featuring)\b/,
            /^(generate|create|make|draw|design|paint|illustrate|render)\s+(a|an|the|some|my)?\s/,
        ];

        // Video generation patterns
        const videoPatterns = [
            /\b(generate|create|make|produce|render)\b.*\b(video|animation|clip|footage|movie|reel|short)\b/,
            /\b(video|animation|clip|footage|movie|reel|short)\b.*\b(of|for|with|showing|featuring|about)\b/,
            /\b(animate|animat)\b/,
        ];

        // Image edit patterns
        const editImagePatterns = [
            /\b(edit|modify|change|alter|adjust|fix|enhance|retouch|remove|replace|add to|transform)\b.*\b(image|picture|photo|img)\b/,
            /\b(image|picture|photo|img)\b.*\b(edit|modify|change|alter|adjust|fix|enhance|retouch)\b/,
            /\b(remove background|change background|crop|resize|upscale|colorize|restore)\b/,
        ];

        // Music generation patterns
        const musicPatterns = [
            /\b(generate|create|make|compose|produce)\b.*\b(music|song|track|beat|soundtrack|melody|instrumental)\b/,
            /\b(music|song|track|beat|soundtrack|melody|instrumental)\b.*\b(for|about|with|style|genre)\b/,
            /\b(ai music|music generation|song generation|background music)\b/,
        ];

        // Voice generation patterns
        const voicePatterns = [
            /\b(generate|create|make|speak|say|read|voice|narrate|tts)\b.*\b(voice|audio|speech|voiceover|narration|sound)\b/,
            /\b(voice|audio|speech|voiceover|narration|sound)\b.*\b(of|for|with|saying|reading|speaking)\b/,
            /\b(text to speech|voice clone|voice acting)\b/,
        ];

        // Check in priority order (most specific first)
        if (editImagePatterns.some(p => p.test(lower)) && attachments.length > 0) return 'image-edit';
        if (musicPatterns.some(p => p.test(lower))) return 'music';
        if (voicePatterns.some(p => p.test(lower))) return 'music';
        if (videoPatterns.some(p => p.test(lower))) return 'video';
        if (imagePatterns.some(p => p.test(lower))) return 'imagen';
        if (videoPatterns.some(p => p.test(lower))) return 'video';

        return null; // No specific intent detected — stay in chat mode
    };

    const sendMessage = async () => {
        if (isAnimating) return;
        if (!message.trim() && attachments.length === 0) return;
        if (imageEditMode && !editImageData && attachments.length === 0) {
            alert('Please attach an image to edit first.');
            return;
        }

        // Auto-detect intent
        let detectedMode = null;
        if (activeModeId === 'chat') {
            detectedMode = detectIntent(message);
        }
        const targetMode = detectedMode || activeModeId;

        // Require authentication on sending first message / sending any prompt
        if (!token && !authService.isAuthenticated()) {
            try {
                sessionStorage.setItem('pending_prompt', message);
                if (targetMode && targetMode !== 'chat') {
                    sessionStorage.setItem('pending_mode', targetMode);
                }
                if (attachments.length > 0) {
                    sessionStorage.setItem('pending_attachments', JSON.stringify(attachments));
                }
            } catch (e) {
                console.error('Failed to cache pending prompt', e);
            }
            navigate('/auth?redirect=' + encodeURIComponent(location.pathname + (location.search || '')), {
                state: {
                    from: location,
                    initialPrompt: message,
                    message: 'Please sign in or create an account to send your message!'
                }
            });
            return;
        }

        if (detectedMode) {
            switchMode(detectedMode);
        }

        let fullMessage = message;
        if (attachments.length > 0 && !imageEditMode && !nanoBananaMode) {
            fullMessage = (fullMessage ? fullMessage + '\n' : '') + attachments.map(a => `[File] ${a.url}`).join('\n');
        }
        const requestSessionId = sessionId;
        const userMsg = { id: createMessageId(), from: 'me', role: 'user', text: fullMessage, content: fullMessage, ts: Date.now() };
        const messagesWithUser = appendMessage(userMsg);
        void saveSessionState(messagesWithUser, requestSessionId);
        setMessage('');
        if (!imageEditMode) setAttachments([]);

        // Determine the active provider based on current (or auto-detected) mode
        const effectiveMode = detectedMode || activeModeId;
        let activeProvider = provider;
        let images: any[] = [];
        const currentPlan = getUserPlan();
        const isFreeTextChat = currentPlan === 'free' && effectiveMode === 'chat';

        if (isFreeTextChat) {
            activeProvider = FREE_CHAT_PROVIDER;
        }

        // Collect all images from attachments
        attachments.forEach(a => {
            if (a.base64 && (a.mimeType || a.mimetype)?.startsWith('image/')) {
                images.push({ data: a.base64, mimeType: a.mimeType || a.mimetype });
            }
        });

        // Map mode to correct provider
        if (effectiveMode === 'imagen') {
            activeProvider = CHAT_IMAGE_PROVIDER;
        } else if (effectiveMode === 'video') {
            activeProvider = vqSpeed; // use the quick-settings speed/provider
        } else if (effectiveMode === 'music') {
            activeProvider = musicProvider;
        } else if (effectiveMode === 'image-edit') {
            activeProvider = 'gemini-3-flash-preview';
            if (editImageData) images = [editImageData];
        } else if (stabilityMode) {
            activeProvider = 'sd3.5-large-turbo';
        } else if (nanoBananaMode) {
            activeProvider = 'gemini-3-flash-preview';
        }

        // Image, video, music, and edit shortcuts are one-shot modes. Reset the
        // composer immediately so a follow-up prompt is a normal chat message.
        if (['imagen', 'video', 'music', 'image-edit', 'stability', 'nano-banana'].includes(effectiveMode)) {
            switchMode('chat');
        }

        // Add mode context prefix for server-side routing
        let modePrefix = '';
        if (effectiveMode === 'video') {
            const resMap: Record<string, number> = { '480': 480, '720': 720, '1080': 1080, '2k': 1440, '4k': 2160 };
            const targetH = resMap[vqQuality] || 720;
            let vw = 1280, vh = 720;
            if (vqRatio === '16:9') { vh = targetH; vw = Math.round((vh * 16) / 9); }
            else if (vqRatio === '9:16') { vw = targetH; vh = Math.round((vw * 16) / 9); }
            else if (vqRatio === '1:1') { vw = targetH; vh = targetH; }
            else if (vqRatio === '4:3') { vh = targetH; vw = Math.round((vh * 4) / 3); }
            vw = vw % 2 === 0 ? vw : vw + 1;
            vh = vh % 2 === 0 ? vh : vh + 1;
            modePrefix = `[VIDEO GENERATION] [duration:${vqDuration}] [quality:${vqQuality}] [ratio:${vqRatio}] [width:${vw}] [height:${vh}] `;
        }
        else if (effectiveMode === 'imagen') {
            let vw = 1024, vh = 1024;
            if (iqRatio === '16:9') { vw = 1280; vh = 720; }
            else if (iqRatio === '9:16') { vw = 720; vh = 1280; }
            else if (iqRatio === '2:3') { vw = 853; vh = 1280; }
            else if (iqRatio === '3:4') { vw = 768; vh = 1024; }
            else if (iqRatio === '4:5') { vw = 1024; vh = 1280; }
            else if (iqRatio === '3:2') { vw = 1280; vh = 853; }
            else if (iqRatio === '4:3') { vw = 1024; vh = 768; }
            modePrefix = `[IMAGE GENERATION] [quality:${iqQuality}] [ratio:${iqRatio}] [width:${vw}] [height:${vh}] `;
        }
        else if (effectiveMode === 'image-edit') modePrefix = '[IMAGE EDIT] ';

        let modeForSkeleton = 'chat';
        if (effectiveMode === 'video' || videoMode) modeForSkeleton = 'video';
        else if (effectiveMode === 'imagen' || effectiveMode === 'image-edit' || createImageMode || nanoBananaMode || stabilityMode || imageEditMode) modeForSkeleton = 'image';
        else if (effectiveMode === 'music') modeForSkeleton = 'music';
        setThinkingMode(modeForSkeleton);

        pendingRequestCountRef.current += 1;
        setIsThinking(true);
        const requestController = new AbortController();
        abortControllersRef.current.add(requestController);
        const requestedAssistantMessageId = createMessageId();
        try {
            let messageToSend = productAssistantMode ? `[PRODUCT ASSISTANT MODE] ${fullMessage}` : modePrefix + fullMessage;

            let res;
            if (effectiveMode === 'music') {
                const result = await audioService.generate({
                    mode: 'simple',
                    prompt: fullMessage,
                    songType: 'Pop song',
                    genre: 'Music',
                    mood: 'Any',
                    tempo: 'Auto',
                    language: 'Auto',
                    vocalStyle: 'Auto',
                    durationSeconds: 30,
                    forceInstrumental: false,
                    provider: musicProvider,
                    title: '',
                    style: '',
                    lyrics: '',
                    modelId: musicModelId,
                    outputFormat: 'mp3_44100_128',
                    songStructure: 'Auto',
                    styleStrength: 0.6,
                    weirdness: 0.3
                }, { signal: requestController.signal, timeout: 600000 });

                if (!result?.success || !result?.audio_url) {
                    throw new Error(result?.error || 'Music generation failed');
                }

                const title = result.title || 'Generated Music';
                const musicMedia = normalizeMedia({
                    type: 'audio',
                    generationId: result.id,
                    url: result.audio_url,
                    title,
                    coverUrl: result.cover_url || null,
                    duration: result.duration || null,
                    genre: result.genre || 'Music',
                    provider: result.provider || musicProvider,
                    audioType: result.audio_type || 'music',
                    prompt: fullMessage,
                    status: result.status || 'completed'
                });
                const reply = 'Generated music';
                if (sessionIdRef.current !== requestSessionId) return;
                const botMsg = {
                    id: requestedAssistantMessageId,
                    from: 'bot',
                    role: 'assistant',
                    text: reply,
                    content: reply,
                    metadata: { media: musicMedia },
                    media: musicMedia,
                    ts: Date.now(),
                    shouldAnimate: false
                };
                // Music is generated through the audio API rather than /chat,
                // so persist its chat message before exposing the card. This
                // removes the refresh/unload window between render and save.
                const persistedMessages = [...messagesRef.current, botMsg];
                await saveSessionState(persistedMessages, requestSessionId);
                if (sessionIdRef.current !== requestSessionId) return;
                const displayedMessages = appendMessage(botMsg);
                if (displayedMessages.length !== persistedMessages.length) {
                    void saveSessionState(displayedMessages, requestSessionId);
                }
                refreshCredits();
                return;
            }
            const requestTimeout = effectiveMode === 'video' ? 600000
                : ['imagen', 'image-edit', 'stability', 'nano-banana'].includes(effectiveMode) ? 300000
                    : 120000;
            res = await apiClient.post('/chat', {
                message: messageToSend,
                displayMessage: fullMessage,
                messageId: userMsg.id,
                assistantMessageId: requestedAssistantMessageId,
                submittedAt: new Date(userMsg.ts).toISOString(),
                provider: activeProvider,
                images,
                mode: effectiveMode,
                chatId: requestSessionId
            }, { signal: requestController.signal, timeout: requestTimeout });
            const reply = typeof res.data.reply === 'string' ? res.data.reply : '';
            const responseMedia = normalizeMedia(res.data.media);
            const hasGeneratedMedia = Boolean(responseMedia) ||
                /(?:!\[[^\]]*\]|\[[^\]]*(?:image|video|audio|voice|music|song)[^\]]*\])\((?:data:|https?:\/\/|\/)[^)]+\)/i.test(reply);
            if (sessionIdRef.current !== requestSessionId) return;
            const botMsg = {
                id: res.data.assistantMessageId || requestedAssistantMessageId,
                from: 'bot',
                role: 'assistant',
                text: reply,
                content: reply,
                metadata: responseMedia ? { media: responseMedia } : {},
                ...(responseMedia ? { media: responseMedia } : {}),
                ts: Date.now(),
                shouldAnimate: !hasGeneratedMedia
            };
            setIsAnimating(!hasGeneratedMedia);
            await saveSessionState(appendMessage(botMsg), requestSessionId);
            refreshCredits();
            if (imageEditMode || effectiveMode === 'image-edit') { setEditImageData(null); setAttachments([]); }
        } catch (err: any) {
            if (!axios.isCancel(err) && !axios.isCancel(err.originalError) && err.message !== 'canceled') {
                const errorText = `Error: ${err?.response?.data?.error || err.message}`;
                if (sessionIdRef.current === requestSessionId) {
                    const botMsg = { id: requestedAssistantMessageId, from: 'bot', role: 'assistant', text: errorText, content: errorText, ts: Date.now(), shouldAnimate: false };
                    await saveSessionState(appendMessage(botMsg), requestSessionId);
                }
            }
        } finally {
            abortControllersRef.current.delete(requestController);
            pendingRequestCountRef.current = Math.max(0, pendingRequestCountRef.current - 1);
            setIsThinking(pendingRequestCountRef.current > 0);
        }
    };

    const stopGeneration = () => {
        abortControllersRef.current.forEach(controller => controller.abort());
        abortControllersRef.current.clear();
        pendingRequestCountRef.current = 0;
        if (isAnimating) {
            setStopAnimationSignal(true);
            setTimeout(() => { setStopAnimationSignal(false); setIsAnimating(false); }, 100);
        }
        setIsThinking(false);
    };

    const handleFileUpload = async (e: any) => {
        const file = e.target.files[0];
        if (!file) return;
        setIsUploading(true);

        // Helper to get base64
        const getBase64 = (file: any) => {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => resolve(reader.result);
                reader.onerror = error => reject(error);
            });
        };

        let base64Data = null;
        if (file.type.startsWith('image/')) {
            try {
                const fullBase64 = String(await getBase64(file) || '');
                base64Data = fullBase64.split(',')[1];
                if (imageEditMode) {
                    setEditImageData({ data: base64Data, mimeType: file.type, filename: file.name });
                    setAttachments([{ filename: file.name, mimeType: file.type, base64: base64Data, url: fullBase64 }]);
                    setIsUploading(false);
                    return;
                }
            } catch (err) { console.error("Base64 conversion failed", err); }
        }

        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await apiClient.post(`/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            // Add base64 to attachment object if it's an image
            const attachment = { ...res.data };
            if (base64Data) {
                attachment.base64 = base64Data;
                attachment.mimeType = file.type;
            }
            setAttachments(prev => [...prev, attachment]);
        } catch { alert('Upload failed'); } finally { setIsUploading(false); }
    };

    const handleFolderUpload = async (e: any) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        setIsUploading(true);
        // For now, simply log or read client-side since API may not support folder upload.
        console.log("Selected folder files:", files);
        alert(`Selected directory with ${files.length} files. Implementation pending for cloud workspace.`);
        setIsUploading(false);
    };

    const newChat = (forceGlobal = false) => {
        stopGeneration();
        const id = crypto.randomUUID();
        setSessionId(id);
        localStorage.setItem('sessionId', id);
        sessionIdRef.current = id;
        messagesRef.current = [];
        setMessages([]);
        setAttachments([]);
        if (forceGlobal) {
            setActiveProjectId(null);
            setProjectDetails(null);
        }
        navigate('/chat');
    };

    const loadSession = (id: any) => {
        stopGeneration();
        const s = history.find( (h: any) => h.id === id);
        if (!s) return;
        setSessionId(s.id);
        localStorage.setItem('sessionId', s.id);
        sessionIdRef.current = s.id;
        setActiveProjectId(s.projectId || null);
        setAttachments([]);
        const loadedMessages = normalizeChatMessages(s.messages).map(msg => ({ ...msg, shouldAnimate: false }));
        messagesRef.current = loadedMessages;
        setMessages(loadedMessages);
    };

    const copyToClipboard = (text: any) => {
        navigator.clipboard.writeText(text);
    };

    const openPanel = (tab = 'account') => {
        const validTabs = ['account', 'settings', 'usage', 'billing', 'history', 'search'];
        const safeTab = validTabs.includes(tab) ? tab : (user ? 'account' : 'settings');
        setActiveTab(safeTab);
        setShowProfilePanel(false);
        setShowCreditsPanel(false);
        setShowMoreMenu(false);
        setIsMobileMenuOpen(false);
        setShowPanel(true);
    };

    const switchMode = (modeId: any) => {
        setDeepseekReasonerMode(false);
        setDeepseekMode(false);
        setNanoBananaMode(false);
        setImageEditMode(false);
        setStabilityMode(false);

        setVideoMode(false);
        setCreateImageMode(false);
        setVoiceMode(false);

        if (modeId === 'deepseek-reasoner') {
            setDeepseekReasonerMode(true);
            setProvider('deepseek-reasoner');
        } else if (modeId === 'deepseek') {
            setDeepseekMode(true);
            setProvider('deepseek-chat');
        } else if (modeId === 'imagen') {
            setCreateImageMode(true);
            setProvider(CHAT_IMAGE_PROVIDER);
        } else if (modeId === 'stability') {
            setStabilityMode(true);
        } else if (modeId === 'nano-banana') {
            setNanoBananaMode(true);
        } else if (modeId === 'image-edit') {
            setImageEditMode(true);
        } else if (modeId === 'video') {
            setVideoMode(true);
            const plan = getUserPlan();
            const videoDefault = plan === 'power' ? 'kling-pro' : plan === 'pro' ? 'kling-standard' : plan === 'basic' ? 'wan-2.1' : 'minimax';
            setProvider(videoDefault);
            setVqSpeed(videoDefault);
        } else if (modeId === 'music') {
            setVoiceMode(true);
            setProvider(musicProvider);
        } else {
            setProvider(getDefaultProvider());
        }
        setActiveModeId(modeId);
    };

    const getActiveMode = () => {
        if (deepseekReasonerMode) return { id: 'deepseek-reasoner', icon: FiCpu, label: 'DeepSeek Reasoner', color: '#6366f1' };
        if (deepseekMode) return { id: 'deepseek', icon: FiCpu, label: 'DeepSeek', color: '#8b5cf6' };
        if (stabilityMode) return { id: 'stability', icon: FiImage, label: 'Stable Diffusion', color: '#a855f7' };
        if (nanoBananaMode) return { id: 'nano-banana', icon: FiImage, label: 'Nano Banana', color: '#fbbf24' };
        if (imageEditMode) return { id: 'image-edit', icon: FiEdit2, label: 'Edit Image', color: '#ec4899' };
        if (videoMode) return { id: 'video', icon: FiVideo, label: 'Video', color: '#8b5cf6' };
        if (voiceMode) return { id: 'music', icon: FiMusic, label: 'Music', color: '#10b981' };
        if (createImageMode) return { id: 'imagen', icon: FiImage, label: 'Image', color: '#3b82f6' };
        return { id: 'chat', icon: FiZap, label: 'Chat', color: '#111827' };
    };

    const getComposerPlaceholder = () => {
        if (isUploading) return "Uploading...";
        if (videoMode) return "Describe the video you want to create…";
        if (createImageMode || nanoBananaMode || stabilityMode) return "Describe the image you want to create…";
        if (voiceMode) return "Describe the music you want to create…";
        if (imageEditMode) return "Describe how you want to edit the image…";
        return "Message Sceneity...";
    };

    const handleEditMessage = (rawText: any) => {
        if (!rawText) return;
        const fileRegex = /\[File\]\s*([^\s\n]+)/gi;
        const fileMatches = [...rawText.matchAll(fileRegex)];

        if (fileMatches.length > 0) {
            const restoredAttachments = fileMatches.map(match => {
                const url = match[1];
                const filename = url.startsWith('data:') ? 'image.png' : url.split('/').pop() || 'file';
                const isImg = url.match(/\.(jpg|jpeg|png|gif|webp|svg)(?:\?[^\s]*)?$/i) || url.startsWith('data:image/');
                const ext = filename.split('.').pop()?.toLowerCase();
                const mimeType = isImg ? (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/png') : 'application/octet-stream';
                return {
                    url,
                    filename,
                    name: filename,
                    mimeType,
                    type: mimeType
                };
            });
            setAttachments(restoredAttachments);
        }

        const cleanText = rawText.replace(fileRegex, '').trim();
        setMessage(cleanText);
    };

    const renderComposer = (isCentered: any) => (
        <div className={isCentered ? "centered-composer" : "composer-container"}>
            <div className={`composer-wrapper ${videoMode ? 'video-mode-active' : ''} ${createImageMode ? 'image-mode-active' : ''} ${voiceMode ? 'voice-mode-active' : ''}`}>
                {attachments.length > 0 && (
                    <div className="attachments-preview">
                        {attachments.map((file, i) => {
                            const isImage = file.mimeType?.startsWith('image/') ||
                                file.filename?.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
                            const imageUrl = file.url || (file.base64 ? `data:${file.mimeType};base64,${file.base64}` : null);

                            return (
                                <div
                                    key={i}
                                    className={`attachment-chip ${isImage ? 'has-image' : ''}`}
                                    onClick={isImage && imageUrl ? () => setPreviewAttachment({
                                        url: imageUrl,
                                        filename: file.filename || file.name || 'Attached image'
                                    }) : undefined}
                                    title={isImage && imageUrl ? 'Click to view full preview' : undefined}
                                >
                                    {isImage && imageUrl ? (
                                        <div className="attachment-image-wrapper">
                                            <img
                                                src={imageUrl}
                                                alt={file.filename || file.name || 'Attached image'}
                                                className="attachment-thumbnail"
                                                loading="eager"
                                                decoding="async"
                                            />
                                        </div>
                                    ) : (
                                        <div className="attachment-file-icon">
                                            <FiFolder size={14} />
                                            <span className="attachment-filename">{file.filename || file.name}</span>
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        className="attachment-remove"
                                        title="Remove attachment"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setAttachments(prev => prev.filter((_, idx) => idx !== i));
                                        }}
                                    >
                                        <FiX />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}


                <div className="composer-main">
                    <textarea
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        placeholder={getComposerPlaceholder()}
                        disabled={isAnimating || isUploading}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                    />
                    <div className="composer-actions">
                        <div className="composer-left">
                            <button className="composer-btn" onClick={() => fileInputRef.current?.click()} title="Upload"><FiPlus size={16} /></button>
                            {/* Active mode indicator */}
                            {activeModeId !== 'chat' && (
                                <button
                                    className={`composer-btn active-mode mode-${activeModeId}`}
                                    title={`Close ${getActiveMode().label}`}
                                    onClick={() => switchMode('chat')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    {React.createElement(getActiveMode().icon, { size: 16 })}
                                </button>
                            )}
                            {/* Mode menu for bottom composer - hidden in centered view to keep it clean */}
                            {!isCentered && (
                                <div className="mode-menu" ref={moreMenuRef}>
                                    <button
                                        className="composer-more-btn"
                                        onClick={() => setShowMoreMenu(!showMoreMenu)}
                                        title="More Options"
                                    >
                                        <GridMoreIcon size={16} strokeWidth={2} />
                                    </button>
                                    {showMoreMenu && (
                                        <div className="mode-dropdown">
                                            {[
                                                { id: 'imagen', label: 'Image', icon: FiImage },
                                                { id: 'video', label: 'Video', icon: FiVideo },
                                                { id: 'music', label: 'Music', icon: FiMusic },
                                            ].map(m => (
                                                <button
                                                    key={m.id}
                                                    className={`mode-item ${activeModeId === m.id ? 'selected' : ''}`}
                                                    onClick={() => { switchMode(m.id); setShowMoreMenu(false); }}
                                                >
                                                    {React.createElement(m.icon, { size: 14 })}
                                                    <span>{m.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {/* ── Video Quick Pills — inline beside active mode btn ── */}
                            {videoMode && (
                                <div className="vq-pills-container">
                                    <VideoQuickPill
                                        label="Quality"
                                        value={vqQuality}
                                        options={VQ_QUALITY_PRESETS}
                                        onChange={setVqQuality}
                                    />
                                    <VideoQuickPill
                                        label="Duration"
                                        value={vqDuration}
                                        options={VQ_DURATION_PRESETS}
                                        onChange={setVqDuration}
                                    />
                                    <VideoQuickPill
                                        label="Ratio"
                                        value={vqRatio}
                                        options={VQ_RATIO_PRESETS}
                                        onChange={setVqRatio}
                                    />
                                </div>
                            )}
                            {/* ── Image Quick Pills — inline beside active mode btn ── */}
                            {createImageMode && (
                                <div className="vq-pills-container">
                                    <VideoQuickPill
                                        label="Ratio"
                                        value={iqRatio}
                                        options={IQ_RATIO_PRESETS}
                                        onChange={setIqRatio}
                                    />
                                    <VideoQuickPill
                                        label="Quality"
                                        value={iqQuality}
                                        options={IQ_QUALITY_PRESETS}
                                        onChange={setIqQuality}
                                    />
                                </div>
                            )}
                            {/* ── Music Quick Pills — inline beside active mode btn ── */}
                            {voiceMode && (
                                <div className="vq-pills-container">
                                    <VideoQuickPill
                                        label="Provider"
                                        value={musicProvider}
                                        options={MQ_PROVIDER_PRESETS}
                                        onChange={setMusicProvider}
                                    />
                                    <VideoQuickPill
                                        label="Model"
                                        value={musicModelId}
                                        options={MQ_MODEL_PRESETS}
                                        onChange={setMusicModelId}
                                    />
                                </div>
                            )}

                        </div>
                        <input type="file" ref={fileInputRef} onChange={handleFileUpload} hidden />
                        <button
                            className={`send-btn ${(isAnimating || (isThinking && !message.trim() && !attachments.length)) ? 'stop' : ''}`}
                            onClick={(isAnimating || (isThinking && !message.trim() && !attachments.length)) ? stopGeneration : sendMessage}
                            disabled={!isThinking && !isAnimating && !message.trim() && !attachments.length}
                        >
                            {(isAnimating || (isThinking && !message.trim() && !attachments.length)) ? <FiSquare fill="currentColor" size={12} /> : <FiArrowUp size={18} />}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
    return (
        <div className="chat-page-root">
            <input type="file" ref={folderInputRef} onChange={handleFolderUpload} {...({ webkitdirectory: 'true', directory: 'true' } as any)} hidden />
            <Sidebar
                onOpenFolder={() => folderInputRef.current?.click()}
                onNewChat={newChat}
                onSnapClick={() => navigate('/snap')}
                onVideoClick={() => navigate('/video')}
                user={user}
                history={history}
                onLoadSession={loadSession}
                onProfileClick={() => openPanel(user ? 'account' : 'settings')}
                isOpen={isMobileMenuOpen}
                onClose={() => setIsMobileMenuOpen(false)}
                isDesktopOpen={isDesktopSidebarOpen}
                onToggleDesktop={() => setIsDesktopSidebarOpen(!isDesktopSidebarOpen)}
                currentSessionId={sessionId}
                onDeleteChat={async (id: any) => {
                    if (token) await apiClient.delete(`/chats/${id}`);
                    setHistory( (prev: any) => prev.filter( (c: any) => c.id !== id));
                    if (id === sessionId) newChat();
                }}
                onRenameChat={async (id: any, title: any) => {
                    if (token) await apiClient.patch(`/chats/${id}`, { title });
                    setHistory( (prev: any) => prev.map( (c: any) => c.id === id ? { ...c, title } : c));
                }}
                onMoveChat={async (id: any, targetProjectId: any) => {
                    try {
                        if (token) {
                            await apiClient.patch(`/chats/${id}`,
                                { projectId: targetProjectId }
                            );
                            setHistory( (prev: any) => prev.map( (c: any) => c.id === id ? { ...c, projectId: targetProjectId, project_id: targetProjectId } : c));
                        }
                    } catch (err) {
                        console.error('Failed to move chat:', err);
                    }
                }}
                onMoveProject={async (sourceProjectId: any, targetProjectId: any) => {
                    try {
                        if (token) {
                            // Find all chats in the source project
                            const sourceChats = history.filter( (c: any) => (c.projectId === sourceProjectId || c.project_id === sourceProjectId));

                            // Move all chats to the new project
                            await Promise.all(sourceChats.map( (chat: any) =>
                                apiClient.patch(`/chats/${chat.id}`,
                                    { projectId: targetProjectId }
                                )
                            ));

                            // Update local state
                            setHistory( (prev: any) => prev.map( (c: any) =>
                                (c.projectId === sourceProjectId || c.project_id === sourceProjectId)
                                    ? { ...c, projectId: targetProjectId, project_id: targetProjectId }
                                    : c
                            ));

                            // Optionally delete the source project if it's now empty 
                            // (User might want to rename/keep it, so we'll leave it for now)
                        }
                    } catch (err) {
                        console.error('Failed to move project chats:', err);
                    }
                }}
                onDeleteProject={(projectId: any) => {
                    // Clean up local history as server has deleted these chats
                    setHistory( (prev: any) => prev.filter( (c: any) => c.projectId !== projectId && c.project_id !== projectId));
                    // If current chat was in that project, start a new chat
                    const currentChat = history.find( (c: any) => c.id === sessionId);
                    if (currentChat && (currentChat.projectId === projectId || currentChat.project_id === projectId)) {
                        newChat(true);
                    }
                }}
            />

            <div className="chat-content">
                <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
                        <Header
                            onLogoClick={() => newChat(true)}
                            onMenuClick={() => setIsMobileMenuOpen(true)}
                            right={
                                <>
                                    {user ? (
                                        <>
                                            <div className="header-item">
                                                <button
                                                    type="button"
                                                    className="credits-btn"
                                                    onClick={() => {
                                                        setShowProfilePanel(false);
                                                        setShowCreditsPanel(prev => !prev);
                                                    }}
                                                    title="View credits & usage"
                                                >
                                                    <FiZap size={14} />
                                                    <span>{formatCredits(getDisplayCredits())}</span>
                                                </button>
                                                {showCreditsPanel && (
                                                    <div className="header-panel" ref={creditsPanelRef}>
                                                        <CreditsPanel
                                                            user={user}
                                                            planInfo={getPlanLabel()}
                                                            isAdmin={isAdmin()}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="header-item">
                                                <div
                                                    className="user-avatar"
                                                    onClick={() => {
                                                        setShowCreditsPanel(false);
                                                        setShowProfilePanel(prev => !prev);
                                                    }}
                                                    title={user.name || user.email}
                                                >
                                                    {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                                                </div>
                                                {showProfilePanel && (
                                                    <div className="header-panel" ref={profilePanelRef}>
                                                        <ProfilePanel
                                                            user={user}
                                                            onLogout={handleLogout}
                                                            planInfo={getPlanLabel()}
                                                            isAdmin={isAdmin()}
                                                            onClose={() => setShowProfilePanel(false)}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="header-item">
                                            <button type="button" className="login-btn" onClick={() => navigate('/auth')}>Login</button>
                                        </div>
                                    )}
                                </>
                            }
                        />
                        {messages.length === 0 ? (
                            <div className="welcome-screen">
                                <div className="welcome-greeting">
                                    {projectId && (projectDetails || routeProjectName) ? (
                                        <div className="project-welcome-view">
                                            <div className="project-folder-icon">
                                                <FiFolder size={32} strokeWidth={2} />
                                            </div>
                                            <h1 className="project-title">{projectDetails?.name || routeProjectName}</h1>
                                        </div>
                                    ) : (
                                        <h1>How can I help you today ?</h1>
                                    )}
                                </div>
                                <div className="welcome-bottom">
                                    {renderComposer(true)}
                                    <div className="quick-modes">
                                        {[
                                            { id: 'imagen', label: 'Image', icon: FiImage },
                                            { id: 'video', label: 'Video', icon: FiVideo },
                                            { id: 'music', label: 'Music', icon: FiMusic }
                                        ].map(action => (
                                            <button
                                                key={action.id}
                                                className={`quick-btn ${getActiveMode()?.id === action.id ? `selected mode-${action.id}` : ''}`}
                                                onClick={() => {
                                                    if (getActiveMode()?.id === action.id) {
                                                        switchMode('chat');
                                                    } else {
                                                        switchMode(action.id);
                                                    }
                                                }}
                                            >
                                                {React.createElement(action.icon, { size: 16 })}
                                                <span>{action.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="chat-messages-container" ref={scrollContainerRef}>
                                <div className="messages-list">
                                    {messages.map((m, i) => {
                                        const safeText = m.text || '';
                                        // Detect [File] patterns (handles http, https, and data: urls)
                                        const fileRegex = /\[File\]\s*([^\s\n]+)/gi;
                                        const fileMatches = [...(safeText.matchAll(fileRegex))];
                                        const attachments = fileMatches.map(match => {
                                            const url = match[1];
                                            const isImage = url.match(/\.(jpg|jpeg|png|gif|webp|svg)(?:\?[^\s]*)?$/i) || url.startsWith('data:image/');
                                            return { url, isImage };
                                        });

                                        // Get text without [File] markers for display
                                        let textContent = safeText.replace(fileRegex, '').trim();

                                        // Check if message is just a single image URL (fallback for old messages)
                                        const trimmedText = safeText.trim();
                                        const messageMedia = getMessageMedia(m);
                                        const singleDataMediaType = getDataMediaType(trimmedText);
                                        const isSingleImage = singleDataMediaType.startsWith('image/') || (
                                            trimmedText.startsWith('http') &&
                                            /\.(jpeg|jpg|gif|png|webp|svg)(\?.*)?$/i.test(trimmedText)
                                        );
                                        const isSingleVideo = singleDataMediaType.startsWith('video/') || (
                                            trimmedText.startsWith('http') &&
                                            /\.(mp4|webm|mov|mkv)(\?.*)?$/i.test(trimmedText)
                                        );

                                        // Detect if message renders an image, video, or music message card
                                        const isMediaCardMessage = Boolean(messageMedia) || isSingleImage || isSingleVideo ||
                                            /!\[.*?\]\([^\s)]+\)/i.test(safeText) ||
                                            /\[.*?\]\([^\s)]*(?:\.(mp3|wav|ogg|m4a|aac|flac|mp4|webm|mov|mkv|png|jpg|jpeg|webp|gif)|\/audio\/|\/video\/)[^\s)]*\)/i.test(safeText);

                                        return (
                                            <div key={m.id || i} className={`message-row ${m.from}`}>
                                                <div className="message-content">
                                                    {messageMedia?.type === 'image' && messageMedia.url ? (
                                                        <ImageMessageCard
                                                            src={messageMedia.url}
                                                            alt={messageMedia.prompt || messageMedia.title}
                                                            title={messageMedia.title || messageMedia.prompt}
                                                        />
                                                    ) : messageMedia?.type === 'video' ? (
                                                        <VideoMessageCard
                                                            src={messageMedia.url}
                                                            title={messageMedia.title || 'AI Generated Video'}
                                                            status={messageMedia.status}
                                                            jobId={messageMedia.jobId}
                                                            provider={messageMedia.provider}
                                                        />
                                                    ) : messageMedia?.type === 'audio' && messageMedia.url ? (
                                                        <MusicMessageCard
                                                            src={messageMedia.url}
                                                            title={messageMedia.title || 'Generated Music'}
                                                        />
                                                    ) : isSingleImage ? (
                                                        <ImageMessageCard src={trimmedText} alt="AI Generated Image" />
                                                    ) : isSingleVideo ? (
                                                        <VideoMessageCard src={trimmedText} title="AI Generated Video" />
                                                    ) : (
                                                        <>
                                                            {/* Display attachments */}
                                                            {attachments.length > 0 && (
                                                                <div className="message-attachments-container">
                                                                    {attachments.map((file, idx) => (
                                                                        <div key={idx} className={`msg-attachment-item ${file.isImage ? 'is-image' : 'is-file'}`}>
                                                                            {file.isImage ? (
                                                                                <div className="message-image-container">
                                                                                    <img src={file.url} alt={`Attachment ${idx + 1}`} className="message-image" loading="eager" decoding="async" onClick={() => window.open(file.url, '_blank')} />
                                                                                </div>
                                                                            ) : (
                                                                                <a href={file.url} target="_blank" rel="noopener noreferrer" className="file-attachment-card">
                                                                                    <div className="file-icon">
                                                                                        <FiFolder size={20} />
                                                                                    </div>
                                                                                    <div className="file-info">
                                                                                        <span className="file-name">{file.url.startsWith('data:') ? 'Attached File' : file.url.split('/').pop()}</span>
                                                                                        <span className="file-action">Click to view</span>
                                                                                    </div>
                                                                                </a>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                            {/* Display remaining text content */}
                                                            {textContent && (
                                                                <div className="markdown-body">
                                                                    {m.from === 'bot' && m.shouldAnimate && !isMediaCardMessage ? (
                                                                        <Typewriter text={textContent} stopAnimation={stopAnimationSignal} onComplete={() => setIsAnimating(false)} />
                                                                    ) : (
                                                                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={MARKDOWN_COMPONENTS} urlTransform={chatUrlTransform}>
                                                                            {textContent}
                                                                        </ReactMarkdown>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {/* Message Actions (Copy hidden for media cards, Edit for me) */}
                                                            <div className="message-actions">
                                                                {!isMediaCardMessage && (
                                                                    <button className="msg-action-btn" onClick={() => copyToClipboard(m.text)} title="Copy">
                                                                        <FiCopy size={16} />
                                                                    </button>
                                                                )}
                                                                {m.from === 'me' && (
                                                                    <button className="msg-action-btn" onClick={() => handleEditMessage(m.text)} title="Edit & Resend">
                                                                        <FiEdit2 size={16} />
                                                                    </button>
                                                                )}
                                                                {m.from === 'bot' && !m.thinking && (
                                                                    <>
                                                                        <button className="msg-action-btn" title="Good response">
                                                                            <FiThumbsUp size={16} />
                                                                        </button>
                                                                        <button className="msg-action-btn" title="Bad response">
                                                                            <FiThumbsDown size={16} />
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {isThinking && (
                                        <div className="message-row bot">
                                            <div className="message-content">
                                                <ThinkingIndicator mode={thinkingMode} />
                                            </div>
                                        </div>
                                    )}
                                    <div ref={messagesEndRef} />
                                </div>
                            </div>
                        )}

                        {messages.length > 0 && renderComposer(false)}
                    </div>

                </div>
            </div>


            <SettingsPanel
                isOpen={showPanel}
                onClose={handleCloseSettings}
                user={user}
                token={token}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                onLogout={handleLogout}
                onUpdateProfile={async (name: any) => {
                    const data = await authService.updateProfile(name);
                    setUser(data.user);
                }}
                onChangePassword={async (oldP: any, newP: any) => {
                    await (authService as any).changePassword?.(oldP, newP);
                    return true;
                }}
                history={history}
                onDeleteSingleChat={async (id: any) => {
                    if (token) await apiClient.delete(`/chats/${id}`);
                    setHistory( (prev: any) => prev.filter( (c: any) => c.id !== id));
                    if (id === sessionId) newChat();
                }}
                onClearHistory={async () => {
                    try {
                        if (token) {
                            await apiClient.delete(`/chats`);
                        }
                        localStorage.removeItem('chat_history');
                        setHistory([]);
                        newChat(true);
                        return true;
                    } catch (err) {
                        console.error('Failed to clear history', err);
                        return false;
                    }
                }}
            />

            {previewAttachment && (
                <div
                    className="attachment-overlay-backdrop"
                    onClick={() => setPreviewAttachment(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Attachment Preview"
                >
                    <div
                        className="attachment-overlay-card"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="attachment-overlay-close-btn"
                            onClick={() => setPreviewAttachment(null)}
                            title="Close (Esc)"
                            aria-label="Close preview"
                        >
                            <FiX size={18} />
                        </button>
                        <img
                            src={previewAttachment.url}
                            alt={previewAttachment.filename || 'Attached image'}
                            className="attachment-overlay-img"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
















