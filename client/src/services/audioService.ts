import type { AxiosRequestConfig } from 'axios';
import apiClient from './apiClient';

export const audioService = {
  generate: async (payload: Record<string, unknown>, config: AxiosRequestConfig = {}) => {
    const response = await apiClient.post('/audio/generate', payload, config);
    return response.data;
  },

  generateVoiceover: async ({ text, voice, stability, similarity }: { text: string; voice?: string; stability?: number; similarity?: number }) => {
    const response = await apiClient.post('/audio/voiceover', { text, voice, stability, similarity });
    return response.data;
  },

  generateTextToSpeech: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/text-to-speech', payload);
    return response.data;
  },

  generateSoundEffect: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/sound-effect', payload);
    return response.data;
  },

  generateSpeechToSpeech: async (formData: FormData) => {
    const response = await apiClient.post('/audio/speech-to-speech', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  designVoice: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/voice-design', payload);
    return response.data;
  },

  searchFreesound: async ({ query, page = 1 }: { query: string; page?: number }) => {
    const response = await apiClient.get('/audio/freesound/search', { params: { query, page } });
    return response.data;
  },

  importFreesound: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/freesound/import', payload);
    return response.data;
  },

  enhance: async ({ id, audioUrl, preset, effects }: { id?: string; audioUrl?: string; preset?: string; effects?: unknown }) => {
    const response = await apiClient.post('/audio/enhance', { id, audioUrl, preset, effects });
    return response.data;
  },

  getVoices: async (search = '', limit = 40, provider = 'elevenlabs') => {
    const response = await apiClient.get('/audio/voices', { params: { search, limit, provider } });
    return response.data;
  },

  getHistory: async (page = 1, limit = 20) => {
    const response = await apiClient.get('/audio/history', { params: { page, limit } });
    return response.data;
  },

  download: async (id: string) => {
    const response = await apiClient.get('/audio/' + id + '/download', { responseType: 'blob' });
    return response;
  },

  delete: async (id: string) => {
    const response = await apiClient.delete(`/audio/${id}`);
    return response.data;
  },

  getPronunciations: async () => {
    const response = await apiClient.get('/audio/pronunciations');
    return response.data;
  },

  addPronunciation: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/pronunciations', payload);
    return response.data;
  },

  removePronunciation: async (id: string) => {
    const response = await apiClient.delete(`/audio/pronunciations/${id}`);
    return response.data;
  },

  exportTimelineProject: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/projects/export', payload);
    return response.data;
  },

  separateAudioStems: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/stems/separate', payload);
    return response.data;
  },

  generateAudiogram: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/audiogram', payload);
    return response.data;
  },

  trimAudio: async (payload: Record<string, unknown>) => {
    const response = await apiClient.post('/audio/trim', payload);
    return response.data;
  }
};
