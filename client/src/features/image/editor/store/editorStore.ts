import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface EditorAdjustments {
  exposure: number;
  brightness: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  saturation: number;
  vibrance: number;
  warmth: number;
  tint: number;
  hue: number;
  clarity: number;
  sharpness: number;
  dehaze: number;
  vignette: number;
  grain: number;
  fade: number;
}

export interface EditorProject {
  id: string;
  title: string;
  src: string;
  createdAt: string;
  width?: number;
  height?: number;
  prompt?: string;
  provider?: string;
  source?: string;
  adjustments?: EditorAdjustments;
  [key: string]: unknown;
}

export type EditorProjectInput = Partial<EditorProject> & { src: string };

export interface EditorHistoryEntry {
  image: EditorProject;
  adjustments: EditorAdjustments;
}

export interface EditorPosition {
  x: number;
  y: number;
}

export interface ExpandPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type ExpandSide = keyof ExpandPadding;

export interface EditorState {
  image: EditorProject | null;
  selectedTool: string;
  zoom: number;
  position: EditorPosition;
  selectedLayer: string;
  loading: boolean;
  history: EditorHistoryEntry[];
  future: EditorHistoryEntry[];
  error: string;
  instruction: string;
  expandPrompt: string;
  expandPadding: ExpandPadding;
  upscaleScale: number;
  creativity: number;
  resemblance: number;
  upscalePrompt: string;
  upscaleEngine: string;
  hdrStrength: number;
  fractality: number;
  relightAngle: number;
  relightPreset: string;
  relightIntensity: number;
  relightColor: string;
  relightPrompt: string;
  compareMode: "off" | "split" | "hold";
  comparePosition: number;
  previousImageSrc: string | null;
  isHoldingCompare: boolean;
  brushSize: number;
  fillMode: string;
  fillSubMode: string;
  maskTarget: string;
  maskMode: string;
  maskColor: string;
  maskOpacity: number;
  maskPointMode: boolean;
  maskPrompt: string;
  precisionPrompt: string;
  precisionStrength: number;
  stylePrompt: string;
  styleStrength: number;
  selectedStylePreset: string;
  bgSubMode: string;
  bgPrompt: string;
  bgColor: string;
  bgBlur: number;
  aiAction: string | null;
  exportModalOpen: boolean;
  adjustments: EditorAdjustments;

  setAiAction: (aiAction: string | null) => void;
  setImage: (image: EditorProjectInput | null) => void;
  pushImage: (image: EditorProjectInput, customAdjustments?: EditorAdjustments) => void;
  setSelectedTool: (selectedTool: string) => void;
  setZoom: (zoom: number) => void;
  setPosition: (position: Partial<EditorPosition> | null | undefined) => void;
  setViewport: (viewport: { zoom?: number; position?: Partial<EditorPosition> | null }) => void;
  setSelectedLayer: (selectedLayer: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string) => void;
  setInstruction: (instruction: string) => void;
  setExpandPrompt: (expandPrompt: string) => void;
  setExpandPadding: (side: ExpandSide, value: number | string) => void;
  setUpscaleScale: (upscaleScale: number | string) => void;
  setCreativity: (creativity: number | string) => void;
  setResemblance: (resemblance: number | string) => void;
  setUpscalePrompt: (upscalePrompt: string) => void;
  setUpscaleEngine: (upscaleEngine: string) => void;
  setHdrStrength: (hdrStrength: number | string) => void;
  setFractality: (fractality: number | string) => void;
  setRelightAngle: (relightAngle: number | string) => void;
  setRelightPreset: (relightPreset: string) => void;
  setRelightIntensity: (relightIntensity: number | string) => void;
  setRelightColor: (relightColor: string) => void;
  setRelightPrompt: (relightPrompt: string) => void;
  setCompareMode: (compareMode: "off" | "split" | "hold") => void;
  setComparePosition: (comparePosition: number | string) => void;
  setPreviousImageSrc: (previousImageSrc: string | null) => void;
  setIsHoldingCompare: (isHoldingCompare: boolean) => void;
  setBrushSize: (brushSize: number | string) => void;
  setFillMode: (fillMode: string) => void;
  setFillSubMode: (fillSubMode: string) => void;
  setMaskTarget: (maskTarget: string) => void;
  setMaskMode: (maskMode: string) => void;
  setMaskColor: (maskColor: string) => void;
  setMaskOpacity: (maskOpacity: number | string) => void;
  setMaskPointMode: (maskPointMode: boolean) => void;
  setMaskPrompt: (maskPrompt: string) => void;
  setPrecisionPrompt: (precisionPrompt: string) => void;
  setPrecisionStrength: (precisionStrength: number | string) => void;
  setStylePrompt: (stylePrompt: string) => void;
  setStyleStrength: (styleStrength: number | string) => void;
  setSelectedStylePreset: (selectedStylePreset: string) => void;
  setBgSubMode: (bgSubMode: string) => void;
  setBgPrompt: (bgPrompt: string) => void;
  setBgColor: (bgColor: string) => void;
  setBgBlur: (bgBlur: number | string) => void;
  setExportModalOpen: (exportModalOpen: boolean) => void;
  setAdjustment: (key: keyof EditorAdjustments, value: number | string) => void;
  setAdjustments: (adjustments: Partial<EditorAdjustments>) => void;
  resetAdjustments: () => void;
  undo: () => void;
  redo: () => void;
}

