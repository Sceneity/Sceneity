import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { FiArrowRight, FiChevronLeft, FiChevronRight, FiDownload, FiEdit2, FiGrid, FiHeart, FiImage, FiMusic, FiVideo, FiX, FiClock, FiChevronDown, FiActivity } from 'react-icons/fi';
import { Workflow, Clapperboard } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import Header from '../../components/Header';
import { togglePageSidebar } from '../../utils/togglePageSidebar';
import apiClient from '../../services/apiClient';
import { hasAuthSession } from '../../services/authStorage';
import { API_BASE } from '../../utils/api';
import PremiumIcon from '../../assets/icons/PremiumIcon';
import { useClickOutside } from '../image/hooks/useClickOutside';
import { SIZE_PRESETS } from '../image/constants/sizes';
import { downloadImage } from '../image/utils/downloadImage';
import './CreatePage.css';

import audioBg from '../../assets/audio-bg.png';
import createImageBg from '../../assets/create-image.png';
import editImageBg from '../../assets/edit-image.png';
import editVideoBg from '../../assets/edit-video.png';
import generateVideoBg from '../../assets/generate-video.png';

interface CreateTool {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number }>;
  image: string;
  path: string;
  action: string;
}

interface RawCreatorItem {
  id?: string | number;
  type?: string;
  url?: string;
  poster_url?: string;
  posterUrl?: string;
  prompt?: string;
  provider?: string;
  status?: string;
  jobId?: string;
  created_at?: string;
  createdAt?: string;
  [key: string]: unknown;
}

interface CreatorItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  poster_url: string;
  prompt?: string;
  provider?: string;
  status?: string;
  jobId?: string;
  created_at: string;
}

interface CreateResult {
  id?: string;
  type: string;
  prompt: string;
  provider?: string;
  status: string;
  url: string;
  jobId?: string;
  created_at: string;
}

const CREATE_TOOLS: CreateTool[] = [
  {
    id: 'image',
    title: 'Create Image',
    description: 'Generate new images from a prompt.',
    icon: FiImage,
    image: createImageBg,
    path: '/image',
    action: 'Open Image Studio',
  },
  {
    id: 'video',
    title: 'Create Video',
    description: 'Turn ideas into generated clips.',
    icon: FiVideo,
    image: generateVideoBg,
    path: '/video',
    action: 'Open Video Studio',
  },
  {
    id: 'edit-image',
    title: 'Edit Image',
    description: 'Upload, retouch, and refine images.',
    icon: FiEdit2,
    image: editImageBg,
    path: '/image-editor',
    action: 'Open Image Editor',
  },
  {
    id: 'edit-video',
    title: 'Edit Video',
    description: 'Compose clips with timeline tools.',
    icon: FiGrid,
    image: editVideoBg,
    path: '/video-editor/new',
    action: 'Open Video Editor',
  },
  {
    id: 'audio',
    title: 'Create Audio',
    description: 'Generate music, songs, and sound ideas.',
    icon: FiMusic,
    image: audioBg,
    path: '/audio',
    action: 'Open Audio Studio',
  },
  {
    id: 'flow',
    title: 'AI Flow Studio',
    description: 'Design and automate node workflows on a visual DAG canvas.',
    icon: Workflow,
    image: generateVideoBg,
    path: '/flow',
    action: 'Open Flow Studio',
  },
  {
    id: 'storyboard',
    title: 'AI Storyboard Studio',
    description: 'Decompose scripts into shots with continuity auditing and timeline handoff.',
    icon: Clapperboard,
    image: editVideoBg,
    path: '/storyboard',
    action: 'Open Storyboard Studio',
  },
];
const CREATE_FEED_LIMIT = 18;
const CREATE_FEED_CACHE_KEY = 'create_feed_cache_v1';
const CREATE_FEED_FAVORITES_KEY = 'create_feed_favorites_v1';
const CREATE_FEED_CACHE_TTL_MS = 60 * 1000;

function resolveMediaUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(trimmed)) return trimmed;
  try {
    const apiOrigin = new URL(API_BASE, window.location.origin).origin;
    if (trimmed.startsWith('/')) return `${apiOrigin}${trimmed}`;
    if (trimmed.startsWith('uploads/')) return `${apiOrigin}/${trimmed}`;
  } catch {
    if (trimmed.startsWith('/')) return `http://localhost:8000${trimmed}`;
    if (trimmed.startsWith('uploads/')) return `http://localhost:8000/${trimmed}`;
  }
  return trimmed;
}

function normalizeCreatorItem(item: RawCreatorItem | null | undefined): CreatorItem | null {
  if (!item || !item.url) return null;
  const resolvedUrl = resolveMediaUrl(item.url);
  if (!resolvedUrl) return null;
  const resolvedPoster = resolveMediaUrl(item.poster_url || item.posterUrl || (item.type === 'image' ? resolvedUrl : ''));

  return {
    id: item.id ? String(item.id) : resolvedUrl,
    type: item.type === 'video' ? 'video' : 'image',
    url: resolvedUrl,
    poster_url: resolvedPoster,
    prompt: typeof item.prompt === 'string' ? item.prompt : undefined,
    provider: typeof item.provider === 'string' ? item.provider : undefined,
    status: typeof item.status === 'string' ? item.status : undefined,
    jobId: typeof item.jobId === 'string' ? item.jobId : undefined,
    created_at: item.created_at || item.createdAt || new Date().toISOString(),
  };
}

function readCachedCreatorFeed(allowStale = false): CreatorItem[] {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CREATE_FEED_CACHE_KEY) || 'null');
    if (!cached || !Array.isArray(cached.items)) return [];
    if (!allowStale && Date.now() - cached.savedAt > CREATE_FEED_CACHE_TTL_MS) return [];
    return (cached.items as RawCreatorItem[])
      .map(normalizeCreatorItem)
      .filter((item): item is CreatorItem => item !== null);
  } catch {
    return [];
  }
}

function writeCachedCreatorFeed(items: CreatorItem[]): void {
  try {
    sessionStorage.setItem(
      CREATE_FEED_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), items: items.slice(0, CREATE_FEED_LIMIT) }),
    );
  } catch {
    // Session storage can be unavailable in private or constrained browser contexts.
  }
}

function readCreatorFavorites(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(CREATE_FEED_FAVORITES_KEY) || '[]');
    return Array.isArray(stored) ? stored.map(String) : [];
  } catch {
    return [];
  }
}

