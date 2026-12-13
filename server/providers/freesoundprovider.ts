import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

export default class FreesoundProvider {
  name: any;
  apiKey: any;
  clientId: any;
  redirectUri: any;
  baseUrl: any;
  constructor() {
    this.name = 'Freesound';
    this.apiKey = process.env.FREESOUND_API_KEY || process.env.FREESOUND_CLIENT_SECRET;
    this.clientId = process.env.FREESOUND_CLIENT_ID;
    this.redirectUri = process.env.FREESOUND_REDIRECT_URI;
    this.baseUrl = 'https://freesound.org/apiv2';
  }

  ensureConfigured() {
    if (!this.apiKey) {
      throw new Error('FREESOUND_API_KEY or FREESOUND_CLIENT_SECRET is not configured on the server.');
    }
  }

  async searchSounds({ query, page = 1, pageSize = 15 }: Record<string, any>) {
    this.ensureConfigured();

    const response = await axios.get(`${this.baseUrl}/search/text/`, {
      params: {
        query,
        page,
        page_size: pageSize,
        fields: 'id,name,previews,duration,username,tags,license,url',
        token: this.apiKey,
      },
      timeout: 30000,
    });

    const results = (response.data?.results || []).map((sound: any) => ({
      id: sound.id,
      name: sound.name,
      duration: sound.duration,
      username: sound.username,
      tags: sound.tags || [],
      license: sound.license,
      sourceUrl: sound.url,
      previewUrl: sound.previews?.['preview-hq-mp3'] || sound.previews?.['preview-lq-mp3'] || '',
    }));

    return {
      results,
      count: response.data?.count || 0,
      next: response.data?.next ? Number(page) + 1 : null,
    };
  }

  async downloadPreview(previewUrl: string) {
    const response = await axios.get(previewUrl, {
      responseType: 'stream',
      timeout: 60000,
    });

    return response.data;
  }
}


