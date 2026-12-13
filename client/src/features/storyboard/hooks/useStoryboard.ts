import { useState, useEffect, useCallback } from 'react';
import storyboardApi from '../api/storyboardApi';
import { toast } from 'react-toastify';

export function useStoryboard(storyboardId: any) {
    const [storyboard, setStoryboard] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(Boolean(storyboardId));
    const [error, setError] = useState<any>(null);

    const fetchStoryboard = useCallback(async () => {
        if (!storyboardId) return;
        try {
            setIsLoading(true);
            setError(null);
            const res = await storyboardApi.get(storyboardId);
            setStoryboard(res.data);
        } catch (err: any) {
            console.error('Failed to load storyboard:', err);
            setError(err.response?.data?.error || err.message || 'Failed to load storyboard');
            toast.error('Could not load storyboard project');
        } finally {
            setIsLoading(false);
        }
    }, [storyboardId]);

    useEffect(() => {
        fetchStoryboard();
    }, [fetchStoryboard]);

    const updateStoryboard = async (updates: any) => {
        if (!storyboardId) return null;
        try {
            // Optimistic update
            setStoryboard((prev: any) => (prev ? { ...prev, ...updates } : prev));
            const res = await storyboardApi.update(storyboardId, updates);
            setStoryboard(res.data);
            return res.data;
        } catch (err) {
            console.error('Failed to update storyboard:', err);
            toast.error('Failed to update project settings');
            fetchStoryboard();
            throw err;
        }
    };

    return {
        storyboard,
        setStoryboard,
        isLoading,
        error,
        refetch: fetchStoryboard,
        updateStoryboard
    };
}
