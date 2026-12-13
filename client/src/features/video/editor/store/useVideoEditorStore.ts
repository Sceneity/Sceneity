import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as createId } from 'uuid';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../../config/toastConfig';
import {
  DEFAULT_PROJECT,
  DEFAULT_AI_DIRECTOR_SETTINGS,
  MIN_CLIP_DURATION,
  TRACKS,
  getMediaKind,
  toApiAssetUrl,
  API_BASE,
} from '../constants';
import { loadProject as loadProjectApi, saveProject as saveProjectApi, saveAssetToDb, deleteAssetFromDb, uploadMedia, deleteMediaFromServer, fetchAssets } from '../services/editorApi';

const extractDuration = (file: File): Promise<number> =>
  new Promise((resolve) => {
    if (!file.type.startsWith('video/') && !file.type.startsWith('audio/')) {
      resolve(5);
      return;
    }

    const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
    const objectUrl = URL.createObjectURL(file);

    el.preload = 'metadata';

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      el.removeAttribute('src');
      el.load();
    };

    el.onloadedmetadata = () => {
      const duration = Number.isFinite(el.duration) ? el.duration : 5;
      cleanup();
      resolve(duration);
    };

    el.onerror = () => {
      cleanup();
      resolve(5);
    };

    el.src = objectUrl;
  });

const cloneProject = (proj: any) => {
  if (!proj) return proj;
  try {
    return structuredClone(proj);
  } catch {
    return JSON.parse(JSON.stringify(proj));
  }
};

const makeClip = (media: any, trackId: string, start = 0) => {
  const duration = Number(media.metadata?.duration) || (media.kind === 'image' ? 5 : 6);
  return {
    id: createId(),
    mediaId: media.id,
    kind: media.kind,
    trackId,
    name: media.originalName || media.name || `${media.kind} layer`,
    start,
    duration,
    mediaOffset: 0,
    volume: media.kind === 'audio' || media.kind === 'video' ? 1 : 0,
    muted: false,
    opacity: 1,
    filters: { brightness: 0, contrast: 0, saturation: 0, sepia: 0, hue: 0, blur: 0, vignette: 0, fade: 0, exposure: 0, temperature: 0, tint: 0, highlights: 0, shadows: 0, vibrance: 0, curve: 0, gradientTone: 'none', lut: null },
    fx: [],
    speedCurve: { mode: 'constant', speed: 1.0, points: [], freeze: false, reverse: false },
    keyframes: [],
    cameraMovement: null,
    transition: null,
    audioFade: null,
    audioEffects: { fade_in: 0, fade_out: 0, noise_reduction: false, voice_enhance: false, normalize_vol: true, auto_ducking: false, eq: { bass: 0, mid: 0, treble: 0 }, compressor: { enabled: false, threshold: -20, ratio: 2, attack: 20, release: 250 }, remove_silence: false },
    locked: false,
    hidden: false,
    thumbnails: media.thumbnails || [],
    animations: { entry: null, exit: null, emphasis: null, continuous: null, text: null, duration: 1 },
  };
};

const normalizeProject = (project: any) => ({
  ...DEFAULT_PROJECT,
  ...project,
  aiDirector: {
    ...DEFAULT_AI_DIRECTOR_SETTINGS,
    ...(project?.aiDirector || {}),
    autoProcessing: {
      ...DEFAULT_AI_DIRECTOR_SETTINGS.autoProcessing,
      ...(project?.aiDirector?.autoProcessing || {}),
    },
  },
  media: Array.isArray(project?.media) ? project.media : [],
  clips: Array.isArray(project?.clips) ? project.clips : [],
});

export interface VideoEditorStore {
  project: any;
  selectedClipId: string | null;
  currentTime: number;
  hoverTime: number | null;
  isPlaying: boolean;
  isUploading: boolean;
  isSaving: boolean;
  isExporting: boolean;
  isLoading: boolean;
  error: string;
  zoom: number;
  activeTab: string | null;
  pastStates: any[];
  futureStates: any[];
  lastHistorySaveTime: number;
  [key: string]: any;
}

