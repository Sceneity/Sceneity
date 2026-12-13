import axios from 'axios';
import { getAuthToken } from '../../../../services/authStorage';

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

const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export interface EditImageWithFalParams {
  imageBlob: Blob | null | undefined;
  maskBlob: Blob | null | undefined;
  prompt: string;
  quality?: string;
}

export async function editImageWithFal({
  imageBlob,
  maskBlob,
  prompt,
  quality = 'premium',
}: EditImageWithFalParams) {
  if (!imageBlob) {
    throw new Error('Original image is missing');
  }

  if (!maskBlob) {
    throw new Error('Mask is missing');
  }

  const formData = new FormData();

  formData.append(
    'image',
    imageBlob,
    'source-image.png',
  );

  formData.append(
    'mask',
    maskBlob,
    'edit-mask.png',
  );

  formData.append('prompt', prompt);
  formData.append('quality', quality);

  const token = getAuthToken();

  const response = await axios.post(
    `${API_URL}/image/fal/edit`,
    formData,
    {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
      },
      timeout: 180_000,
    },
  );

  return response.data.data;
}
