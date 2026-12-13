import apiClient from './apiClient';

export interface ModelsCatalogResponse {
    success?: boolean;
    userTier: string;
    models: Record<string, unknown[]>;
}

let cachedCatalog: ModelsCatalogResponse | null = null;
let cacheTime = 0;
const CACHE_TTL = 60 * 1000; // 1 minute cache

/**
 * Fetch dynamic AI models catalog
 */
export async function getAvailableModels(forceRefresh = false): Promise<ModelsCatalogResponse> {
    const now = Date.now();
    if (!forceRefresh && cachedCatalog && now - cacheTime < CACHE_TTL) {
        return cachedCatalog;
    }

    try {
        const response = await apiClient.get<ModelsCatalogResponse>('/api/models');
        if (response.data?.success) {
            cachedCatalog = response.data;
            cacheTime = now;
            return response.data;
        }
        return { userTier: 'free', models: {} };
    } catch (error) {
        console.error('Failed to fetch AI models catalog:', error);
        return { userTier: 'free', models: {} };
    }
}

/**
 * Get models list for a specific modality (image, video, chat, audio, threeD)
 */
export async function getModelsForModality(modality: string) {
    const data = await getAvailableModels();
    return data.models?.[modality] || [];
}

export default {
    getAvailableModels,
    getModelsForModality
};