const getDefaultAdjustments = (): EditorAdjustments => ({
  exposure: 0,
  brightness: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  saturation: 0,
  vibrance: 0,
  warmth: 0,
  tint: 0,
  hue: 0,
  clarity: 0,
  sharpness: 0,
  dehaze: 0,
  vignette: 0,
  grain: 0,
  fade: 0,
});

const createProject = (project: EditorProjectInput): EditorProject => ({
  ...project,
  id: project.id || `project-${Date.now()}`,
  title: project.title || "Untitled image",
  src: project.src,
  createdAt: project.createdAt || new Date().toISOString(),
});

export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => ({
  image: null,
  selectedTool: "edit",
  zoom: 1,
  position: { x: 0, y: 0 },
  selectedLayer: "image",
  loading: false,
  history: [],
  future: [],
  error: "",
  instruction: "",
  expandPrompt: "",
  expandPadding: { top: 0, right: 0, bottom: 0, left: 0 },
  upscaleScale: 2,
  creativity: 40, // 0 - 100
  resemblance: 80, // 0 - 100
  upscalePrompt: "",
  upscaleEngine: "automatic", // 'automatic' | 'portrait' | 'architecture' | 'nature' | 'cgi_3d' | 'anime'
  hdrStrength: 0, // -50 to +50
  fractality: 50, // 0 - 100
  relightAngle: 45, // 0 - 360
  relightPreset: "studio_soft", // 'studio_soft' | 'golden_hour' | 'neon_cyber' | 'moody_rim' | 'moonlight' | 'dramatic_spot'
  relightIntensity: 70, // 0 - 100
  relightColor: "#ffffff",
  relightPrompt: "",
  compareMode: "off", // 'off' | 'split' | 'hold'
  comparePosition: 50, // 0 - 100 percentage
  previousImageSrc: null,
  isHoldingCompare: false,
  brushSize: 40,
  fillMode: 'brush',
  fillSubMode: 'prompt', // 'prompt' | 'erase'
  maskTarget: 'face', // 'face' | 'hair' | 'clothing' | 'background' | 'subject' | 'point'
  maskMode: 'replace', // 'replace' | 'add' | 'subtract'
  maskColor: '#ec4899',
  maskOpacity: 0.6,
  maskPointMode: false,
  maskPrompt: '',
  precisionPrompt: "",
  precisionStrength: 50,
  stylePrompt: "",
  styleStrength: 75,
  selectedStylePreset: "anime",
  bgSubMode: "remove", // 'remove' | 'replace' | 'color' | 'blur'
  bgPrompt: "",
  bgColor: "#ffffff",
  bgBlur: 20,
  aiAction: null,
  exportModalOpen: false,
  adjustments: getDefaultAdjustments(),

  setAiAction: (aiAction) => set({ aiAction }),

  setImage: (image) => {
    if (!image) {
      set({
        image: null,
        previousImageSrc: null,
        compareMode: 'off',
        zoom: 1,
        position: { x: 0, y: 0 },
        history: [],
        future: [],
        loading: false,
        error: "",
        adjustments: getDefaultAdjustments(),
      });
      return;
    }

    const nextImage = createProject(image);
    const initialAdjustments = image.adjustments || getDefaultAdjustments();
    set({
      image: nextImage,
      previousImageSrc: null,
      compareMode: 'off',
      history: [{ image: nextImage, adjustments: initialAdjustments }],
      future: [],
      loading: false,
      error: "",
      adjustments: initialAdjustments,
    });
  },

  pushImage: (image, customAdjustments) => {
    const nextImage = createProject(image);
    set((state) => {
      const nextAdjustments = customAdjustments || state.adjustments || getDefaultAdjustments();
      const prevSrc = state.image?.src || null;
      return {
        image: nextImage,
        previousImageSrc: prevSrc,
        compareMode: prevSrc ? 'split' : 'off',
        adjustments: nextAdjustments,
        history: [...state.history, { image: nextImage, adjustments: nextAdjustments }],
        future: [],
        loading: false,
        error: "",
      };
    });
  },

  setSelectedTool: (selectedTool) => set({ selectedTool }),
  setZoom: (zoom) => set({ zoom: Math.min(Math.max(Number(zoom), 0.05), 5) }),
  setPosition: (position) =>
    set({
      position: {
        x: Number(position?.x || 0),
        y: Number(position?.y || 0),
      },
    }),
  setViewport: ({ zoom, position }) =>
    set((state) => ({
      zoom: zoom === undefined ? state.zoom : Math.min(Math.max(Number(zoom), 0.05), 5),
      position: position
        ? {
            x: Number(position.x || 0),
            y: Number(position.y || 0),
          }
        : state.position,
    })),
  setSelectedLayer: (selectedLayer) => set({ selectedLayer }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setInstruction: (instruction) => set({ instruction }),
  setExpandPrompt: (expandPrompt) => set({ expandPrompt }),
  setExpandPadding: (side, value) => 
    set((state) => ({ 
      expandPadding: { ...state.expandPadding, [side]: Number(value) } 
    })),
  setUpscaleScale: (upscaleScale) => set({ upscaleScale: Number(upscaleScale) }),
  setCreativity: (creativity) => set({ creativity: Number(creativity) }),
  setResemblance: (resemblance) => set({ resemblance: Number(resemblance) }),
  setUpscalePrompt: (upscalePrompt) => set({ upscalePrompt }),
  setUpscaleEngine: (upscaleEngine) => set({ upscaleEngine }),
  setHdrStrength: (hdrStrength) => set({ hdrStrength: Number(hdrStrength) }),
  setFractality: (fractality) => set({ fractality: Number(fractality) }),
  setRelightAngle: (relightAngle) => set({ relightAngle: Number(relightAngle) }),
  setRelightPreset: (relightPreset) => set({ relightPreset }),
  setRelightIntensity: (relightIntensity) => set({ relightIntensity: Number(relightIntensity) }),
  setRelightColor: (relightColor) => set({ relightColor }),
  setRelightPrompt: (relightPrompt) => set({ relightPrompt }),
  setCompareMode: (compareMode) => set({ compareMode }),
  setComparePosition: (comparePosition) => set({ comparePosition: Math.max(0, Math.min(100, Number(comparePosition))) }),
  setPreviousImageSrc: (previousImageSrc) => set({ previousImageSrc }),
  setIsHoldingCompare: (isHoldingCompare) => set({ isHoldingCompare }),
  setBrushSize: (brushSize) => set({ brushSize: Number(brushSize) }),
  setFillMode: (fillMode) => set({ fillMode }),
  setFillSubMode: (fillSubMode) => set({ fillSubMode }),
  setMaskTarget: (maskTarget) => set({ maskTarget }),
  setMaskMode: (maskMode) => set({ maskMode }),
  setMaskColor: (maskColor) => set({ maskColor }),
  setMaskOpacity: (maskOpacity) => set({ maskOpacity: Number(maskOpacity) }),
  setMaskPointMode: (maskPointMode) => set({ maskPointMode }),
  setMaskPrompt: (maskPrompt) => set({ maskPrompt }),
  setPrecisionPrompt: (precisionPrompt) => set({ precisionPrompt }),
  setPrecisionStrength: (precisionStrength) => set({ precisionStrength: Number(precisionStrength) }),
  setStylePrompt: (stylePrompt) => set({ stylePrompt }),
  setStyleStrength: (styleStrength) => set({ styleStrength: Number(styleStrength) }),
  setSelectedStylePreset: (selectedStylePreset) => set({ selectedStylePreset }),
  setBgSubMode: (bgSubMode) => set({ bgSubMode }),
  setBgPrompt: (bgPrompt) => set({ bgPrompt }),
  setBgColor: (bgColor) => set({ bgColor }),
  setBgBlur: (bgBlur) => set({ bgBlur: Number(bgBlur) }),
  setExportModalOpen: (exportModalOpen) => set({ exportModalOpen }),

  setAdjustment: (key, value) =>
    set((state) => ({
      adjustments: {
        ...state.adjustments,
        [key]: Number(value),
      },
    })),

  setAdjustments: (adjustments) =>
    set((state) => ({
      adjustments: {
        ...state.adjustments,
        ...adjustments,
      },
    })),

  resetAdjustments: () => set({ adjustments: getDefaultAdjustments() }),

  undo: () => {
    const { history, future } = get();
    if (history.length <= 1) return;

    const nextHistory = history.slice(0, -1);
    const removed = history[history.length - 1];
    const previous = nextHistory[nextHistory.length - 1];
    if (!removed || !previous) return;

    const prevImage = previous.image;
    const prevAdjustments = previous.adjustments || getDefaultAdjustments();

    set({
      image: prevImage,
      adjustments: prevAdjustments,
      history: nextHistory,
      future: [removed, ...future],
      error: "",
    });
  },

  redo: () => {
    const { future, history } = get();
    if (!future.length) return;

    const [restored, ...remaining] = future;
    if (!restored) return;
    const restoredImage = restored.image;
    const restoredAdjustments = restored.adjustments || getDefaultAdjustments();

    set({
      image: restoredImage,
      adjustments: restoredAdjustments,
      history: [...history, restored],
      future: remaining,
      error: "",
    });
  },
}),
{
  name: "image-editor-session",
  storage: createJSONStorage(() => sessionStorage),
  partialize: (state) => ({
    adjustments: state.adjustments,
    selectedTool: state.selectedTool,
  }),
}
)
);

export const editorDefaults = {
  adjustments: getDefaultAdjustments(),
};
