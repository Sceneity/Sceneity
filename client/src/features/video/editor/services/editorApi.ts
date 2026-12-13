import apiClient from '../../../../services/apiClient';

// Better error message helper
function handleAxiosError(error: unknown): never {
  const err = error as { response?: { status?: number; data?: { error?: string; message?: string } }; message?: string };
  if (err?.response?.status === 402) {
    throw new Error('Insufficient credits. Please upgrade your plan to use this AI feature.');
  }

  const message =
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    'Something went wrong';

  throw new Error(message);
}

export async function uploadMedia(file: File): Promise<any> {
  try {
    const formData = new FormData();
    formData.append('media', file);

    const { data } = await apiClient.post('video/editor/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return data.media;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateRunwayVideo({ prompt, duration, aspectRatio }: { prompt: string; duration?: number; aspectRatio?: string }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/generate', {
      prompt,
      provider: 'runway',
      duration,
      aspectRatio,
      quality: '720',
      includeAudio: false,
    }, { timeout: 420000 });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function fetchVoiceoverVoices() {
  try {
    const { data } = await apiClient.get('video/editor/voices');
    return data.voices;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateVoiceover({ text, voiceId, projectId }: { text: string; voiceId?: string; projectId?: string }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/voiceover', {
      text,
      voiceId,
      projectId,
    }, { timeout: 120000 });

    return data.media; // Returns the generated audio media object
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateSong({ prompt, duration }: { prompt: string; duration?: number }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/song', {
      prompt,
      duration,
    }, { timeout: 180000 });

    return data.media; // Returns the generated audio media object
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateSoundEffect({ prompt, duration, projectId }: { prompt: string; duration?: number; projectId?: string }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/sound-effect', {
      prompt,
      duration,
      projectId,
    }, { timeout: 180000 });

    return data.media; // Returns the generated audio media object
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateTextClip(payload: { prompt: string; style?: string; type?: string; [key: string]: any }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/text', payload);

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export const generateText = generateTextClip;

export async function generateVFX({ effect, startTime, endTime, count, size, speed, color, tracking, projectId }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/vfx', {
      effect,
      startTime,
      endTime,
      count,
      size,
      speed,
      color,
      tracking,
      projectId,
    });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateMotionTrack({ projectId, clipId, targetType, effectType, startTime, endTime, box }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/motion-track', {
      projectId,
      clipId,
      targetType,
      effectType,
      startTime,
      endTime,
      box,
    });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateBroll(payload: { prompt: string; duration?: number; aspectRatio?: string; projectId?: string; [key: string]: any }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/broll', payload, { timeout: 420000 });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateBrollFromScript(payload: { script: string; count?: number; aspectRatio?: string; projectId?: string; [key: string]: any }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/broll-from-script', payload, { timeout: 600000 });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateAiDirectorTimeline(payload: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/ai-director', payload, { timeout: 120000 });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export const applyAiDirector = generateAiDirectorTimeline;

export async function searchFreesound(query: string, page = 1): Promise<any> {
  try {
    const { data } = await apiClient.get('video/editor/freesound/search', {
      params: { query, page },
    });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function downloadFreesound(soundOrId: string | Record<string, any>, name?: string): Promise<any> {
  try {
    const payload = typeof soundOrId === 'string' ? { soundId: soundOrId, name } : soundOrId;
    const { data } = await apiClient.post('video/editor/freesound/download', payload);

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function applyVideoVfxApi({
  videoFile,
  sourceUrl,
  effectType,
  prompt,
  startTime,
  endTime,
  strength,
  projectId,
  clipId,
  vfxMode,
  maskMode,
  maskUrl,
}: Record<string, any>): Promise<any> {
  try {
    const formData = new FormData();
    if (videoFile) formData.append('video', videoFile);
    if (sourceUrl) formData.append('sourceUrl', sourceUrl);
    formData.append('effectType', String(effectType || ''));
    if (prompt) formData.append('prompt', String(prompt));
    formData.append('startTime', String(startTime || 0));
    formData.append('endTime', String(endTime || 4));
    formData.append('strength', String(strength || 0.8));
    formData.append('projectId', String(projectId || 'local-draft'));
    formData.append('clipId', String(clipId || 'source-video'));
    formData.append('vfxMode', String(vfxMode || 'overlay'));
    formData.append('maskMode', String(maskMode || 'none'));
    if (maskUrl) formData.append('maskUrl', String(maskUrl));

    const { data } = await apiClient.post('video/editor/vfx/apply', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 420000,
    });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export const applyVideoVfx = applyVideoVfxApi;

export async function importGeneratedVideoUrl({ url, originalName }: { url: string; originalName?: string }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/import-url', { url, originalName });
    return data.media;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function deleteMediaFromServer(url: string): Promise<any> {
  try {
    const { data } = await apiClient.delete('video/editor/upload', {
      data: { url },
    });

    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function exportVideo(project: any, exportSettings: Record<string, any> = {}): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/export', { ...project, exportSettings });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function getExportProgress(jobId: string): Promise<any> {
  try {
    const { data } = await apiClient.get(`video/editor/export-progress/${jobId}`);
    return data.progress;
  } catch {
    return 0; // Silently fail on progress poll
  }
}

export async function saveProject(project: any): Promise<any> {
  try {
    const projectId = project?.id || 'local-draft';

    const { data } = await apiClient.put(
      `video/editor/projects/${projectId}`,
      project
    );

    return data.project;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function loadProject(projectId = 'local-draft') {
  try {
    const { data } = await apiClient.get(`video/editor/projects/${projectId}`);
    return data.project;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function deleteProject(projectId: string): Promise<any> {
  try {
    const { data } = await apiClient.delete(`video/editor/projects/${projectId}`);
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function fetchAllProjects() {
  try {
    const { data } = await apiClient.get(`video/editor/projects`);
    return data.projects;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function fetchAssets(projectId = 'local-draft') {
  try {
    const { data } = await apiClient.get(`video/editor/assets/${projectId}`);
    return data.assets;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function saveAssetToDb(asset: any): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/assets', asset);
    return data.asset;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function deleteAssetFromDb(id: string): Promise<any> {
  try {
    const { data } = await apiClient.delete(`video/editor/assets/${id}`);
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function suggestColorGrade({ prompt }: { prompt: string }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/filters/suggest', { prompt });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function saveClipFilters({ projectId = 'local-draft', clipId, filters, preset = 'custom', colorGrade = {}, aiPrompt = '' }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/filters', {
      projectId,
      clipId,
      filters,
      preset,
      colorGrade,
      aiPrompt,
    });

    return data.filter;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function analyzeVideoScenesApi({ videoUrl, videoDuration, projectId }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/pipeline/analyze-scenes', {
      videoUrl,
      videoDuration,
      projectId
    });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generatePipelineAudioApi({
  videoUrl,
  videoDuration,
  selectedCategories,
  generateMusic,
  generateVoiceover,
  voiceoverScript,
  projectId
}: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/pipeline/generate-audio', {
      videoUrl,
      videoDuration,
      selectedCategories,
      generateMusic,
      generateVoiceover,
      voiceoverScript,
      projectId
    }, { timeout: 180000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function exportPipelineMixApi({ videoUrl, audioTracks }: { videoUrl: string; audioTracks: any[] }): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/pipeline/export-mix', {
      videoUrl,
      audioTracks
    }, { timeout: 300000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateAutoCaptionsApi({ audioUrl, videoUrl, customText, language, style, autoEmoji, timeline }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/captions', {
      audioUrl,
      videoUrl,
      customText,
      language,
      style,
      autoEmoji,
      timeline
    }, { timeout: 60000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateTalkingHeadApi({ imageUrl, text, voiceId, audioUrl, projectId }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/talking-head', {
      imageUrl,
      text,
      voiceId,
      audioUrl,
      projectId
    }, { timeout: 180000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateScriptToVideoApi({ script, aspectRatio, stylePreset, voiceId, projectId }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/script-to-video', {
      script,
      aspectRatio,
      stylePreset,
      voiceId,
      projectId
    }, { timeout: 120000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateInpaintingApi({ sourceUrl, projectId, clipId, bbox, maskUrl }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/inpainting', {
      sourceUrl,
      projectId,
      clipId,
      bbox,
      maskUrl
    }, { timeout: 180000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateBgRemovalApi({ sourceUrl, projectId, clipId, format, keyColor, similarity, blend, backgroundColor }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/bg-removal', {
      sourceUrl,
      projectId,
      clipId,
      format,
      keyColor,
      similarity,
      blend,
      backgroundColor
    }, { timeout: 180000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export async function generateInterpolationApi({ sourceUrl, projectId, clipId, targetFps }: Record<string, any>): Promise<any> {
  try {
    const { data } = await apiClient.post('video/editor/generate/interpolate', {
      sourceUrl,
      projectId,
      clipId,
      targetFps
    }, { timeout: 240000 });
    return data;
  } catch (error) {
    handleAxiosError(error);
  }
}

export default apiClient;
