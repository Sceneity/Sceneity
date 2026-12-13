import apiClient from '../../../services/apiClient';

export const generateImage = async (data: Record<string, unknown>) => {
    const res = await apiClient.post(`/image/design`, data);
    return res.data;
};

export const editImage = async (data: Record<string, unknown>) => {
    const res = await apiClient.post(`/image/edit`, data);
    return res.data;
};

export const fetchGallery = async (scope: string = 'user') => {
    const res = await apiClient.get(`/image/history`, { 
        params: { limit: 50, scope, _t: Date.now() },
        headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
        }
    });
    return res.data;
};

export const toggleFavorite = async (id: string) => {
    const res = await apiClient.patch(`/image/${id}/favorite`);
    return res.data;
};

export const deleteImage = async (id: string) => {
    const res = await apiClient.delete(`/image/${id}`);
    return res.data;
};

export const fetchChats = async () => {
    const res = await apiClient.get(`/chats`);
    return res.data;
};

export const fetchPickerItems = async (type: string) => {
    const res = await apiClient.get(`/image/picker`, { 
        params: { type }
    });
    return res.data;
};
