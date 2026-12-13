import { useCallback } from 'react';
import storyboardApi from '../api/storyboardApi';
import { toast } from 'react-toastify';

export function useScenes(storyboardId: any, { storyboard, setStoryboard, refetch }: any) {
    const addScene = useCallback(async (data: Record<string, any> = {}) => {
        if (!storyboardId) return;
        try {
            const res = await storyboardApi.createScene(storyboardId, {
                sceneNumber: (storyboard?.scenes?.length || 0) + 1,
                description: data.description || `Scene ${(storyboard?.scenes?.length || 0) + 1}`,
                duration: data.duration || 5.0,
                ...data
            });
            const newScene = { ...res.data, shots: [] };
            setStoryboard((prev: any) => prev ? {
                ...prev,
                scenes: [...(prev.scenes || []), newScene]
            } : prev);
            toast.success('Scene added');
            return newScene;
        } catch (err) {
            console.error('Failed to add scene:', err);
            toast.error('Failed to add scene');
            throw err;
        }
    }, [storyboardId, storyboard, setStoryboard]);

    const updateScene = useCallback(async (sceneId: any, updates: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.map((s: any) => s.id === sceneId ? { ...s, ...updates } : s)
                };
            });
            const res = await storyboardApi.updateScene(sceneId, updates);
            return res.data;
        } catch (err) {
            console.error('Failed to update scene:', err);
            toast.error('Failed to update scene');
            refetch?.();
            throw err;
        }
    }, [setStoryboard, refetch]);

    const deleteScene = useCallback(async (sceneId: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.filter((s: any) => s.id !== sceneId)
                };
            });
            await storyboardApi.deleteScene(sceneId);
            toast.info('Scene removed');
        } catch (err) {
            console.error('Failed to delete scene:', err);
            toast.error('Failed to delete scene');
            refetch?.();
        }
    }, [setStoryboard, refetch]);

    const reorderScenes = useCallback(async (sceneOrderIds: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                const sceneMap = new Map(prev.scenes.map((s: any) => [s.id, s]));
                const reordered = sceneOrderIds.map((id: any) => sceneMap.get(id)).filter(Boolean);
                return { ...prev, scenes: reordered };
            });
            await storyboardApi.reorderScenes(storyboardId, sceneOrderIds);
        } catch (err) {
            console.error('Failed to reorder scenes:', err);
            toast.error('Failed to save scene sequence');
            refetch?.();
        }
    }, [storyboardId, setStoryboard, refetch]);

    const duplicateScene = useCallback(async (sceneId: any) => {
        try {
            const res = await storyboardApi.duplicateScene(sceneId);
            toast.success('Scene duplicated');
            refetch?.();
            return res.data;
        } catch (err) {
            console.error('Failed to duplicate scene:', err);
            toast.error('Failed to duplicate scene');
        }
    }, [refetch]);

    return {
        addScene,
        updateScene,
        deleteScene,
        reorderScenes,
        duplicateScene
    };
}