export const useVideoEditorStore = create<VideoEditorStore>()(
  persist(
    (set, get) => ({
      project: DEFAULT_PROJECT,
      selectedClipId: null,
      currentTime: 0,
      hoverTime: null,
      isPlaying: false,
      isUploading: false,
      isSaving: false,
      isExporting: false,
      isLoading: false,
      error: '',
      zoom: 72,
      activeTab: null,
      pastStates: [],
      futureStates: [],
      lastHistorySaveTime: 0,

      _saveHistory: (force = false) => {
        const now = Date.now();
        set((state) => {
          if (!force && now - state.lastHistorySaveTime < 400) {
            return { lastHistorySaveTime: now };
          }

          const snapshot = cloneProject(state.project);
          const past = [...(state.pastStates || []), snapshot];
          if (past.length > 60) past.shift();
          return { pastStates: past, futureStates: [], lastHistorySaveTime: now };
        });
      },

      undo: () => {
        const state = get();
        if (!state.pastStates || state.pastStates.length === 0) return;
        const past = [...state.pastStates];
        const prev = past.pop();
        const currentSnapshot = cloneProject(state.project);
        const future = [currentSnapshot, ...(state.futureStates || [])];
        if (future.length > 60) future.pop();

        set({ 
          project: prev,
          pastStates: past,
          futureStates: future,
          selectedClipId: null,
          lastHistorySaveTime: Date.now()
        });

        get().showToast('Undo', 'info');
      },

      redo: () => {
        const state = get();
        if (!state.futureStates || state.futureStates.length === 0) return;
        const future = [...state.futureStates];
        const next = future.shift();
        const currentSnapshot = cloneProject(state.project);
        const past = [...(state.pastStates || []), currentSnapshot];
        if (past.length > 60) past.shift();

        set({
          project: next,
          pastStates: past,
          futureStates: future,
          selectedClipId: null,
          lastHistorySaveTime: Date.now()
        });

        get().showToast('Redo', 'info');
      },

      resetProject: () => {
        set({
          project: DEFAULT_PROJECT,
          selectedClipId: null,
          currentTime: 0,
          pastStates: [],
          futureStates: [],
          error: ''
        });
      },

      generatedVideos: [],
      generatedImages: [],
      generatedAudios: [],
      generatedSongs: [],
      generatedSoundEffects: [],
      generatedAvatars: [],
      generatedTexts: [],

      addGeneratedVideo: async (videoObj: any) => {
        const assetId = createId();
        const asset = { ...videoObj, originalApiId: videoObj.id, id: assetId };
        set((state) => ({ generatedVideos: [asset, ...(state.generatedVideos || [])] }));
        saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'generated_video', url: asset.video || asset.url || '', asset_data: asset }).catch(console.error);
      },
      deleteGeneratedVideo: async (url: string) => {
        set((state) => {
          const item = (state.generatedVideos || []).find((v: any) => v.video === url || v.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedVideos: (state.generatedVideos || []).filter((v: any) => v.video !== url && v.url !== url) };
        });
      },
      
      addGeneratedImage: async (imgObj: any) => {
        const assetId = createId();
        const asset = { ...imgObj, originalApiId: imgObj.id, id: assetId };
        set((state) => ({ generatedImages: [asset, ...(state.generatedImages || [])] }));
        saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'generated_image', url: asset.image || asset.url || '', asset_data: asset }).catch(console.error);
      },
      deleteGeneratedImage: async (url: string) => {
        set((state) => {
          const item = (state.generatedImages || []).find((i: any) => i.image === url || i.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedImages: (state.generatedImages || []).filter((i: any) => i.image !== url && i.url !== url) };
        });
      },

      addGeneratedAudio: async (audioObj: any) => {
        set((state) => ({ generatedAudios: [audioObj, ...(state.generatedAudios || [])] }));
      },
      deleteGeneratedAudio: async (url: string) => {
        set((state) => {
          const item = (state.generatedAudios || []).find((a: any) => a.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedAudios: (state.generatedAudios || []).filter((a: any) => a.url !== url) };
        });
      },

      addGeneratedSong: async (songObj: any) => {
        const assetId = createId();
        const asset = { ...songObj, originalApiId: songObj.id, id: assetId };
        set((state) => ({ generatedSongs: [asset, ...(state.generatedSongs || [])] }));
        saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'generated_song', url: asset.url || '', asset_data: asset }).catch(console.error);
      },
      deleteGeneratedSong: async (url: string) => {
        set((state) => {
          const item = (state.generatedSongs || []).find((s: any) => s.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedSongs: (state.generatedSongs || []).filter((s: any) => s.url !== url) };
        });
      },

      addGeneratedSoundEffect: async (sfxObj: any) => {
        set((state) => ({ generatedSoundEffects: [sfxObj, ...(state.generatedSoundEffects || [])] }));
      },
      deleteGeneratedSoundEffect: async (url: string) => {
        set((state) => {
          const item = (state.generatedSoundEffects || []).find((s: any) => s.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedSoundEffects: (state.generatedSoundEffects || []).filter((s: any) => s.url !== url) };
        });
      },

      addGeneratedAvatar: async (avatarObj: any) => {
        const assetId = createId();
        const asset = { ...avatarObj, originalApiId: avatarObj.id, id: assetId };
        set((state) => ({ generatedAvatars: [asset, ...(state.generatedAvatars || [])] }));
        saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'generated_avatar', url: asset.url || '', asset_data: asset }).catch(console.error);
      },
      deleteGeneratedAvatar: async (url: string) => {
        set((state) => {
          const item = (state.generatedAvatars || []).find((a: any) => a.url === url);
          if (item && item.id) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
            if (url && url.startsWith('/')) deleteMediaFromServer(url).catch(() => {});
          }
          return { generatedAvatars: (state.generatedAvatars || []).filter((a: any) => a.url !== url) };
        });
      },

      addGeneratedText: async (textObj: any) => {
        const assetId = createId();
        const asset = { ...textObj, id: assetId };
        set((state) => ({ generatedTexts: [asset, ...(state.generatedTexts || [])] }));
        saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'generated_text', url: '', asset_data: asset }).catch(console.error);
      },
      deleteGeneratedText: async (id: string) => {
        set((state) => {
          const item = (state.generatedTexts || []).find((t: any) => t.id === id);
          if (item) {
            deleteAssetFromDb(item.dbId || item.id).catch(console.error);
          }
          return { generatedTexts: (state.generatedTexts || []).filter((t: any) => t.id !== id) };
        });
      },

      addGeneratedVideoToTimeline: (video: any) => {
        const media = {
          id: video.id || createId(),
          kind: 'video',
          originalName: video.name || 'Generated video',
          url: video.video || video.url,
          mime: 'video/mp4',
          metadata: { duration: video.duration || 6 },
          thumbnails: video.thumbnails || [],
        };
      
        get().addMediaToTimeline(media, 'video', get().currentTime);
      },

      addGeneratedImageToTimeline: (image: any) => {
        const media = {
          id: image.id || createId(),
          kind: 'image',
          originalName: image.name || 'Generated image',
          url: image.image || image.url,
          mime: 'image/png',
          metadata: { duration: 5 },
          thumbnails: [],
        };
      
        get().addMediaToTimeline(media, 'video', get().currentTime);
      },

      addGeneratedVfxToTimeline: (vfx: any) => {
        const effectDuration = vfx.duration || 7;
        const effectStart = vfx.start !== undefined ? vfx.start : get().currentTime;
        
        const media = {
          id: vfx.id || createId(),
          kind: 'vfx',
          originalName: vfx.name || 'AI VFX Effect',
          url: vfx.url || '',
          mime: 'video/mp4',
          metadata: { duration: effectDuration },
          thumbnails: [],
          blendMode: vfx.blendMode || 'screen',
          opacity: vfx.opacity || 1,
          position: vfx.position || { mode: 'center' },
          settings: vfx.settings || {},
        };
      
        get().addMediaToTimeline(media, 'vfx', effectStart);
      },

      setActiveTab: (tab: string | null) => set({ activeTab: tab }),

      get selectedClip() {
        return get().project.clips.find((clip: any) => clip.id === get().selectedClipId) || null;
      },

      uploadFiles: async (files: FileList | File[]) => {
        const uploadList: File[] = Array.from(files || []);
        if (!uploadList.length) return;

        set({ isUploading: true, error: '' });
        try {
          const localMedias = await Promise.all(uploadList.map(async (file) => {
            const duration = await extractDuration(file);
            return {
              id: createId(),
              kind: getMediaKind(file.type),
              originalName: file.name,
              url: URL.createObjectURL(file),
              size: file.size,
              mime: file.type,
              metadata: { duration },
              thumbnails: []
            };
          }));

          set((state) => ({
            project: { ...state.project, media: [...localMedias, ...state.project.media] },
          }));

          if (localMedias.length > 0) {
            get().addMediaToTimeline(localMedias[0], undefined, 0);
          }
          
          const uploaded = await Promise.all(uploadList.map(async (file, index) => {
             const serverMedia = await uploadMedia(file);
             const newMedia: Record<string, any> = {
               ...localMedias[index],
               serverUrl: serverMedia.url,
               url: toApiAssetUrl(serverMedia.url)
             };
             const dbAsset = await saveAssetToDb({ project_id: get().project?.id || 'local-draft', type: 'imported', url: newMedia.url, asset_data: newMedia }).catch(console.error);
             if (dbAsset && dbAsset.id) {
               newMedia.dbId = dbAsset.id;
             }
             return newMedia;
          }));

          set((state) => {
            const newMediaList = state.project.media.map((m: any) => {
              const up = uploaded.find((u: any) => u.id === m.id);
              return up ? up : m;
            });
            const newClipsList = state.project.clips.map((c: any) => {
              const up = uploaded.find((u: any) => u.id === c.mediaId);
              return up ? { ...c, url: up.url, serverUrl: up.serverUrl } : c;
            });
            return { project: { ...state.project, media: newMediaList, clips: newClipsList }};
          });

          get().showToast('Media imported');
        } catch (error: unknown) {
          set({ error: error instanceof Error ? error.message : 'Upload failed.' });
        } finally {
          set({ isUploading: false });
        }
      },

      addMediaToTimeline: (media: any, preferredTrackId?: string, dropTime?: number) => {
        get()._saveHistory(true);
        const kind = media.kind || getMediaKind(media.mime);
        const baseTrack = TRACKS.find((item) => item.id === preferredTrackId && item.accepts.includes(kind))
          || TRACKS.find((item) => item.accepts.includes(kind));
        if (!baseTrack) return;

        const start = dropTime !== undefined ? dropTime : get().currentTime;
        const duration = media.metadata?.duration || 5;

        let finalTrackId = baseTrack.id;
        const clips = get().project.clips;
        
        const hasOverlap = (trackId: string) => clips.some((c: any) => c.trackId === trackId && (
          (start >= c.start && start < c.start + c.duration) ||
          (start + duration > c.start && start + duration <= c.start + c.duration) ||
          (start <= c.start && start + duration >= c.start + c.duration)
        ));

        if (hasOverlap(finalTrackId)) {
          let suffix = 2;
          while (hasOverlap(`${baseTrack.id}-${suffix}`)) {
            suffix++;
          }
          finalTrackId = `${baseTrack.id}-${suffix}`;
        }

        const clip = makeClip({ ...media, kind }, finalTrackId, start);

        set((state) => {
          const mediaExists = state.project.media.some((m: any) => m.id === media.id);
          const newMedia = mediaExists ? state.project.media : [media, ...state.project.media];
          
          return {
            selectedClipId: clip.id,
            currentTime: start,
            project: { ...state.project, media: newMedia, clips: [...state.project.clips, clip] },
          };
        });
      },

      setTimelineClips: (newClips: any[], projectPatch: Record<string, any> = {}) => {
        get()._saveHistory(true);
        set((state) => ({
          project: { ...state.project, ...projectPatch, clips: newClips }
        }));
      },

      setAiDirectorSettings: (aiDirector: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            aiDirector: {
              ...DEFAULT_AI_DIRECTOR_SETTINGS,
              ...(state.project.aiDirector || {}),
              ...aiDirector,
              autoProcessing: {
                ...DEFAULT_AI_DIRECTOR_SETTINGS.autoProcessing,
                ...(state.project.aiDirector?.autoProcessing || {}),
                ...(aiDirector?.autoProcessing || {}),
              },
            },
          },
        }));
      },

      addTextClip: () => {
        get()._saveHistory(true);
        const start = get().currentTime;
        const duration = 5;
        
        let finalTrackId = 'text';
        const clips = get().project.clips;
        
        const hasOverlap = (trackId: string) => clips.some((c: any) => c.trackId === trackId && (
          (start >= c.start && start < c.start + c.duration) ||
          (start + duration > c.start && start + duration <= c.start + c.duration) ||
          (start <= c.start && start + duration >= c.start + c.duration)
        ));

        if (hasOverlap(finalTrackId)) {
          let suffix = 2;
          while (hasOverlap(`text-${suffix}`)) {
            suffix++;
          }
          finalTrackId = `text-${suffix}`;
        }

        const clip = {
          id: createId(),
          mediaId: null,
          kind: 'text',
          trackId: finalTrackId,
          name: 'Text layer',
          text: 'Simple & clean text',
          start,
          duration,
          x: 50,
          y: 50,
          width: 420,
          height: 80,
          opacity: 1,
          volume: 0,
          color: '#ffffff',
          fontSize: 32,
          fontFamily: 'Inter',
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          letterSpacing: 0,
          lineHeight: 1.2,
          backgroundColor: 'transparent',
          strokeColor: '#000000',
          strokeWidth: 0,
          shadow: false,
          glow: false,
          locked: false,
          hidden: false,
          animations: { entry: null, exit: null, emphasis: null, continuous: null, text: null, duration: 1 },
        };
        set((state) => ({
          selectedClipId: clip.id,
          currentTime: clip.start,
          project: { ...state.project, clips: [...state.project.clips, clip] },
        }));
      },

      selectClip: (clipId: string | null) => set({ selectedClipId: clipId }),
      setCurrentTime: (currentTime: number | string) => set({ currentTime: Math.max(0, Number(currentTime) || 0) }),
      setHoverTime: (hoverTime: number | string | null) => set({ hoverTime: hoverTime === null ? null : Math.max(0, Number(hoverTime) || 0) }),
      setIsPlaying: (isPlaying: boolean) => set({ isPlaying }),
      setAspectRatio: (aspectRatio: string) => {
        get()._saveHistory(true);
        set((state) => ({ project: { ...state.project, aspectRatio } }));
      },

      toggleLock: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) => c.id === clipId ? { ...c, locked: !c.locked } : c)
          }
        }));
      },
      toggleHide: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) => c.id === clipId ? { ...c, hidden: !c.hidden } : c)
          }
        }));
      },
      duplicateClip: (clipId: string) => {
        get()._saveHistory(true);
        const state = get();
        const clipToCopy = state.project.clips.find((c: any) => c.id === clipId);
        if (!clipToCopy) return;
        const newClip = { 
          ...clipToCopy, 
          id: createId(), 
          y: clipToCopy.y !== undefined ? clipToCopy.y + 40 : undefined,
          start: clipToCopy.start + 0.5
        };
        set({ project: { ...state.project, clips: [...state.project.clips, newClip] } });
      },
      splitClip: (clipId: string) => {
        get()._saveHistory(true);
        const state = get();
        const clipToSplit = state.project.clips.find((c: any) => c.id === clipId);
        if (!clipToSplit) return;
        
        const playhead = state.currentTime;
        if (playhead <= clipToSplit.start || playhead >= clipToSplit.start + clipToSplit.duration) {
          get().showToast('Playhead must be over clip to split', 'error');
          return;
        }
        
        const firstHalfDuration = playhead - clipToSplit.start;
        const secondHalfDuration = clipToSplit.duration - firstHalfDuration;
        
        const newClip = {
          ...clipToSplit,
          id: createId(),
          start: playhead,
          duration: secondHalfDuration
        };
        
        set({
          project: {
            ...state.project,
            clips: [
              ...state.project.clips.map((c: any) => c.id === clipId ? { ...c, duration: firstHalfDuration } : c),
              newClip
            ]
          }
        });
      },

      // ── Transitions ──────────────────────────────────────────────────
      setTransition: (clipId: string, transition: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, transition } : c
            ),
          },
        }));
      },

      removeTransition: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, transition: null } : c
            ),
          },
        }));
      },

      getAdjacentClipPairs: () => {
        const clips = get().project?.clips || [];
        const visualClips = clips.filter(
          (c: any) => ['video', 'image'].includes(c.kind) && !c.hidden
        );
        const byTrack: Record<string, any[]> = {};
        for (const c of visualClips) {
          const track = String(c.trackId || 'video');
          if (!byTrack[track]) byTrack[track] = [];
          byTrack[track].push(c);
        }
        const pairs: { clipA: any; clipB: any }[] = [];
        for (const track of Object.keys(byTrack)) {
          const sorted = (byTrack[track] || []).sort((a: any, b: any) => a.start - b.start);
          for (let i = 0; i < sorted.length - 1; i++) {
            const clipA = sorted[i];
            const clipB = sorted[i + 1];
            const gap = clipB.start - (clipA.start + clipA.duration);
            if (Math.abs(gap) <= 0.5) {
              pairs.push({ clipA, clipB });
            }
          }
        }
        return pairs;
      },

      // ── Audio Fades ──────────────────────────────────────────────────
      setAudioFade: (clipId: string, audioFade: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, audioFade } : c
            ),
          },
        }));
      },

      removeAudioFade: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, audioFade: null } : c
            ),
          },
        }));
      },

      // ── Camera Movements ────────────────────────────────────────────
      setCameraMovement: (clipId: string, cameraMovement: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, cameraMovement } : c
            ),
          },
        }));
      },

      removeCameraMovement: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, cameraMovement: null } : c
            ),
          },
        }));
      },

      // ── Keyframes ───────────────────────────────────────────────────
      addKeyframe: (clipId: string, keyframe: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) => {
              if (c.id !== clipId) return c;
              const kfs = [...(c.keyframes || [])];
              const existingIdx = kfs.findIndex(
                (k: any) => k.property === keyframe.property && Math.abs(k.time - keyframe.time) < 0.01
              );
              if (existingIdx >= 0) {
                kfs[existingIdx] = keyframe;
              } else {
                kfs.push(keyframe);
              }
              return { ...c, keyframes: kfs };
            }),
          },
        }));
      },

      removeKeyframe: (clipId: string, property: string, time: number) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) => {
              if (c.id !== clipId) return c;
              return {
                ...c,
                keyframes: (c.keyframes || []).filter(
                  (k: any) => !(k.property === property && Math.abs(k.time - time) < 0.01)
                ),
              };
            }),
          },
        }));
      },

      clearKeyframes: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, keyframes: [] } : c
            ),
          },
        }));
      },

      // ── Speed Curves ────────────────────────────────────────────────
      setSpeedCurve: (clipId: string, speedCurve: any) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId ? { ...c, speedCurve } : c
            ),
          },
        }));
      },

      resetSpeedCurve: (clipId: string) => {
        get()._saveHistory(true);
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((c: any) =>
              c.id === clipId
                ? { ...c, speedCurve: { mode: 'constant', speed: 1.0, points: [], freeze: false, reverse: false } }
                : c
            ),
          },
        }));
      },

      setZoom: (zoom: number) => set({ zoom: Math.max(30, Math.min(200, zoom)) }),
      showToast: (text: string, type: 'success' | 'error' | 'info' = 'success') => {
        const options = DEFAULT_TOAST_OPTIONS;
        if (type === 'error') {
          toast.error(text, options);
        } else if (type === 'info') {
          toast.info(text, options);
        } else {
          toast.success(text, options);
        }
      },
      clearToast: () => {},

      updateClip: (clipId: string, patch: Record<string, any>) => {
        get()._saveHistory();
        set((state) => ({
          project: {
            ...state.project,
            clips: state.project.clips.map((clip: any) => {
              if (clip.id !== clipId) return clip;
      
              const nextClip = { ...clip, ...patch };
      
              if (patch.duration !== undefined) {
                nextClip.duration = Math.max(
                  MIN_CLIP_DURATION,
                  Number(patch.duration) || MIN_CLIP_DURATION
                );
              }
      
              if (patch.start !== undefined) {
                nextClip.start = Math.max(0, Number(patch.start) || 0);
              }
      
              return nextClip;
            }),
          },
        }));
      },

      moveClipByPixels: (clipId: string, deltaPixels: number) => {
        const clip = get().project.clips.find((item: any) => item.id === clipId);
        if (!clip) return;
        const nextStart = Math.max(0, clip.start + deltaPixels / get().zoom);
        get().updateClip(clipId, { start: Number(nextStart.toFixed(2)) });
      },

      resizeClipByPixels: (clipId: string, deltaPixels: number) => {
        const clip = get().project.clips.find((item: any) => item.id === clipId);
        if (!clip) return;
        const nextDuration = Math.max(MIN_CLIP_DURATION, clip.duration + deltaPixels / get().zoom);
        get().updateClip(clipId, { duration: Number(nextDuration.toFixed(2)) });
      },

      deleteClip: (clipId = get().selectedClipId) => {
        if (!clipId) return;
        get()._saveHistory(true);
        set((state) => ({
          selectedClipId: state.selectedClipId === clipId ? null : state.selectedClipId,
          project: { ...state.project, clips: state.project.clips.filter((clip: any) => clip.id !== clipId) },
        }));
      },

      rippleDeleteClip: (clipId = get().selectedClipId) => {
        if (!clipId) return;
        const state = get();
        const clipToDelete = state.project.clips.find((c: any) => c.id === clipId);
        if (!clipToDelete) return;

        state._saveHistory(true);

        const durationToShift = clipToDelete.duration;
        const trackId = clipToDelete.trackId;
        const startThreshold = clipToDelete.start;

        set((state) => {
          const remainingClips = state.project.clips.filter((c: any) => c.id !== clipId);
          const shiftedClips = remainingClips.map((c: any) => {
            if (c.trackId === trackId && c.start >= startThreshold) {
              return { ...c, start: Number(Math.max(0, c.start - durationToShift).toFixed(2)) };
            }
            return c;
          });

          return {
            selectedClipId: state.selectedClipId === clipId ? null : state.selectedClipId,
            project: { ...state.project, clips: shiftedClips }
          };
        });
      },

      deleteMedia: async (mediaId: string) => {
        if (!mediaId) return;
        const state = get();
        const mediaToDelete = state.project.media.find((m: any) => m.id === mediaId);
        
        if (mediaToDelete) {
          if (mediaToDelete.url && mediaToDelete.url.startsWith('blob:')) {
            URL.revokeObjectURL(mediaToDelete.url);
          }
          if (mediaToDelete.serverUrl) {
            try {
              deleteMediaFromServer(mediaToDelete.serverUrl).catch(() => {});
              deleteAssetFromDb(mediaToDelete.dbId || mediaToDelete.id).catch(() => {});
            } catch {
              // Ignore deletion error
            }
          }
        }

        set((state) => ({
          project: {
            ...state.project,
            media: state.project.media.filter((m: any) => m.id !== mediaId),
          },
        }));
      },

      saveProject: async () => {
        set({ isSaving: true, error: '' });
        try {
          const project = await saveProjectApi(get().project);
          set({ project: normalizeProject(project) });
        } catch (error: unknown) {
          set({ error: error instanceof Error ? error.message : 'Save failed.' });
        } finally {
          set({ isSaving: false });
        }
      },

      exportVideo: async (exportSettings: Record<string, any> = {}) => {
        const jobId = Math.random().toString(36).substring(7);
        exportSettings.jobId = jobId;
        set({ isExporting: true, exportProgress: 0, error: '' });

        const pollInterval = setInterval(async () => {
          try {
            const { getExportProgress } = await import('../services/editorApi');
            const progress = await getExportProgress(jobId);
            const rounded = Math.round(progress);
            set({ exportProgress: rounded });
          } catch {
            // ignore
          }
        }, 1000);

        try {
          const { exportVideo: exportVideoApi } = await import('../services/editorApi');
          const exportResult = await exportVideoApi(get().project, exportSettings);
          const downloadUrl = exportResult?.downloadUrl || exportResult;
          const exportedAsset = exportResult?.asset?.asset_data || exportResult?.asset?.assetData || exportResult?.asset || null;
          
          const filename = `${get().project.name || 'exported-video'}.${exportSettings.format || 'mp4'}`;
          const fullUrl = toApiAssetUrl(downloadUrl);
          if (exportedAsset?.url || exportedAsset?.video) {
            set((state) => ({
              generatedVideos: [
                { ...exportedAsset, id: exportedAsset.id || exportResult?.asset?.id, dbId: exportResult?.asset?.id },
                ...(state.generatedVideos || []),
              ],
            }));
          }
          
          try {
            const response = await fetch(fullUrl);
            if (!response.ok) throw new Error('Fetch failed');
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
          } catch {
            const proxyUrl = `${API_BASE}/upload/proxy-download?url=${encodeURIComponent(fullUrl)}&filename=${encodeURIComponent(filename)}`;
            const a = document.createElement('a');
            a.href = proxyUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }
          toast.success('Export successful!', DEFAULT_TOAST_OPTIONS);
        } catch (error: unknown) {
          toast.error('Export failed!', DEFAULT_TOAST_OPTIONS);
          set({ error: error instanceof Error ? error.message : 'Export failed.' });
        } finally {
          clearInterval(pollInterval);
          set({ isExporting: false, exportProgress: 0 });
        }
      },

      loadProject: async (projectId = 'local-draft') => {
        set({ isLoading: true, error: '' });
        try {
          const [project, assets] = await Promise.all([
            loadProjectApi(projectId),
            fetchAssets(projectId).catch(() => [])
          ]);
          
          const generatedVideos: any[] = [];
          const generatedImages: any[] = [];
          const generatedAudios: any[] = [];
          const generatedSongs: any[] = [];
          const generatedSoundEffects: any[] = [];
          const generatedAvatars: any[] = [];
          const generatedTexts: any[] = [];
          const importedMedia: any[] = [];

          if (assets) {
            assets.forEach((a: any) => {
              const asset = a.asset_data ? { ...a.asset_data, dbId: a.id } : a;
            
              if (a.type === 'generated_video' || a.type === 'exported_video') generatedVideos.push(asset);
              else if (a.type === 'generated_image') generatedImages.push(asset);
              else if (a.type === 'generated_audio') generatedAudios.push(asset);
              else if (a.type === 'generated_song') generatedSongs.push(asset);
              else if (a.type === 'generated_sound_effect' || a.type === 'freesound_sound_effect') generatedSoundEffects.push(asset);
              else if (a.type === 'generated_avatar') generatedAvatars.push(asset);
              else if (a.type === 'generated_text') generatedTexts.push(asset);
              else if (a.type === 'imported') importedMedia.push(asset);
            });
          }

          set((state) => {
            const normProject = normalizeProject(project);
            
            const existingMediaIds = new Set(normProject.media.map((m: any) => m.id));
            importedMedia.forEach((m: any) => {
              if (!existingMediaIds.has(m.id)) {
                normProject.media.push(m);
              }
            });

            return { 
              project: normProject, 
              selectedClipId: null, 
              currentTime: 0,
              generatedVideos: generatedVideos.length > 0 ? generatedVideos : state.generatedVideos,
              generatedImages: generatedImages.length > 0 ? generatedImages : state.generatedImages,
              generatedAudios: generatedAudios.length > 0 ? generatedAudios : state.generatedAudios,
              generatedSongs: generatedSongs.length > 0 ? generatedSongs : state.generatedSongs,
              generatedSoundEffects: generatedSoundEffects.length > 0 ? generatedSoundEffects : state.generatedSoundEffects,
              generatedAvatars: generatedAvatars.length > 0 ? generatedAvatars : state.generatedAvatars,
              generatedTexts: generatedTexts.length > 0 ? generatedTexts : state.generatedTexts
            };
          });
        } catch (error: any) {
          set({ error: error.message || 'Load failed.' });
        } finally {
          set({ isLoading: false });
        }
      },
    }),
    {
      name: 'video-editor-storage',
      partialize: (state) => ({
        project: state.project,
        zoom: state.zoom,
        generatedVideos: state.generatedVideos,
        generatedImages: state.generatedImages,
        generatedAudios: state.generatedAudios,
        generatedSongs: state.generatedSongs,
        generatedSoundEffects: state.generatedSoundEffects,
        generatedAvatars: state.generatedAvatars,
        generatedTexts: state.generatedTexts,
      }),
    }
  )
);

let autoSaveTimeout: ReturnType<typeof setTimeout> | undefined;

useVideoEditorStore.subscribe((state, prevState) => {
  if (
    state.project !== prevState.project &&
    !state.isLoading &&
    !state.isSaving &&
    !state.isUploading
  ) {
    clearTimeout(autoSaveTimeout);

    autoSaveTimeout = setTimeout(() => {
      useVideoEditorStore.getState().saveProject();
    }, 2000);
  }
});
