import { useState, useCallback } from 'react';
import storyboardApi from '../api/storyboardApi';
import { toast } from 'react-toastify';

export function useGeneration({ refetch }: any) {
    const [activeJobs, setActiveJobs] = useState<Record<string, any>>({});
    const [isGenerating, setIsGenerating] = useState(false);

    const pollJob = useCallback(async (jobId: any, shotId: any) => {
        let attempts = 0;
        const maxAttempts = 60; // 60 * 2s = 120s max poll

        const interval = setInterval(async () => {
            attempts++;
            try {
                const res = await storyboardApi.getGenerationJob(jobId);
                const job = res.data;

                setActiveJobs((prev) => ({ ...prev, [jobId]: job }));

                if (job.status === 'COMPLETED') {
                    clearInterval(interval);
                    setIsGenerating(false);
                    toast.success(`Shot generation completed!`);
                    refetch?.();
                } else if (job.status === 'FAILED' || job.status === 'CANCELLED') {
                    clearInterval(interval);
                    setIsGenerating(false);
                    toast.error(`Generation ${job.status.toLowerCase()}: ${job.error || 'Check server logs'}`);
                    refetch?.();
                }

                if (attempts >= maxAttempts) {
                    clearInterval(interval);
                    setIsGenerating(false);
                }
            } catch (err) {
                console.warn('Poll error:', err);
            }
        }, 2000);
    }, [refetch]);

    const generateShot = useCallback(async (shotId: any, type = 'image', options = {}) => {
        try {
            setIsGenerating(true);
            const res = await storyboardApi.generateShot(shotId, { type, ...options });
            const { jobId, status } = res.data;

            setActiveJobs((prev) => ({ ...prev, [jobId]: { id: jobId, status, shotId, type } }));
            toast.info(`Queued ${type} generation...`);

            // Start polling asynchronously
            pollJob(jobId, shotId);
            return jobId;
        } catch (err: any) {
            setIsGenerating(false);
            console.error('Failed to trigger generation:', err);
            const msg = err.response?.data?.error || err.message || 'Generation failed';
            toast.error(msg);
            throw err;
        }
    }, [pollJob]);

    const cancelJob = useCallback(async (jobId: any) => {
        try {
            await storyboardApi.cancelGenerationJob(jobId);
            toast.info('Generation cancelled');
            setActiveJobs((prev) => {
                const copy = { ...prev };
                if (copy[jobId]) copy[jobId].status = 'CANCELLED';
                return copy;
            });
            setIsGenerating(false);
        } catch (err) {
            console.error('Failed to cancel job:', err);
            toast.error('Failed to cancel job');
        }
    }, []);

    return {
        generateShot,
        cancelJob,
        activeJobs,
        isGenerating
    };
}
