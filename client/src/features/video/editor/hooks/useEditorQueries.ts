import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loadProject, fetchAssets, getExportProgress, saveProject } from '../services/editorApi';

export const useEditorProjectQuery = (projectId: any) => {
    return useQuery({
        queryKey: ['editor-project', projectId],
        queryFn: async () => {
            const [project, assets] = await Promise.all([
                loadProject(projectId),
                fetchAssets(projectId).catch(() => []) // fallback
            ]);
            return { project, assets };
        },
        enabled: !!projectId,
        staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    });
};

export const useExportProgressQuery = (jobId: any) => {
    return useQuery({
        queryKey: ['export-progress', jobId],
        queryFn: () => getExportProgress(jobId),
        enabled: !!jobId,
        refetchInterval: (query) => (query.state.data === 100 || !query.state.data ? false : 1000), // Poll every 1s until complete
    });
};

export const useSaveProjectMutation = () => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (project) => saveProject(project),
        onSuccess: (savedProject) => {
            // Invalidate the cache for this specific project to keep it fresh
            queryClient.invalidateQueries({ queryKey: ['editor-project', savedProject.id || 'local-draft'] });
        }
    });
};
