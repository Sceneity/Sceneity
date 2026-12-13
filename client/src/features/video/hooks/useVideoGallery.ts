import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../../services/apiClient';

export const useVideoGalleryQuery = () => {
    return useQuery({
        queryKey: ['video-gallery'],
        queryFn: async () => {
            const res = await apiClient.get('/video/history', { params: { limit: 50 } });
            return res.data.success ? res.data.videos || [] : [];
        }
    });
};

export const useVideoGalleryMutations = () => {
    const queryClient = useQueryClient();

    const favoriteMutation = useMutation({
        mutationFn: async (id) => {
            const res = await apiClient.patch(`/video/${id}/favorite`);
            return res.data;
        },
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['video-gallery'] });
            const previousGallery = queryClient.getQueryData(['video-gallery']);
            if (previousGallery) {
                queryClient.setQueryData(['video-gallery'], (old: any) => 
                    old.map( (vid: any) => vid.id === id ? { ...vid, is_favorite: !vid.is_favorite } : vid)
                );
            }
            return { previousGallery };
        },
        onError: (err, id, context) => {
            if (context?.previousGallery) {
                queryClient.setQueryData(['video-gallery'], context.previousGallery);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['video-gallery'] });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            const res = await apiClient.delete(`/video/${id}`);
            return res.data;
        },
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['video-gallery'] });
            const previousGallery = queryClient.getQueryData(['video-gallery']);
            if (previousGallery) {
                queryClient.setQueryData(['video-gallery'], (old: any) => old.filter( (vid: any) => vid.id !== id));
            }
            return { previousGallery };
        },
        onError: (err, id, context) => {
            if (context?.previousGallery) {
                queryClient.setQueryData(['video-gallery'], context.previousGallery);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['video-gallery'] });
        }
    });

    return { 
        handleFavorite: favoriteMutation.mutate, 
        handleDeleteVideo: deleteMutation.mutate 
    };
};
