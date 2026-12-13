import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import { hasAuthSession } from '../services/authStorage';

// 1. Credits Query
export const useCreditsQuery = () => {
    const queryClient = useQueryClient();

    useEffect(() => {
        const handleCreditsChanged = () => {
            queryClient.invalidateQueries({ queryKey: ['credits'] });
            queryClient.invalidateQueries({ queryKey: ['billing-info'] });
        };
        window.addEventListener('credits:changed', handleCreditsChanged);
        return () => window.removeEventListener('credits:changed', handleCreditsChanged);
    }, [queryClient]);

    return useQuery({
        queryKey: ['credits'],
        queryFn: async () => {
            const res = await apiClient.get('/billing/credits');
            return res.data;
        },
        enabled: hasAuthSession(),
        retry: false,
        staleTime: 30 * 1000, // 30 seconds
    });
};

// 2. Billing Info Query
export const useBillingInfoQuery = () => {
    return useQuery({
        queryKey: ['billing-info'],
        queryFn: async () => {
            const res = await apiClient.get('/billing/info');
            return res.data;
        },
        enabled: hasAuthSession(),
        retry: false,
        staleTime: 60 * 1000, // 1 minute
    });
};

// 3. Chat History Query
export const useChatHistoryQuery = () => {
    return useQuery({
        queryKey: ['chat-history'],
        queryFn: async () => {
            try {
                const res = await apiClient.get('/chats');
                if (Array.isArray(res.data)) {
                    // Cache to local storage as fallback
                    localStorage.setItem('chat_history', JSON.stringify(res.data));
                    return res.data;
                }
                return [];
            } catch {
                // Fallback to local storage if network fails
                const raw = localStorage.getItem('chat_history');
                if (raw) return JSON.parse(raw);
                return [];
            }
        },
        staleTime: 30 * 1000, // 30 seconds
    });
};

// 4. Plans Query
export const usePlansQuery = () => {
    return useQuery({
        queryKey: ['plans'],
        queryFn: async () => {
            const res = await apiClient.get('/billing/pricing');
            return res.data;
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
};

// 5. Invalidation Helper Hook
export const useInvalidation = () => {
    const queryClient = useQueryClient();
    
    const invalidateCredits = () => {
        queryClient.invalidateQueries({ queryKey: ['credits'] });
    };

    const invalidateChatHistory = () => {
        queryClient.invalidateQueries({ queryKey: ['chat-history'] });
    };
    
    const invalidateGallery = () => {
        queryClient.invalidateQueries({ queryKey: ['user-gallery'] });
        queryClient.invalidateQueries({ queryKey: ['image-gallery'] });
        queryClient.invalidateQueries({ queryKey: ['video-gallery'] });
    };

    return { invalidateCredits, invalidateChatHistory, invalidateGallery };
};
