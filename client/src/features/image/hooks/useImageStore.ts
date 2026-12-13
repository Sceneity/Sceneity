import { create } from 'zustand';

export type ImageTab = 'design' | 'gallery' | string;

export interface ImageGeneratedMeta {
    id?: string;
    prompt?: string;
    negativePrompt?: string;
    style?: string;
    size?: string;
    quality?: string;
    seed?: string | number;
    provider?: string;
    model?: string;
    [key: string]: unknown;
}

export interface StyleReferenceItem {
    id?: string;
    url: string;
    name?: string;
    prompt?: string;
    [key: string]: unknown;
}

export interface RemixImageParams {
    prompt?: string;
    style?: string;
    size?: string;
    quality?: string;
    seed?: string | number | null;
    negativePrompt?: string;
}

export interface ImageStoreState {
    // Design State (Generation)
    prompt: string;
    negativePrompt: string;
    showNegative: boolean;
    selectedStyle: string;
    selectedCharacter: string;
    selectedElement: string;
    selectedColour: string;
    selectedEffect: string;
    selectedSize: string;
    selectedQuality: string;
    generatedImage: string | null;
    generatedMeta: ImageGeneratedMeta | null;
    isGenerating: boolean;
    designError: string | null;
    styleReference: StyleReferenceItem | null;
    isReferencePickerOpen: boolean;
    isUploadingReference: boolean;
    referenceUploadProgress: number;
    uploadingImagePreview: string | null;
    referenceError: string | null;
    promptStrength: number;
    activeTunes: string[];
    seed: string;
    batchCount: number;
    isAdvancedOpen: boolean;
    isEnhancingPrompt: boolean;
    activeTab: ImageTab;
    sidebarOpen: boolean;
    isDesktopSidebarOpen: boolean;

    // Actions
    setPrompt: (prompt: string) => void;
    setNegativePrompt: (negativePrompt: string) => void;
    setShowNegative: (showNegative: boolean) => void;
    setPromptStrength: (promptStrength: number) => void;
    setSeed: (seed: string) => void;
    setBatchCount: (batchCount: number) => void;
    setIsAdvancedOpen: (valOrFn: boolean | ((prev: boolean) => boolean)) => void;
    setIsEnhancingPrompt: (isEnhancingPrompt: boolean) => void;
    togglePromptModifier: (tag: string) => void;
    remixImage: (params: RemixImageParams) => void;
    toggleTune: (tuneItem: string) => void;
    clearTunes: () => void;
    setSelectedStyle: (selectedStyle: string) => void;
    setSelectedCharacter: (selectedCharacter: string) => void;
    setSelectedElement: (selectedElement: string) => void;
    setSelectedColour: (selectedColour: string) => void;
    setSelectedEffect: (selectedEffect: string) => void;
    setSelectedSize: (selectedSize: string) => void;
    setSelectedQuality: (selectedQuality: string) => void;
    setGeneratedImage: (generatedImage: string | null) => void;
    setGeneratedMeta: (generatedMeta: ImageGeneratedMeta | null) => void;
    setIsGenerating: (isGenerating: boolean) => void;
    setDesignError: (designError: string | null) => void;
    setStyleReference: (styleReference: StyleReferenceItem | null) => void;
    clearStyleReference: () => void;
    setIsReferencePickerOpen: (isReferencePickerOpen: boolean) => void;
    setIsUploadingReference: (isUploadingReference: boolean) => void;
    setReferenceUploadProgress: (referenceUploadProgress: number) => void;
    setUploadingImagePreview: (uploadingImagePreview: string | null) => void;
    setReferenceError: (referenceError: string | null) => void;
    setActiveTab: (activeTab: ImageTab) => void;
    setEditMode?: (editMode: boolean) => void;
    setSidebarOpen: (sidebarOpen: boolean) => void;
    setIsDesktopSidebarOpen: (valOrFn: boolean | ((prev: boolean) => boolean)) => void;
    resetDesign: () => void;
}

