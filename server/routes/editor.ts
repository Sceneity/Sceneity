import express from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import { handleImageAction, getImageHistory } from '../features/image-editor/controller.js';
import videoTimelineService from '../features/video-editor/timeline.js';
import audioMixingService from '../features/audio-editor/mixing.js';

const router = express.Router();

// ── Image Editor Actions & History ──
router.post('/image/action', authenticateToken, handleImageAction);
router.get('/image/history/:assetId', authenticateToken, getImageHistory);

// ── Video Editor Timeline Actions ──
router.post('/video/action', authenticateToken, async (req: any, res: any) => {
    try {
        const { action, title, options, storyboardId, projectId } = req.body;
        const userId = req.user?.id;

        if (action === 'create_project') {
            const result = await videoTimelineService.createProject(userId, title, options);
            return res.json(result);
        }

        if (action === 'storyboard_to_timeline') {
            if (!storyboardId) return res.status(400).json({ success: false, error: 'storyboardId is required' });
            const result = await videoTimelineService.convertStoryboardToTimeline(userId, storyboardId);
            return res.json(result);
        }

        if (action === 'get_timeline') {
            const result = await videoTimelineService.getProjectTimeline(projectId, userId);
            return res.json(result);
        }

        return res.status(400).json({ success: false, error: `Unknown video editor action: ${action}` });
    } catch (error: any) {
        console.error('Video editor action error:', error);
        return res.status(500).json({ success: false, error: error.message || 'Video editor action failed' });
    }
});

router.get('/video/timeline/:projectId', authenticateToken, async (req: any, res: any) => {
    try {
        const result = await videoTimelineService.getProjectTimeline(req.params.projectId, req.user?.id);
        return res.json(result);
    } catch (error: any) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

// ── Audio Editor Mixing Actions ──
router.post('/audio/action', authenticateToken, async (req: any, res: any) => {
    try {
        const { action, projectId, trackId, updates } = req.body;
        if (action === 'update_track') {
            const result = await audioMixingService.updateTrackMixing(trackId, updates);
            return res.json({ success: true, track: result });
        }
        if (action === 'get_tracks') {
            const tracks = await audioMixingService.getOrCreateProjectTracks(projectId);
            return res.json({ success: true, tracks });
        }
        return res.status(400).json({ success: false, error: `Unknown audio action: ${action}` });
    } catch (error: any) {
        console.error('Audio editor action error:', error);
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/audio/tracks/:projectId', authenticateToken, async (req: any, res: any) => {
    try {
        const tracks = await audioMixingService.getOrCreateProjectTracks(req.params.projectId);
        return res.json({ success: true, tracks });
    } catch (error: any) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

export default router;
