import { useCallback } from 'react';
import apiClient from '../../../services/apiClient';
import { useImageStore } from './useImageStore';

const MAX_REFERENCE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_REFERENCE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const useReferences = () => {
    const openReferencePicker = useCallback(() => {
        const { setReferenceError, setIsReferencePickerOpen } = useImageStore.getState();
        setReferenceError(null);
        setIsReferencePickerOpen(true);
    }, []);

    const closeReferencePicker = useCallback(() => {
        const { isUploadingReference, setIsReferencePickerOpen } = useImageStore.getState();
        if (!isUploadingReference) {
            setIsReferencePickerOpen(false);
        }
    }, []);

    const selectStylePreset = useCallback((preset: any) => {
        if (!preset) return;
        const { setStyleReference, setIsReferencePickerOpen, styleReference } = useImageStore.getState();
        const currentStrength = typeof styleReference?.strength === 'number' ? styleReference.strength : 0.75;

        const targetUrl = preset.referenceUrl || preset.thumbnail || preset.image;
        const targetThumbnail = preset.thumbnail || preset.image || preset.referenceUrl;

        setStyleReference({
            id: preset.id || `preset-${Date.now()}`,
            type: 'preset',
            presetId: preset.id,
            url: targetUrl,
            thumbnail: targetThumbnail,
            image: targetUrl, // backward compatibility
            name: preset.name || 'Style Preset',
            category: preset.category || 'Preset',
            description: preset.description || '',
            strength: currentStrength,
            status: 'ready'
        });

        setIsReferencePickerOpen(false);
    }, []);

    const setStyleStrength = useCallback((strength: any) => {
        const { styleReference, setStyleReference } = useImageStore.getState();
        if (!styleReference) return;
        const numeric = Math.max(0.1, Math.min(1.0, Number(strength) || 0.75));
        setStyleReference({
            ...styleReference,
            strength: Number(numeric.toFixed(2))
        });
    }, []);

    const removeStyleReference = useCallback(() => {
        const { clearStyleReference } = useImageStore.getState();
        clearStyleReference();
    }, []);

    const uploadFile = useCallback(async (file: any) => {
        if (!file) return null;

        const {
            setStyleReference,
            setIsReferencePickerOpen,
            setIsUploadingReference,
            setReferenceUploadProgress,
            setUploadingImagePreview,
            setReferenceError,
            styleReference
        } = useImageStore.getState();

        if (!ALLOWED_REFERENCE_TYPES.has(file.type)) {
            setReferenceError('Please upload a valid JPG, PNG, or WebP image.');
            return null;
        }

        if (file.size > MAX_REFERENCE_BYTES) {
            setReferenceError('Reference images must be 10 MB or smaller.');
            return null;
        }

        const objectUrl = URL.createObjectURL(file);
        setUploadingImagePreview(objectUrl);
        setIsUploadingReference(true);
        setReferenceUploadProgress(0);
        setReferenceError(null);

        const formData = new FormData();
        formData.append('file', file);

        const currentStrength = typeof styleReference?.strength === 'number' ? styleReference.strength : 0.75;

        try {
            const response = await apiClient.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                        setReferenceUploadProgress(percent);
                    }
                }
            });

            const uploadedUrl = response.data?.url;
            if (!uploadedUrl) {
                throw new Error('Upload succeeded but server did not return an image URL.');
            }

            const refObject = {
                id: response.data.filename || `upload-${Date.now()}`,
                type: 'upload',
                presetId: null,
                url: uploadedUrl,
                thumbnail: uploadedUrl,
                image: uploadedUrl, // backward compatibility
                name: file.name || 'Uploaded Reference',
                strength: currentStrength,
                status: 'ready'
            };

            setStyleReference(refObject);
            setIsReferencePickerOpen(false);
            return refObject;
        } catch (error: any) {
            console.error('[useReferences] File upload failed:', error);
            const message = error.response?.data?.error || error.message || 'Reference upload failed. Please try again.';
            setReferenceError(message);
            return null;
        } finally {
            setIsUploadingReference(false);
            setReferenceUploadProgress(0);
            setUploadingImagePreview(null);
            URL.revokeObjectURL(objectUrl);
        }
    }, []);

    const handleRefFileSelect = useCallback((event: any) => {
        const file = event.target.files?.[0];
        if (file) {
            uploadFile(file);
        }
        event.target.value = '';
    }, [uploadFile]);

    // Backward compatibility alias
    const selectStyleReference = useCallback((reference: any) => {
        if (reference?.presetId || reference?.category || reference?.referenceUrl) {
            selectStylePreset(reference);
        } else {
            const { setStyleReference, setIsReferencePickerOpen, styleReference } = useImageStore.getState();
            const currentStrength = typeof styleReference?.strength === 'number' ? styleReference.strength : 0.75;
            const targetUrl = reference.url || reference.image || reference.thumbnail;

            setStyleReference({
                id: reference.id || `ref-${Date.now()}`,
                type: reference.source === 'upload' ? 'upload' : 'preset',
                presetId: reference.presetId || reference.id || null,
                url: targetUrl,
                thumbnail: reference.thumbnail || reference.image || targetUrl,
                image: targetUrl,
                name: reference.name || 'Style reference',
                strength: currentStrength,
                status: 'ready'
            });
            setIsReferencePickerOpen(false);
        }
    }, [selectStylePreset]);

    return {
        openReferencePicker,
        closeReferencePicker,
        selectStylePreset,
        selectStyleReference,
        setStyleStrength,
        removeStyleReference,
        uploadFile,
        handleRefFileSelect
    };
};
