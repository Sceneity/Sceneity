export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';
export const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const toApiAssetUrl = (url = '') => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('blob:') || url.startsWith('data:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? url : `/${url}`}`;
};

export const ACCEPTED_MEDIA_TYPES = [
  'video/mp4',
  'image/png',
  'image/jpeg',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
];

export const TRACKS = [
  { id: 'video', label: 'Video', icon: 'Film', accepts: ['video'] },
  { id: 'vfx', label: 'VFX', icon: 'Sparkles', accepts: ['vfx'] },
  { id: 'image', label: 'Image', icon: 'ImageIcon', accepts: ['image'] },
  { id: 'audio', label: 'Audio', icon: 'Music', accepts: ['audio'] },
  { id: 'text', label: 'Text', icon: 'Type', accepts: ['text'] },
];

export const PIXELS_PER_SECOND = 72;
export const DEFAULT_ZOOM = 72;
export const MIN_ZOOM = 30;
export const MAX_ZOOM = 200;
export const RULER_HEIGHT = 28;
export const TRACK_LABEL_WIDTH = 0;
export const MIN_CLIP_DURATION = 0.5;

export const DEFAULT_AI_DIRECTOR_SETTINGS = {
  directorInstructions: '',
  stylePreset: 'Cinematic',
  autoProcessing: {
    autoTransitions: true,
    autoBgm: true,
    autoCaptions: true,
    autoColorGrade: true,
  },
};
export const DEFAULT_PROJECT = {
  id: 'local-draft',
  name: 'Untitled video',
  duration: 30,
  aspectRatio: '16:9',
  media: [],
  clips: [],
  aiDirector: DEFAULT_AI_DIRECTOR_SETTINGS,
};

export const getMediaKind = (mime = '') => {
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  return 'file';
};

export const formatTime = (seconds = 0) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};
