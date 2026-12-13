/**
 * Usage Service
 * Handles usage tracking and analytics data fetching
 */

import apiClient from './apiClient';

function extractApiError(error: unknown): string {
    const err = error as { response?: { data?: { error?: string } }; message?: string };
    return err?.response?.data?.error || err?.message || 'Unknown error';
}

/**
 * Get user's plan, credit, and pay-as-you-go usage summary
 */
export async function getUsageSummary() {
    try {
        const response = await apiClient.get('/usage/summary');
        return response.data;
    } catch (error) {
        console.error('Get usage summary error:', error);
        return { success: false, error: extractApiError(error) };
    }
}
/**
 * Get user's usage statistics breakdown
 */
export async function getUsageStats() {
    try {
        const response = await apiClient.get('/usage/stats');
        return response.data;
    } catch (error) {
        console.error('Get usage stats error:', error);
        return { success: false, error: extractApiError(error) };
    }
}

/**
 * Get daily usage
 */
export async function getDailyUsage() {
    try {
        const response = await apiClient.get('/usage/daily');
        return response.data;
    } catch (error) {
        console.error('Get daily usage error:', error);
        return { success: false, error: extractApiError(error) };
    }
}

/**
 * Get detailed usage logs
 */
export async function getUsageLogs(limit = 20) {
    try {
        const response = await apiClient.get(`/usage/logs`, { params: { limit } });
        return response.data;
    } catch (error) {
        console.error('Get usage logs error:', error);
        return { success: false, error: extractApiError(error) };
    }
}

/**
 * Get available models for user
 */
export async function getAvailableModels() {
    try {
        const response = await apiClient.get('/billing/models');
        return response.data;
    } catch (error) {
        console.error('Get models error:', error);
        return { success: false, error: extractApiError(error) };
    }
}

export default {
    getUsageSummary,
    getUsageStats,
    getDailyUsage,
    getUsageLogs,
    getAvailableModels
};


