import imageEditorService from './service.js';

export async function handleImageAction(req: any, res: any) {
    try {
        const { assetId, projectId, action, prompt, maskUrl, sourceImageUrl, quality, parameters } = req.body;
        if (!action) {
            return res.status(400).json({ success: false, error: 'Action is required' });
        }

        const result = await imageEditorService.executeAction({
            user: req.user,
            assetId,
            projectId,
            action,
            prompt,
            maskUrl,
            sourceImageUrl,
            quality: quality || 'high',
            parameters: parameters || {}
        });

        return res.json(result);
    } catch (error: any) {
        console.error('Image editor action error:', error);
        return res.status(error.status || 500).json({
            success: false,
            error: error.message || 'Image editor action failed'
        });
    }
}

export async function getImageHistory(req: any, res: any) {
    try {
        const { assetId } = req.params;
        if (!assetId) {
            return res.status(400).json({ success: false, error: 'assetId is required' });
        }

        const result = await imageEditorService.getAssetHistory(assetId, req.user?.id);
        return res.json(result);
    } catch (error: any) {
        console.error('Get image history error:', error);
        return res.status(500).json({
            success: false,
            error: error.message || 'Failed to retrieve image history'
        });
    }
}

export default {
    handleImageAction,
    getImageHistory
};
