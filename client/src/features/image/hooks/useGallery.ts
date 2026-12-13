import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as imageService from '../services/imageService';

export const useGalleryQuery = (scope = 'all') => {
    return useQuery({
        queryKey: ['user-gallery', scope],
        queryFn: async () => {
            const data = await imageService.fetchGallery(scope);
            return data.success ? data.images || [] : [];
        },
        staleTime: 30000,
    });
};

export const useGalleryMutations = () => {
    const queryClient = useQueryClient();

    const favoriteMutation = useMutation({
        mutationFn: (id: string) => imageService.toggleFavorite(id),
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['user-gallery'] });
            const previousGalleries = queryClient.getQueriesData({ queryKey: ['user-gallery'] });
            
            queryClient.setQueriesData({ queryKey: ['user-gallery'] }, (old) => {
                if (!Array.isArray(old)) return old;
                return old.map(img => img.id === id ? { ...img, is_favorite: !img.is_favorite } : img);
            });

            return { previousGalleries };
        },
        onError: (err, id, context) => {
            if (context?.previousGalleries) {
                context.previousGalleries.forEach(([queryKey, data]) => {
                    queryClient.setQueryData(queryKey, data);
                });
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['user-gallery'] });
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => imageService.deleteImage(id),
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['user-gallery'] });
            const previousGalleries = queryClient.getQueriesData({ queryKey: ['user-gallery'] });

            queryClient.setQueriesData({ queryKey: ['user-gallery'] }, (old) => {
                if (!Array.isArray(old)) return old;
                return old.filter(img => String(img.id) !== String(id));
            });

            return { previousGalleries };
        },
        onError: (err, id, context) => {
            if (context?.previousGalleries) {
                context.previousGalleries.forEach(([queryKey, data]) => {
                    queryClient.setQueryData(queryKey, data);
                });
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['user-gallery'] });
        }
    });

    return { 
        handleFavorite: favoriteMutation.mutate,
        handleDeleteImage: deleteMutation.mutate
    };
};
