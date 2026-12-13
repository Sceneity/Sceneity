import { useCallback } from 'react';
import storyboardApi from '../api/storyboardApi';
import { toast } from 'react-toastify';
import { autoDirectShot, compileMasterPrompt } from '../utils/shotDirectorPackage';

export function useShots({ storyboard, setStoryboard, refetch }: any) {
    const addShot = useCallback(async (sceneId: any, data: Record<string, any> = {}) => {
        try {
            const scene = storyboard?.scenes?.find((s: any) => s.id === sceneId);
            const shotNumber = (scene?.shots?.length || 0) + 1;

            // Generate cinema-grade blueprint from scene context and initial data
            const blueprint = autoDirectShot(
                {
                    title: data.title || `Shot ${shotNumber}`,
                    action: data.action || data.visual_prompt || scene?.description || '',
                    visual_prompt: data.visual_prompt || '',
                    shot_type: data.shot_type || 'medium',
                    ...data
                },
                scene || {}
            );

            const initialPayload: Record<string, any> = {
                shotNumber,
                title: data.title || `Shot ${shotNumber}`,
                ...blueprint,
                duration: data.duration || blueprint.duration || 3.0,
                ...data
            };

            // Compile master prompt if not explicitly provided
            if (!initialPayload.master_prompt) {
                initialPayload.master_prompt = compileMasterPrompt(initialPayload);
            }
            if (!initialPayload.visual_prompt) {
                initialPayload.visual_prompt = initialPayload.master_prompt;
            }

            const res = await storyboardApi.createShot(sceneId, initialPayload);
            const created = res.data;

            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.map((s: any) => {
                        if (s.id !== sceneId) return s;
                        return { ...s, shots: [...(s.shots || []), created] };
                    })
                };
            });
            toast.success('Shot added');
            return created;
        } catch (err) {
            console.error('Failed to add shot:', err);
            toast.error('Failed to add shot');
            throw err;
        }
    }, [storyboard, setStoryboard]);

    const updateShot = useCallback(async (shotId: any, updates: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.map((s: any) => ({
                        ...s,
                        shots: (s.shots || []).map((sh: any) => (sh.id === shotId ? { ...sh, ...updates } : sh))
                    }))
                };
            });
            const res = await storyboardApi.updateShot(shotId, updates);
            return res.data;
        } catch (err) {
            console.error('Failed to update shot:', err);
            toast.error('Failed to update shot');
            refetch?.();
            throw err;
        }
    }, [setStoryboard, refetch]);

    const deleteShot = useCallback(async (shotId: any, sceneId: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.map((s: any) => {
                        if (sceneId && s.id !== sceneId) return s;
                        return { ...s, shots: (s.shots || []).filter((sh: any) => sh.id !== shotId) };
                    })
                };
            });
            await storyboardApi.deleteShot(shotId);
            toast.info('Shot removed');
        } catch (err) {
            console.error('Failed to delete shot:', err);
            toast.error('Failed to delete shot');
            refetch?.();
        }
    }, [setStoryboard, refetch]);

    const reorderShots = useCallback(async (sceneId: any, shotOrderIds: any) => {
        try {
            setStoryboard((prev: any) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    scenes: prev.scenes.map((s: any) => {
                        if (s.id !== sceneId) return s;
                        const map = new Map((s.shots || []).map((sh: any) => [sh.id, sh]));
                        const reordered = shotOrderIds.map((id: any) => map.get(id)).filter(Boolean);
                        return { ...s, shots: reordered };
                    })
                };
            });
            await storyboardApi.reorderShots(sceneId, shotOrderIds);
        } catch (err) {
            console.error('Failed to save shot sequence:', err);
            refetch?.();
        }
    }, [setStoryboard, refetch]);

    const moveShotCrossScene = useCallback(async (shotId: any, targetSceneId: any, targetIndex = 0) => {
        try {
            await storyboardApi.moveShot(shotId, { targetSceneId, targetIndex });
            toast.success('Shot moved');
            refetch?.();
        } catch (err) {
            console.error('Failed to move shot:', err);
            toast.error('Failed to move shot');
        }
    }, [refetch]);

    const duplicateShot = useCallback(async (shotId: any) => {
        try {
            const res = await storyboardApi.duplicateShot(shotId);
            toast.success('Shot duplicated');
            refetch?.();
            return res.data;
        } catch (err) {
            console.error('Failed to duplicate shot:', err);
            toast.error('Failed to duplicate shot');
        }
    }, [refetch]);

    return {
        addShot,
        updateShot,
        deleteShot,
        reorderShots,
        moveShotCrossScene,
        duplicateShot
    };
}