function writeCreatorFavorites(ids: string[]): void {
  try {
    localStorage.setItem(CREATE_FEED_FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Local storage can be unavailable in private or constrained browser contexts.
  }
}

const IMAGE_QUALITY_PRESETS = [
  { id: '720p', label: '720p' },
  { id: '1080p', label: '1080p' },
  { id: '2k', label: '2K' },
  { id: '4k', label: '4K' },
];

const VIDEO_QUALITY_PRESETS = [
  { id: '480', label: '480p SD' },
  { id: '720', label: '720p HD' },
  { id: '1080', label: '1080p FHD' },
  { id: '4k', label: '4K Pro' },
];

const VIDEO_DURATION_PRESETS = [
  { id: 5, label: '5s' },
  { id: 10, label: '10s' },
  { id: 15, label: '15s' },
];

interface CreateAspectRatioDropdownProps {
  selectedSize: string;
  setSelectedSize: (size: string) => void;
}

const CreateAspectRatioDropdown = ({ selectedSize, setSelectedSize }: CreateAspectRatioDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useClickOutside(dropdownRef, () => setIsOpen(false));

  const selectedOption = SIZE_PRESETS.find((s) => s.id === selectedSize) ?? SIZE_PRESETS[0]!;

  return (
    <div className={`create-custom-dropdown-container ${isOpen ? 'open' : ''}`} ref={dropdownRef}>
      <button
        className={`create-custom-selector-btn ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        title="Aspect Ratio"
      >
        <div className="create-selected-info">
          <div className="create-ratio-preview-wrap">
            <div className={`ratio-box-preview ratio-${selectedOption.id.replace(':', '-')}`} />
          </div>
          <span className="create-selected-label">{selectedOption.label}</span>
        </div>
        <FiChevronDown size={14} className={`create-dropdown-arrow ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <div className="create-custom-dropdown-menu">
          {SIZE_PRESETS.map((opt) => (
            <button
              key={opt.id}
              className={`create-dropdown-option ${selectedSize === opt.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedSize(opt.id);
                setIsOpen(false);
              }}
              type="button"
            >
              <div className="create-ratio-preview-wrap">
                <div className={`ratio-box-preview ratio-${opt.id.replace(':', '-')}`} />
              </div>
              <span className="create-option-label">{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface CreateQualityDropdownProps {
  selectedQuality: string;
  setSelectedQuality: (quality: string) => void;
  isVideo?: boolean;
}

const CreateQualityDropdown = ({ selectedQuality, setSelectedQuality, isVideo = false }: CreateQualityDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useClickOutside(dropdownRef, () => setIsOpen(false));

  const presets = isVideo ? VIDEO_QUALITY_PRESETS : IMAGE_QUALITY_PRESETS;
  const selectedOption = presets.find((q) => q.id === selectedQuality) ?? presets[1] ?? presets[0]!;

  return (
    <div className={`create-custom-dropdown-container ${isOpen ? 'open' : ''}`} ref={dropdownRef}>
      <button
        className={`create-custom-selector-btn ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        title="Quality"
      >
        <div className="create-selected-info">
          <FiActivity size={14} style={{ color: '#8b5cf6', opacity: 0.9, flexShrink: 0 }} />
          <span className="create-selected-label">{selectedOption.label}</span>
        </div>
        <FiChevronDown size={14} className={`create-dropdown-arrow ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <div className="create-custom-dropdown-menu">
          {presets.map((opt) => (
            <button
              key={opt.id}
              className={`create-dropdown-option ${selectedQuality === opt.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedQuality(opt.id);
                setIsOpen(false);
              }}
              type="button"
            >
              <FiActivity size={13} style={{ color: '#8b5cf6', opacity: selectedQuality === opt.id ? 1 : 0.6, flexShrink: 0 }} />
              <span className="create-option-label" style={{ marginLeft: '2px' }}>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface CreateDurationDropdownProps {
  selectedDuration: number;
  setSelectedDuration: (duration: number) => void;
}

const CreateDurationDropdown = ({ selectedDuration, setSelectedDuration }: CreateDurationDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  useClickOutside(dropdownRef, () => setIsOpen(false));

  const selectedOption = VIDEO_DURATION_PRESETS.find((d) => d.id === selectedDuration) ?? VIDEO_DURATION_PRESETS[0]!;

  return (
    <div className={`create-custom-dropdown-container ${isOpen ? 'open' : ''}`} ref={dropdownRef}>
      <button
        className={`create-custom-selector-btn ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
        title="Duration"
      >
        <div className="create-selected-info">
          <FiClock size={14} style={{ color: '#3b82f6', opacity: 0.9, flexShrink: 0 }} />
          <span className="create-selected-label">{selectedOption.label}</span>
        </div>
        <FiChevronDown size={14} className={`create-dropdown-arrow ${isOpen ? 'open' : ''}`} />
      </button>

      {isOpen && (
        <div className="create-custom-dropdown-menu">
          {VIDEO_DURATION_PRESETS.map((opt) => (
            <button
              key={opt.id}
              className={`create-dropdown-option ${selectedDuration === opt.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedDuration(opt.id);
                setIsOpen(false);
              }}
              type="button"
            >
              <FiClock size={13} style={{ color: '#3b82f6', opacity: selectedDuration === opt.id ? 1 : 0.6, flexShrink: 0 }} />
              <span className="create-option-label" style={{ marginLeft: '2px' }}>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default function CreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('chat_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [prompt, setPrompt] = useState('');
  const [selectedMode, setSelectedMode] = useState('image');
  const [imageAspectRatio, setImageAspectRatio] = useState('1:1');
  const [imageQuality, setImageQuality] = useState('720p');
  const [videoQuality, setVideoQuality] = useState('720');
  const [videoDuration, setVideoDuration] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [createResult, setCreateResult] = useState<CreateResult | null>(null);
  const [createError, setCreateError] = useState('');
  const [creatorItems, setCreatorItems] = useState<CreatorItem[]>(() => readCachedCreatorFeed(true));
  const [creatorLoading, setCreatorLoading] = useState(() => readCachedCreatorFeed(true).length === 0);
  const [selectedCreatorImage, setSelectedCreatorImage] = useState<CreatorItem | null>(null);
  const [favoriteCreatorIds, setFavoriteCreatorIds] = useState<string[]>(readCreatorFavorites);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);

  useEffect(() => {
    if (!hasAuthSession()) return;

    apiClient
      .get(`/chats`)
      .then((res) => {
        if (Array.isArray(res.data)) setChatHistory(res.data);
      })
      .catch(() => setChatHistory([]));
  }, []);

  const selectedTool = useMemo(
    () => CREATE_TOOLS.find((tool) => tool.id === selectedMode) ?? CREATE_TOOLS[0]!,
    [selectedMode],
  );
  const resultTool = useMemo(
    () => CREATE_TOOLS.find((tool) => tool.id === createResult?.type) ?? selectedTool,
    [createResult?.type, selectedTool],
  );
  const creatorImageItems = useMemo(
    () => creatorItems.filter((item) => item.type === 'image'),
    [creatorItems],
  );
  const selectedCreatorImageIndex = useMemo(() => {
    if (!selectedCreatorImage) return -1;
    return creatorImageItems.findIndex((item) => String(item.id || item.url) === String(selectedCreatorImage.id || selectedCreatorImage.url));
  }, [creatorImageItems, selectedCreatorImage]);

  useEffect(() => {
    const controller = new AbortController();
    const cachedItems = readCachedCreatorFeed(true);

    apiClient
      .get('/create/feed', {
        params: { limit: CREATE_FEED_LIMIT },
        signal: controller.signal,
      })
      .then((res) => {
        const nextItems = Array.isArray(res.data?.items)
          ? (res.data.items as RawCreatorItem[])
              .map(normalizeCreatorItem)
              .filter((item): item is CreatorItem => item !== null)
          : [];
        if (nextItems.length > 0 || cachedItems.length === 0) {
          setCreatorItems(nextItems);
          writeCachedCreatorFeed(nextItems);
        }
      })
      .catch((err) => {
        if (axios.isCancel(err) || err.code === 'ERR_CANCELED' || err.name === 'CanceledError' || controller.signal.aborted) {
          return;
        }
        console.warn('[CreatePage] Feed fetch error:', err.message);
        if (cachedItems.length === 0) {
          setCreatorItems([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCreatorLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const openTool = useCallback(
    (tool: CreateTool, promptOverride = '') => {
      const trimmedPrompt = promptOverride.trim();
      if (trimmedPrompt) sessionStorage.setItem('pending_prompt', trimmedPrompt);
      navigate(tool.path, trimmedPrompt ? { state: { initialPrompt: trimmedPrompt } } : undefined);
    },
    [navigate],
  );

  const getCreatorProjectId = useCallback((item: CreatorItem | null | undefined): string => {
    const source = String(item?.id || item?.url || Date.now());
    let hash = 0;
    for (let index = 0; index < source.length; index += 1) {
      hash = ((hash << 5) - hash + source.charCodeAt(index)) | 0;
    }
    return `creator-${Math.abs(hash)}`;
  }, []);

  const toggleCreatorFavorite = useCallback((item: CreatorItem | null | undefined) => {
    const favoriteId = String(item?.id || item?.url || '');
    if (!favoriteId) return;

    setFavoriteCreatorIds((prev) => {
      const next = prev.includes(favoriteId)
        ? prev.filter((id) => id !== favoriteId)
        : [...prev, favoriteId];
      writeCreatorFavorites(next);
      return next;
    });
  }, []);

  const editCreatorImage = useCallback((item: CreatorItem | null | undefined) => {
    if (!item?.url) return;
    const projectId = getCreatorProjectId(item);
    setSelectedCreatorImage(null);
    navigate(`/image-editor/${encodeURIComponent(projectId)}`, {
      state: {
        importedImage: item.url,
        importedMeta: {
          id: projectId,
          prompt: item.prompt || 'Creator image',
          provider: item.provider,
          source: 'creator',
        },
      },
    });
  }, [getCreatorProjectId, navigate]);


  const selectCreatorImageAt = useCallback((index: number) => {
    if (creatorImageItems.length === 0) return;
    const nextIndex = (index + creatorImageItems.length) % creatorImageItems.length;
    setSelectedCreatorImage(creatorImageItems[nextIndex] ?? null);
  }, [creatorImageItems]);

  useEffect(() => {
    if (!selectedCreatorImage) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedCreatorImage(null);
      if (event.key === 'ArrowLeft' && creatorImageItems.length > 1) selectCreatorImageAt(selectedCreatorImageIndex - 1);
      if (event.key === 'ArrowRight' && creatorImageItems.length > 1) selectCreatorImageAt(selectedCreatorImageIndex + 1);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [creatorImageItems.length, selectCreatorImageAt, selectedCreatorImage, selectedCreatorImageIndex]);

  const handlePromptSubmit = useCallback(() => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating) return;

    setIsGenerating(true);
    setCreateError('');
    setCreateResult(null);
    sessionStorage.setItem('pending_prompt', trimmedPrompt);

    const selectedSizePreset = SIZE_PRESETS.find((s) => s.id === imageAspectRatio) ?? SIZE_PRESETS[0]!;

    apiClient
      .post(
        `/create/generate`,
        {
          mode: selectedMode,
          prompt: trimmedPrompt,
          options:
            selectedMode === 'video'
              ? { duration: videoDuration, quality: videoQuality, aspectRatio: '16:9' }
              : {
                  quality: imageQuality,
                  aspectRatio: imageAspectRatio,
                  width: selectedSizePreset.w,
                  height: selectedSizePreset.h,
                },
        },
      )
      .then((res) => {
        const data = res.data || {};
        const rawUrl = selectedMode === 'video' ? data.video : data.image;
        const resolvedUrl = resolveMediaUrl(rawUrl || '');
        const nextResult = {
          id: data.id,
          type: selectedMode,
          prompt: data.prompt || trimmedPrompt,
          provider: data.provider,
          status: data.status || 'completed',
          url: resolvedUrl,
          jobId: data.jobId,
          created_at: new Date().toISOString(),
        };

        setCreateResult(nextResult);
        if (nextResult.url) {
          const normalizedResult = normalizeCreatorItem(nextResult);
          if (normalizedResult) {
            setCreatorItems((prev) => {
              const nextItems = [
                normalizedResult,
                ...prev.filter((item) => !(item.id && normalizedResult.id && String(item.id) === String(normalizedResult.id))),
              ].slice(0, CREATE_FEED_LIMIT);
              writeCachedCreatorFeed(nextItems);
              return nextItems;
            });
          }
        }
      })
      .catch((err) => {
        setCreateError(err.response?.data?.error || 'Generation failed. Please try again.');
      })
      .finally(() => {
        setIsGenerating(false);
      });
  }, [isGenerating, prompt, selectedMode, videoDuration, videoQuality, imageQuality, imageAspectRatio]);

  return (
    <div className="create-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={() => navigate('/')}
        onLoadSession={() => {}}
        onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
        isDesktopOpen={isDesktopSidebarOpen}
        history={chatHistory}
        onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
        currentSessionId={null}
        onDeleteChat={() => {}}
        onRenameChat={() => {}}
      />

      <div className="create-page">
        <Header
          title="Create Studio"
          logoTo="/create"
          onLogoClick={undefined}
          onMenuClick={() => togglePageSidebar(setSidebarOpen, setIsDesktopSidebarOpen)}
          left={undefined}
          center={undefined}
          right={undefined}
        />

        <main className="create-main">
          <section className="create-hero">
            <div>
              <p className="create-kicker">Start here</p>
              <h1>What do you want to create?</h1>
              <p>
                Choose a studio or start with a prompt. The prompt opens in the selected tool.
              </p>
            </div>
          </section>

          <section className="create-prompt-panel" aria-label="Create from prompt">
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  handlePromptSubmit();
                }
              }}
              placeholder="Describe an image, video, edit, or audio idea..."
              rows={3}
            />

            <div className="create-prompt-footer">
              <div className="create-footer-left">
                <div className="create-mode-picker" aria-label="Prompt destination">
                  {CREATE_TOOLS.slice(0, 2).map((tool) => {
                    const Icon = tool.icon;
                    const isActive = selectedMode === tool.id;
                    const modeName = tool.title.replace('Create ', '');
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        className={isActive ? 'active' : ''}
                        onClick={() => setSelectedMode(tool.id)}
                        title={tool.title}
                        aria-label={tool.title}
                      >
                        <Icon size={15} />
                        {isActive && (
                          <span className="create-mode-label">{modeName}</span>
                        )}
                        {tool.id === 'video' && (
                          <span className="create-mode-premium-badge" title="Premium Feature">
                            <PremiumIcon size={14} color="#f59e0b" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="create-generator-options" aria-label="Generator dynamic options">
                  {selectedMode === 'image' && (
                    <>
                      <CreateAspectRatioDropdown
                        selectedSize={imageAspectRatio}
                        setSelectedSize={setImageAspectRatio}
                      />
                      <CreateQualityDropdown
                        selectedQuality={imageQuality}
                        setSelectedQuality={setImageQuality}
                      />
                    </>
                  )}

                  {selectedMode === 'video' && (
                    <>
                      <CreateQualityDropdown
                        selectedQuality={videoQuality}
                        setSelectedQuality={setVideoQuality}
                        isVideo={true}
                      />
                      <CreateDurationDropdown
                        selectedDuration={videoDuration}
                        setSelectedDuration={setVideoDuration}
                      />
                    </>
                  )}
                </div>
              </div>

              <button
                className="create-submit-btn"
                type="button"
                onClick={handlePromptSubmit}
                disabled={!prompt.trim() || isGenerating}
              >
                <span>{isGenerating ? 'Creating' : 'Create'}</span>
                <FiArrowRight size={16} />
              </button>
            </div>
          </section>

          <section className="create-tools-section" aria-label="Studio tools">
            <div className="create-section-heading">
              <h2>Studio Tools</h2>
            </div>

            <div className="create-tool-grid">
              {CREATE_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    className="create-tool-card"
                    type="button"
                    onClick={() => openTool(tool)}
                  >
                    <img src={tool.image} alt={`${tool.title} studio tool interface preview`} loading="lazy" />
                    <span className="create-tool-overlay" />
                    <span className="create-tool-content">
                      <span className="create-tool-icon">
                        <Icon size={18} />
                      </span>
                      <span>
                        <strong>{tool.title}</strong>
                        <small>{tool.description}</small>
                      </span>
                      <span className="create-tool-action">
                        {tool.action}
                        <FiArrowRight size={14} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="create-output-section" aria-label="Creator feed">
            <div className="create-section-heading">
              <h2>Creator</h2>
            </div>

            <div className="create-output-panel">
              {isGenerating && (
                <div className="create-output-state">
                  <span className="create-spinner" />
                  <strong>Creating {selectedMode}</strong>
                  <small>{prompt}</small>
                </div>
              )}

              {!isGenerating && createError && (
                <div className="create-output-state error">
                  <strong>{createError}</strong>
                  <button type="button" onClick={handlePromptSubmit}>
                    Retry
                  </button>
                </div>
              )}

              {!isGenerating && creatorLoading && (
                <div className="create-output-state">
                  <span className="create-spinner" />
                  <strong>Loading creator feed</strong>
                </div>
              )}

              {!isGenerating && !creatorLoading && creatorItems.length === 0 && (
                <div className="create-output-state">
                  <strong>No creator generations yet</strong>
                  <small>Generate an image or video from the prompt above to add the first item.</small>
                </div>
              )}

              {!isGenerating && createResult && !createResult.url && (
                <div className="create-output-state">
                  <strong>{createResult.type === 'video' ? 'Video is processing' : 'Generation started'}</strong>
                  <small>{createResult.jobId ? `Job ${createResult.jobId}` : createResult.prompt}</small>
                </div>
              )}

              {!creatorLoading && creatorItems.length > 0 && (
                <div className="create-feed-grid">
                  {creatorItems.map((item, index) => (
                    <article key={`${item.type}-${item.id || item.url}`} className="create-feed-card">
                      {item.type === 'image' ? (
                        <button
                          type="button"
                          className="create-feed-media"
                          onClick={() => setSelectedCreatorImage(item)}
                          aria-label="Open image preview"
                        >
                          <img
                            src={item.poster_url || item.url}
                            alt={item.prompt || 'Generated creation'}
                            loading={index < 6 ? 'eager' : 'lazy'}
                            decoding="async"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        </button>
                      ) : (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="create-feed-media"
                        >
                          <video
                            src={item.url}
                            poster={item.poster_url || undefined}
                            muted
                            loop
                            playsInline
                            preload={index < 6 ? 'metadata' : 'none'}
                            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                            onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                          />
                        </a>
                      )}
                      <div className="create-feed-body">
                        <p>{item.prompt || 'Untitled prompt'}</p>
                        {createResult?.url === item.url && (
                          <button type="button" onClick={() => openTool(resultTool, item.prompt || '')}>
                            Open in Studio
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        {selectedCreatorImage && (
          <div
            className="create-preview-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Creator image preview"
            onClick={() => setSelectedCreatorImage(null)}
          >
            <div className="create-preview-dialog" onClick={(event) => event.stopPropagation()}>
              <button
                type="button"
                className="create-preview-close"
                onClick={() => setSelectedCreatorImage(null)}
                aria-label="Close preview"
              >
                <FiX size={20} />
              </button>

              {creatorImageItems.length > 1 && (
                <button
                  type="button"
                  className="create-preview-nav prev"
                  onClick={() => selectCreatorImageAt(selectedCreatorImageIndex - 1)}
                  aria-label="Previous image"
                >
                  <FiChevronLeft size={24} />
                </button>
              )}

              <img
                className="create-preview-image"
                src={selectedCreatorImage.url}
                alt={selectedCreatorImage.prompt || 'Creator image preview'}
              />

              {creatorImageItems.length > 1 && (
                <button
                  type="button"
                  className="create-preview-nav next"
                  onClick={() => selectCreatorImageAt(selectedCreatorImageIndex + 1)}
                  aria-label="Next image"
                >
                  <FiChevronRight size={24} />
                </button>
              )}

              <div className="create-preview-bar">
                <button
                  type="button"
                  className={`create-preview-action ${favoriteCreatorIds.includes(String(selectedCreatorImage.id || selectedCreatorImage.url)) ? 'active' : ''}`}
                  onClick={() => toggleCreatorFavorite(selectedCreatorImage)}
                  title={favoriteCreatorIds.includes(String(selectedCreatorImage.id || selectedCreatorImage.url)) ? 'Remove favorite' : 'Favorite'}
                  aria-label={favoriteCreatorIds.includes(String(selectedCreatorImage.id || selectedCreatorImage.url)) ? 'Remove favorite' : 'Favorite'}
                >
                  <FiHeart
                    size={17}
                    fill={favoriteCreatorIds.includes(String(selectedCreatorImage.id || selectedCreatorImage.url)) ? 'currentColor' : 'none'}
                  />
                  <span>Heart</span>
                </button>
                <button
                  type="button"
                  className="create-preview-action"
                  onClick={() => downloadImage(selectedCreatorImage.url)}
                >
                  <FiDownload size={17} />
                  <span>Download</span>
                </button>

                <button
                  type="button"
                  className="create-preview-action primary"
                  onClick={() => editCreatorImage(selectedCreatorImage)}
                >
                  <FiEdit2 size={17} />
                  <span>Edit</span>
                </button>
              </div>

              {selectedCreatorImage.prompt && (
                <p className="create-preview-prompt">{selectedCreatorImage.prompt}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}















