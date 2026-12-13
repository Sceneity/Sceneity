import { useCallback } from 'react';
import { useEditorStore } from '../store/editorStore';
import { normalizeImageUrl } from '../../utils/imageUrl';
import {
  adjustImage,
  autoAdjustImage,
  colorBackgroundImage,
  colorizeImage,
  editImage,
  expandImage,
  faceEnhanceImage,
  inpaintImage,
  precisionEditImage,
  relightImage,
  rememberProject,
  removeBackground,
  segmentImage,
  saveProject,
  styleTransferImage,
  upscaleImage,
} from '../services/imageEditorService';

export const getAIImageOrThrow = (response: any, fallbackMessage: any) => {
  if (!response?.success) {
    throw new Error(response?.error || response?.message || fallbackMessage);
  }

  const imageUrl = response.image || response.image_url || response.url || response.output?.[0];

  if (!imageUrl) {
    throw new Error(`${fallbackMessage}: no image returned.`);
  }

  return normalizeImageUrl(imageUrl);
};

export function useImageEditorActions({ setRecentProjects, invalidateCredits, maskCanvasRef }: any) {
  const image = useEditorStore((state) => state.image);
  const instruction = useEditorStore((state) => state.instruction);
  const setInstruction = useEditorStore((state) => state.setInstruction);
  const precisionPrompt = useEditorStore((state) => state.precisionPrompt);
  const precisionStrength = useEditorStore((state) => state.precisionStrength);
  const setPrecisionPrompt = useEditorStore((state) => state.setPrecisionPrompt);
  const upscaleScale = useEditorStore((state) => state.upscaleScale);
  const creativity = useEditorStore((state) => state.creativity);
  const resemblance = useEditorStore((state) => state.resemblance);
  const upscalePrompt = useEditorStore((state) => state.upscalePrompt);
  const upscaleEngine = useEditorStore((state) => state.upscaleEngine);
  const hdrStrength = useEditorStore((state) => state.hdrStrength);
  const fractality = useEditorStore((state) => state.fractality);
  const relightAngle = useEditorStore((state) => state.relightAngle);
  const relightPreset = useEditorStore((state) => state.relightPreset);
  const relightIntensity = useEditorStore((state) => state.relightIntensity);
  const relightColor = useEditorStore((state) => state.relightColor);
  const relightPrompt = useEditorStore((state) => state.relightPrompt);
  const adjustments = useEditorStore((state) => state.adjustments);
  const setAdjustments = useEditorStore((state) => state.setAdjustments);
  const expandPrompt = useEditorStore((state) => state.expandPrompt);
  const expandPadding = useEditorStore((state) => state.expandPadding);
  const stylePrompt = useEditorStore((state) => state.stylePrompt);
  const styleStrength = useEditorStore((state) => state.styleStrength);
  const selectedStylePreset = useEditorStore((state) => state.selectedStylePreset);
  const bgPrompt = useEditorStore((state) => state.bgPrompt);
  const bgColor = useEditorStore((state) => state.bgColor);
  const loading = useEditorStore((state) => state.loading);
  const aiAction = useEditorStore((state) => state.aiAction);
  const setLoading = useEditorStore((state) => state.setLoading);
  const setAiAction = useEditorStore((state) => state.setAiAction);
  const setError = useEditorStore((state) => state.setError);
  const pushImage = useEditorStore((state) => state.pushImage);

  const persistResult = useCallback(async (nextImage: any) => {
    pushImage(nextImage);
    if (setRecentProjects) {
      rememberProject(nextImage).then(setRecentProjects).catch(console.error);
    }
    saveProject(nextImage).catch((err) => {
      console.error('Failed to save image editor project:', err);
    });
    if (invalidateCredits) {
      invalidateCredits();
    }
  }, [pushImage, setRecentProjects, invalidateCredits]);

  // 1. Natural Language Edit
  const applyEdit = useCallback(async () => {
    const trimmedInstruction = instruction.trim();
    if (!image || !trimmedInstruction || loading || aiAction) return;

    setAiAction('edit');
    setLoading(true);
    setError('');

    try {
      const response = await editImage({
        instruction: trimmedInstruction,
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Image edit failed.');
      const nextImage = {
        ...image,
        id: `edit-${Date.now()}`,
        title: trimmedInstruction,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
      setInstruction('');
    } catch (error: any) {
      console.error('Edit error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image edit failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, instruction, loading, aiAction, setAiAction, setLoading, setError, persistResult, setInstruction]);

  // 2. Precision Slider Edit
  const applyPrecisionEdit = useCallback(async () => {
    const trimmedInstruction = precisionPrompt.trim();
    if (!image || !trimmedInstruction || loading || aiAction) return;

    setAiAction('precision');
    setLoading(true);
    setError('');

    try {
      const strengthValue = Number(precisionStrength) / 100;
      const normalizedStrength = Math.max(0, Math.min(1, Number.isFinite(strengthValue) ? strengthValue : 0.5));

      const response = await precisionEditImage({
        image: { url: image.src },
        prompt: trimmedInstruction,
        strength: normalizedStrength,
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Precision edit failed.');
      const nextImage = {
        ...image,
        id: `precision-${Date.now()}`,
        title: trimmedInstruction,
        src: outputUrl,
        createdAt: new Date().toISOString(),
        precision: {
          prompt: trimmedInstruction,
          strength: response.precision?.strength ?? normalizedStrength,
          provider: response.precision?.provider || response.provider || 'fal',
          appliedAt: new Date().toISOString(),
        },
      };

      await persistResult(nextImage);
      setPrecisionPrompt('');
    } catch (error: any) {
      console.error('Precision edit error:', error);
      setError(error?.response?.data?.error || error?.message || 'Precision edit failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, precisionPrompt, precisionStrength, loading, aiAction, setAiAction, setLoading, setError, persistResult, setPrecisionPrompt]);

  // 3. Magnific Upscale (2x / 4x / 8x)
  const applyUpscale = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('upscale');
    setLoading(true);
    setError('');

    try {
      const scaleNum = Number(upscaleScale) || 2;
      const response = await upscaleImage({
        image: { url: image.src },
        scale: scaleNum,
        prompt: upscalePrompt?.trim() || '',
        creativity: Number(creativity) || 40,
        resemblance: Number(resemblance) || 80,
        engine: upscaleEngine || 'automatic',
        hdr: Number(hdrStrength) || 0,
        fractality: Number(fractality) || 50,
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Image upscale failed.');
      const nextImage = {
        ...image,
        id: `upscale-${Date.now()}`,
        title: `${image.title || 'Image'} ${scaleNum}x (${upscaleEngine})`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
        upscaleScale: scaleNum,
        upscaleEngine,
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Upscale error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image upscale failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, upscaleScale, upscalePrompt, creativity, resemblance, upscaleEngine, hdrStrength, fractality, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 3b. Magnific Relight Studio
  const applyRelight = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('relight');
    setLoading(true);
    setError('');

    try {
      const response = await relightImage({
        image: { url: image.src },
        angle: Number(relightAngle) || 45,
        preset: relightPreset || 'golden_hour',
        intensity: Number(relightIntensity) || 70,
        color: relightColor || '#ffa94d',
        prompt: relightPrompt?.trim() || '',
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Image relighting failed.');
      const nextImage = {
        ...image,
        id: `relight-${Date.now()}`,
        title: `${image.title || 'Image'} relit (${relightPreset})`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
        relight: {
          angle: relightAngle,
          preset: relightPreset,
          intensity: relightIntensity,
          color: relightColor,
        },
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Relight error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image relighting failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, relightAngle, relightPreset, relightIntensity, relightColor, relightPrompt, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 4. Outpaint Expand
  const applyExpand = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('expand');
    setLoading(true);
    setError('');

    try {
      const response = await expandImage({
        image: { url: image.src },
        prompt: expandPrompt?.trim() || '',
        provider: 'fal',
        ...expandPadding,
      });

      const outputUrl = getAIImageOrThrow(response, 'Image expansion failed.');
      const nextImage = {
        ...image,
        id: `expand-${Date.now()}`,
        title: `${image.title || 'Image'} expanded`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
        expand: {
          prompt: expandPrompt,
          padding: expandPadding,
        },
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Expand error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image expansion failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, expandPrompt, expandPadding, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 5. Inpaint & Magic Object Eraser
  const applyInpaint = useCallback(async (customInstruction: any) => {
    const activeInstruction = String(customInstruction || instruction || '').trim();
    if (!image || !maskCanvasRef?.current || !activeInstruction || loading || aiAction) return;

    setAiAction('inpaint');
    setLoading(true);
    setError('');

    try {
      const maskCanvas = maskCanvasRef.current;
      const maskDataUrl = maskCanvas.toDataURL('image/png');

      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = maskCanvas.width;
      tempCanvas.height = maskCanvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) return;

      tempCtx.fillStyle = 'black';
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

      const maskImg = new Image();
      await new Promise((res, rej) => {
        maskImg.onload = res;
        maskImg.onerror = rej;
        maskImg.src = maskDataUrl;
      });

      tempCtx.globalCompositeOperation = 'source-over';
      tempCtx.drawImage(maskImg, 0, 0);

      const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        if ((data[i + 3] ?? 0) > 15) {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = 255;
        } else {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 255;
        }
      }
      tempCtx.putImageData(imgData, 0, 0);
      const binaryMaskUrl = tempCanvas.toDataURL('image/png');

      const response = await inpaintImage({
        image: { url: image.src },
        mask: { url: binaryMaskUrl },
        instruction: activeInstruction,
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Image inpaint/erase failed.');
      const nextImage = {
        ...image,
        id: `inpaint-${Date.now()}`,
        title: activeInstruction,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
      setInstruction('');

      // Clear mask strokes
      if (maskCanvasRef.current) {
        const ctx = maskCanvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
      }
    } catch (error: any) {
      console.error('Inpaint error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image inpaint/erase failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, instruction, maskCanvasRef, loading, aiAction, setAiAction, setLoading, setError, persistResult, setInstruction]);

  // 6. Pro Color Adjustments
  const applyAdjust = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('adjust');
    setLoading(true);
    setError('');

    try {
      const response = await adjustImage({
        image: { url: image.src },
        adjustments,
      });

      const outputUrl = getAIImageOrThrow(response, 'Image adjustment failed.');
      const nextImage = {
        ...image,
        id: `adjust-${Date.now()}`,
        title: `${image.title || 'Image'} adjusted`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Adjustment error:', error);
      setError(error?.response?.data?.error || error?.message || 'Image adjustment failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, adjustments, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 7. AI Auto Enhance
  const applyAutoAdjust = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('auto-adjust');
    setLoading(true);
    setError('');

    try {
      const response = await autoAdjustImage({
        image: { url: image.src },
      });

      if (!response?.success || !response.adjustments) {
        throw new Error(response?.error || 'Auto adjust failed to analyze image');
      }

      setAdjustments(response.adjustments);
      const appliedResponse = await adjustImage({
        image: { url: image.src },
        adjustments: response.adjustments,
      });

      const outputUrl = getAIImageOrThrow(appliedResponse, 'Applying auto adjustments failed.');
      const nextImage = {
        ...image,
        id: `auto-adjust-${Date.now()}`,
        title: `${image.title || 'Image'} auto enhanced`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Auto adjust error:', error);
      setError(error?.response?.data?.error || error?.message || 'Auto adjust failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError, setAdjustments, persistResult]);

  // 8. Remove Background Cutout
  const removeImageBackground = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('remove-bg');
    setLoading(true);
    setError('');

    try {
      const response = await removeBackground({
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Background removal failed.');
      const nextImage = {
        ...image,
        id: `remove-background-${Date.now()}`,
        title: `${image.title || 'Image'} background removed`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Remove background error:', error);
      setError(error?.response?.data?.error || error?.message || 'Background removal failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 9. Face Restoration
  const applyFaceEnhance = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('face-enhance');
    setLoading(true);
    setError('');

    try {
      const response = await faceEnhanceImage({
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Face enhancement failed.');
      const nextImage = {
        ...image,
        id: `face-enhance-${Date.now()}`,
        title: `${image.title || 'Image'} face enhanced`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Face enhance error:', error);
      setError(error?.response?.data?.error || error?.message || 'Face enhancement failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 10. Photo Colorization
  const applyColorize = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('colorize');
    setLoading(true);
    setError('');

    try {
      const response = await colorizeImage({
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Colorization failed.');
      const nextImage = {
        ...image,
        id: `colorize-${Date.now()}`,
        title: `${image.title || 'Image'} colorized`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Colorize error:', error);
      setError(error?.response?.data?.error || error?.message || 'Colorization failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 11. AI Style Transfer
  const applyStyleTransfer = useCallback(async () => {
    if (!image || !stylePrompt.trim() || loading || aiAction) return;

    setAiAction('style-transfer');
    setLoading(true);
    setError('');

    try {
      const strengthValue = Number(styleStrength) / 100;
      const normalizedStrength = Math.max(0.1, Math.min(1, Number.isFinite(strengthValue) ? strengthValue : 0.75));

      const response = await styleTransferImage({
        image: { url: image.src },
        prompt: stylePrompt.trim(),
        strength: normalizedStrength,
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Style transfer failed.');
      const nextImage = {
        ...image,
        id: `style-${Date.now()}`,
        title: `${image.title || 'Image'} (${selectedStylePreset})`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Style transfer error:', error);
      setError(error?.response?.data?.error || error?.message || 'Style transfer failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, stylePrompt, styleStrength, selectedStylePreset, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 12. AI Scene Replacer
  const applyReplaceBackground = useCallback(async () => {
    if (!image || !bgPrompt.trim() || loading || aiAction) return;

    setAiAction('replace-bg');
    setLoading(true);
    setError('');

    try {
      const response = await editImage({
        instruction: `seamlessly replace the background with: ${bgPrompt.trim()}, maintaining the exact foreground subject with realistic contact shadows and lighting integration`,
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Background replacement failed.');
      const nextImage = {
        ...image,
        id: `bg-replace-${Date.now()}`,
        title: `${image.title || 'Image'} in ${bgPrompt.slice(0, 20)}`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Replace background error:', error);
      setError(error?.response?.data?.error || error?.message || 'Background replacement failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, bgPrompt, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 13. Solid Studio Backdrop (Server-Side Sharp Compositing — Zero CORS Issues!)
  const applyColorBackground = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('color-bg');
    setLoading(true);
    setError('');

    try {
      const response = await colorBackgroundImage({
        image: { url: image.src },
        color: bgColor,
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Color backdrop failed.');
      const nextImage = {
        ...image,
        id: `bg-color-${Date.now()}`,
        title: `${image.title || 'Image'} ${bgColor} backdrop`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Color backdrop error:', error);
      setError(error?.response?.data?.error || error?.message || 'Color backdrop failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, bgColor, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 14. Bokeh Blur
  const applyBlurBackground = useCallback(async () => {
    if (!image || loading || aiAction) return;

    setAiAction('blur-bg');
    setLoading(true);
    setError('');

    try {
      const response = await editImage({
        instruction: 'add a shallow depth of field with heavy cinematic bokeh blur on the background, keeping the foreground subject razor sharp',
        image: { url: image.src },
        provider: 'fal',
      });

      const outputUrl = getAIImageOrThrow(response, 'Bokeh blur failed.');
      const nextImage = {
        ...image,
        id: `bg-blur-${Date.now()}`,
        title: `${image.title || 'Image'} bokeh blur`,
        src: outputUrl,
        createdAt: new Date().toISOString(),
      };

      await persistResult(nextImage);
    } catch (error: any) {
      console.error('Bokeh blur error:', error);
      setError(error?.response?.data?.error || error?.message || 'Bokeh blur failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError, persistResult]);

  // 15. Semantic Subject Masking (SAM 2 / SAM 3 / EVF-SAM)
  const applySegmentSubject = useCallback(async ({ target = 'face', prompt = '', points = null, mode = 'replace', color = null }) => {
    if (!image || loading || aiAction) return;

    setAiAction('segment');
    setLoading(true);
    setError('');

    try {
      const response = await segmentImage({
        image: { url: image.src },
        target,
        prompt,
        points,
        provider: 'fal',
      });

      if (!response?.success || !response?.mask) {
        throw new Error(response?.error || 'Segmentation failed to produce a mask.');
      }

      window.dispatchEvent(new CustomEvent('image-editor-apply-mask', {
        detail: {
          maskDataUrl: response.mask,
          mode: mode || 'replace',
          target,
          color,
        }
      }));
    } catch (error: any) {
      console.error('Segment error:', error);
      setError(error?.response?.data?.error || error?.message || 'Subject segmentation failed.');
    } finally {
      setAiAction(null);
      setLoading(false);
    }
  }, [image, loading, aiAction, setAiAction, setLoading, setError]);

  return {
    applyEdit,
    applyPrecisionEdit,
    applyUpscale,
    applyRelight,
    applyExpand,
    applyInpaint,
    applyAdjust,
    applyAutoAdjust,
    removeImageBackground,
    applyFaceEnhance,
    applyColorize,
    applyStyleTransfer,
    applyReplaceBackground,
    applyColorBackground,
    applyBlurBackground,
    applySegmentSubject,
  };
}
