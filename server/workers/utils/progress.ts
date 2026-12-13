import { getIo } from '../../socket/index.js';

/**
 * Emits real-time job progress to the specific user's Socket.IO room
 */
export const emitJobProgress = (userId: any, jobData: any) => {
    try {
        const io = getIo();
        if (!io || !userId) return;

        const payload = {
            jobId: jobData.jobId,
            queueName: jobData.queueName,
            status: jobData.status || 'processing',
            progress: Number(jobData.progress || 0),
            stage: jobData.stage || '',
            message: jobData.message || '',
            resultUrl: jobData.resultUrl || null,
            timestamp: new Date().toISOString()
        };

        io.to(userId).emit('job:progress', payload);
    } catch (err: any) {
        console.warn('[ProgressEmitter] Error emitting job progress:', err.message);
    }
};

export const emitJobCompleted = (userId: any, jobData: any) => {
    try {
        const io = getIo();
        if (!io || !userId) return;

        io.to(userId).emit('job:completed', {
            jobId: jobData.jobId,
            queueName: jobData.queueName,
            status: 'completed',
            progress: 100,
            result: jobData.result || {},
            timestamp: new Date().toISOString()
        });
    } catch (err: any) {
        console.warn('[ProgressEmitter] Error emitting job completed:', err.message);
    }
};

export const emitJobFailed = (userId: any, jobData: any) => {
    try {
        const io = getIo();
        if (!io || !userId) return;

        io.to(userId).emit('job:failed', {
            jobId: jobData.jobId,
            queueName: jobData.queueName,
            status: 'failed',
            error: jobData.error || 'Job processing failed',
            timestamp: new Date().toISOString()
        });
    } catch (err: any) {
        console.warn('[ProgressEmitter] Error emitting job failed:', err.message);
    }
};