export const useImageStore = create<ImageStoreState>((set) => ({
    // Design State (Generation)
    prompt: '',
    negativePrompt: '',
    showNegative: false,
    selectedStyle: 'none',
    selectedCharacter: 'none',
    selectedElement: 'none',
    selectedColour: 'none',
    selectedEffect: 'none',
    selectedSize: '1:1',
    selectedQuality: '720p',
    generatedImage: null,
    generatedMeta: null,
    isGenerating: false,
    designError: null,
    styleReference: null,
    isReferencePickerOpen: false,
    isUploadingReference: false,
    referenceUploadProgress: 0,
    uploadingImagePreview: null,
    referenceError: null,
    promptStrength: 75,
    activeTunes: [],
    seed: '',
    batchCount: 1,
    isAdvancedOpen: false,
    isEnhancingPrompt: false,
    activeTab: 'design',
    sidebarOpen: false,
    isDesktopSidebarOpen: false,

    // Actions
    setPrompt: (prompt) => set({ prompt }),
    setNegativePrompt: (negativePrompt) => set({ negativePrompt }),
    setShowNegative: (showNegative) => set({ showNegative }),
    setPromptStrength: (promptStrength) => set({ promptStrength }),
    setSeed: (seed) => set({ seed }),
    setBatchCount: (batchCount) => set({ batchCount }),
    setIsAdvancedOpen: (valOrFn) => set((state) => ({
        isAdvancedOpen: typeof valOrFn === 'function' ? valOrFn(state.isAdvancedOpen) : valOrFn
    })),
    setIsEnhancingPrompt: (isEnhancingPrompt) => set({ isEnhancingPrompt }),

    togglePromptModifier: (tag) => set((state) => {
        const currentPrompt = (state.prompt || '').trim();
        if (!currentPrompt) {
            return { prompt: tag };
        }
        const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(^|,\\s*)${escaped}(,\\s*|$)`, 'i');

        if (regex.test(currentPrompt)) {
            let updated = currentPrompt.replace(regex, (_match, p1, p2) => {
                return (p1 && p2) ? ', ' : '';
            }).trim();
            updated = updated.replace(/^,\s*|,\s*$/g, '').trim();
            return { prompt: updated };
        } else {
            return { prompt: `${currentPrompt}, ${tag}` };
        }
    }),

    remixImage: ({ prompt, style, size, quality, seed, negativePrompt }) => set((state) => ({
        prompt: prompt || state.prompt,
        selectedStyle: style || state.selectedStyle,
        selectedSize: size || state.selectedSize,
        selectedQuality: quality || state.selectedQuality,
        seed: seed !== undefined && seed !== null ? String(seed) : state.seed,
        negativePrompt: negativePrompt !== undefined ? negativePrompt : state.negativePrompt,
        showNegative: Boolean(negativePrompt),
        activeTab: 'design'
    })),

    toggleTune: (tuneItem) => set((state) => {
        const exists = state.activeTunes.includes(tuneItem);
        return {
            activeTunes: exists
                ? state.activeTunes.filter((t) => t !== tuneItem)
                : [...state.activeTunes, tuneItem]
        };
    }),
    clearTunes: () => set({ activeTunes: [] }),
    setSelectedStyle: (selectedStyle) => set({ selectedStyle }),
    setSelectedCharacter: (selectedCharacter) => set({ selectedCharacter }),
    setSelectedElement: (selectedElement) => set({ selectedElement }),
    setSelectedColour: (selectedColour) => set({ selectedColour }),
    setSelectedEffect: (selectedEffect) => set({ selectedEffect }),
    setSelectedSize: (selectedSize) => set({ selectedSize }),
    setSelectedQuality: (selectedQuality) => set({ selectedQuality }),
    setGeneratedImage: (generatedImage) => set({ generatedImage }),
    setGeneratedMeta: (generatedMeta) => set({ generatedMeta }),
    setIsGenerating: (isGenerating) => set({ isGenerating }),
    setDesignError: (designError) => set({ designError }),
    setStyleReference: (styleReference) => set({ styleReference, referenceError: null }),
    clearStyleReference: () => set({ styleReference: null, referenceError: null }),
    setIsReferencePickerOpen: (isReferencePickerOpen) => set({ isReferencePickerOpen }),
    setIsUploadingReference: (isUploadingReference) => set({ isUploadingReference }),
    setReferenceUploadProgress: (referenceUploadProgress) => set({ referenceUploadProgress }),
    setUploadingImagePreview: (uploadingImagePreview) => set({ uploadingImagePreview }),
    setReferenceError: (referenceError) => set({ referenceError }),

    setActiveTab: (activeTab) => set({ activeTab }),
    setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
    setIsDesktopSidebarOpen: (valOrFn) => {
        set((state) => ({
            isDesktopSidebarOpen: typeof valOrFn === 'function'
                ? valOrFn(state.isDesktopSidebarOpen)
                : valOrFn,
        }));
    },

    resetDesign: () => set({
        generatedImage: null,
        generatedMeta: null,
        designError: null
    })
}));
