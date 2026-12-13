import multer from 'multer';
import { providers } from '../../providers/router.js';

export const FAL_IMAGE_MODELS = {
  generativeFill: {
    premium: 'fal-ai/flux-pro/v1/fill',
    standard: 'fal-ai/qwen-image-edit/inpaint',
  },

  objectRemoval: {
    standard: 'fal-ai/image-editing/object-removal',
  },

  aiSelection: {
    standard: 'fal-ai/evf-sam',
  },
};

const storage = multer.memoryStorage();
export const uploadFalEdit = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'mask', maxCount: 1 },
]);

/**
 * Handle masked editing via Fal.ai using the FalProvider class
 * Route: POST /api/image/fal/edit
 */
export const handleFalEdit = async (req: any, res: any) => {
  try {
    const files = req.files || {};
    const imageFile = files['image']?.[0];
    const maskFile = files['mask']?.[0];
    const { prompt, quality = 'premium' } = req.body;

    if (!imageFile) {
      return res.status(400).json({ success: false, error: 'Original image is missing' });
    }

    if (!maskFile) {
      return res.status(400).json({ success: false, error: 'Mask is missing' });
    }

    const falProvider = providers.fal;
    if (!falProvider?.apiKey) {
      return res.status(500).json({ success: false, error: 'Fal.ai API key is not configured on the server' });
    }

    const imageBase64 = `data:${imageFile.mimetype || 'image/png'};base64,${imageFile.buffer.toString('base64')}`;
    const maskBase64 = `data:${maskFile.mimetype || 'image/png'};base64,${maskFile.buffer.toString('base64')}`;

    const modelId = quality === 'premium'
      ? FAL_IMAGE_MODELS.generativeFill.premium
      : FAL_IMAGE_MODELS.generativeFill.standard;

    const imageUrl = await falProvider.inpaintImage(
      imageBase64,
      maskBase64,
      prompt || 'Edit image according to mask',
      { modelId }
    );

    return res.status(200).json({
      success: true,
      data: {
        image: imageUrl,
        model: modelId,
      },
    });
  } catch (err: any) {
    console.error('[FalController] Edit failed:', err.message);
    return res.status(500).json({
      success: false,
      error: err.message || 'Fal.ai masked editing failed',
    });
  }
};

/**
 * Handle Webhook output from fal.ai
 * Route: POST /api/image/fal/webhook
 */
export const handleFalWebhook = async (req: any, res: any) => {
  try {
    return res.status(200).json({ success: true, received: true });
  } catch (err: any) {
    console.error('[FalController] Webhook error:', err.message);
    return res.status(500).json({ success: false });
  }
};
