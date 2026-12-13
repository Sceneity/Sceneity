import { create } from 'zustand';

export type StoryboardView = 'grid' | 'script' | 'canvas' | 'cinema' | 'planner' | 'review' | 'detail';
export type InspectorTab = 'basic' | 'advanced' | 'audio' | 'continuity' | 'generation';
export type StoryboardDialog =
    | 'breakdown'
    | 'bibles'
    | 'generate'
    | 'export'
    | 'version'
    | 'animatic'
    | 'continuity'
    | 'vfx'
    | 'collaboration'
    | 'visual_bible'
    | 'visualBible'
    | 'scene_details'
    | 'production_breakdown'
    | 'production'
    | 'collab_review'
    | 'vfx_handoff'
    | 'director'
    | 'create_storyboard'
    | null;
export type BibleTab = 'characters' | 'outfits' | 'locations' | 'props' | 'vehicles' | 'creatures' | 'costumes' | 'styles' | 'world' | 'style' | 'continuityGraph' | 'library';

export interface StoryboardUIState {
    activeView: StoryboardView;
    setActiveView: (view: StoryboardView) => void;

    navigationSidebarOpen: boolean;
    setNavigationSidebarOpen: (open: boolean) => void;
    toggleNavigationSidebar: () => void;

    filterSceneId: string | null;
    setFilterSceneId: (id: string | null) => void;

    presentationMode: boolean;
    setPresentationMode: (val?: boolean) => void;

    selectedSceneId: string | null;
    setSelectedSceneId: (sceneId: string | null) => void;

    selectedShotId: string | null;
    setSelectedShotId: (shotId: string | null) => void;

    inspectorOpen: boolean;
    setInspectorOpen: (open: boolean) => void;
    toggleInspector: () => void;

    inspectorTab: InspectorTab;
    setInspectorTab: (tab: InspectorTab) => void;

    openedDialog: StoryboardDialog;
    setOpenedDialog: (dialog: StoryboardDialog) => void;
    closeDialog: () => void;

    bibleTab: BibleTab;
    setBibleTab: (tab: BibleTab) => void;

    zoom: number;
    setZoom: (zoom: number) => void;
    timelinePosition: number;
    setTimelinePosition: (pos: number) => void;
    isPlaying: boolean;
    setIsPlaying: (playing: boolean) => void;

    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;

    resetUI: () => void;
}

/**
 * Clean UI / Workspace State Store
 * Responsible exclusively for client UI state (selection, active views, modals, zoom).
 * Server entities (storyboards, scenes, shots, jobs) are managed via hooks and API layer.
 */
export const useStoryboardUIStore = create<StoryboardUIState>((set) => ({
    // Pipeline View mode: 'grid' (default) | 'script' | 'canvas' | 'cinema' | 'planner' | 'review'
    activeView: 'grid',
    setActiveView: (view) => set({ activeView: view }),

    // Navigation Sidebar / Dropdown (Project & Sequences / Scenes)
    navigationSidebarOpen: false,
    setNavigationSidebarOpen: (open) => set({ navigationSidebarOpen: open }),
    toggleNavigationSidebar: () => set((s) => ({ navigationSidebarOpen: !s.navigationSidebarOpen })),

    // Filter to focus on a specific scene (null = All Scenes)
    filterSceneId: null,
    setFilterSceneId: (id) => set({ filterSceneId: id }),

    // Presentation mode toggle
    presentationMode: false,
    setPresentationMode: (val) => set((s) => ({ presentationMode: typeof val === 'boolean' ? val : !s.presentationMode })),

    // Selected Entities
    selectedSceneId: null,
    setSelectedSceneId: (sceneId) => set({ selectedSceneId: sceneId }),

    selectedShotId: null,
    setSelectedShotId: (shotId) => set({ selectedShotId: shotId, inspectorOpen: !!shotId }),

    // Inspector Drawer State (closed by default, opens only when shot is selected)
    inspectorOpen: false,
    setInspectorOpen: (open) => set({ inspectorOpen: open, ...(!open ? { selectedShotId: null } : {}) }),
    toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),

    // Inspector Tab: 'basic' | 'advanced' | 'audio' | 'continuity' | 'generation'
    inspectorTab: 'basic',
    setInspectorTab: (tab) => set({ inspectorTab: tab }),

    // Active Dialog / Modal: null | 'breakdown' | 'bibles' | 'generate' | 'export' | 'version' | 'animatic'
    openedDialog: null,
    setOpenedDialog: (dialog) => set({ openedDialog: dialog }),
    closeDialog: () => set({ openedDialog: null }),

    // Bibles Active Tab: 'characters' | 'outfits' | 'locations' | 'props'
    bibleTab: 'characters',
    setBibleTab: (tab) => set({ bibleTab: tab }),

    // Zoom & Timeline playback
    zoom: 1.0,
    setZoom: (zoom) => set({ zoom }),
    timelinePosition: 0,
    setTimelinePosition: (pos) => set({ timelinePosition: pos }),
    isPlaying: false,
    setIsPlaying: (playing) => set({ isPlaying: playing }),

    // Sidebar drawer
    sidebarOpen: false,
    setSidebarOpen: (open) => set({ sidebarOpen: open }),

    // Reset workspace state
    resetUI: () => set({
        selectedSceneId: null,
        selectedShotId: null,
        openedDialog: null,
        activeView: 'grid',
        presentationMode: false,
        navigationSidebarOpen: false,
        timelinePosition: 0,
        isPlaying: false,
        inspectorOpen: false
    })
}));
