import { create } from 'zustand';
import { toggleFlowDrawer, closeAllFlowDrawers } from '../utils/flowDrawerManager';

export type FlowTool = 'select' | 'hand' | 'comment' | 'add';
export type ContextMenuType = 'canvas' | 'node' | 'edge';

export interface ContextMenuState {
    isOpen: boolean;
    x: number;
    y: number;
    type: ContextMenuType | null;
    targetId: string | null;
}

export interface OpenContextMenuParams {
    x: number;
    y: number;
    type?: ContextMenuType;
    targetId?: string | null;
}

export interface FlowUIStoreState {
    activeTool: FlowTool;
    setActiveTool: (tool: FlowTool) => void;

    isSnapToGrid: boolean;
    toggleSnapToGrid: () => void;

    isGridVisible: boolean;
    toggleGrid: () => void;

    isMinimapVisible: boolean;
    toggleMinimap: () => void;

    isMoreMenuOpen: boolean;
    isLibraryOpen: boolean;
    isInspectorOpen: boolean;
    isExecutionOpen: boolean;
    isTemplatesOpen: boolean;
    isRunHistoryOpen: boolean;
    isCommentsOpen: boolean;
    isSearchOpen: boolean;
    isShortcutsOpen: boolean;
    isVariablesOpen: boolean;
    isLineageOpen: boolean;
    isHandoffModalOpen: boolean;
    isVersionHistoryOpen: boolean;
    isPublishTemplateOpen: boolean;
    isWebhookModalOpen: boolean;
    isStoryboardImportOpen: boolean;
    isShareDialogOpen: boolean;
    isImportExportOpen: boolean;

    toggleMoreMenu: () => void;
    toggleLibrary: () => void;
    toggleInspector: () => void;
    toggleExecution: () => void;
    toggleTemplates: () => void;
    toggleRunHistory: () => void;
    toggleComments: () => void;
    toggleSearch: () => void;
    toggleShortcuts: () => void;
    toggleVariables: () => void;
    toggleLineage: () => void;
    toggleHandoffModal: () => void;
    toggleVersionHistory: () => void;
    togglePublishTemplate: () => void;
    toggleWebhookModal: () => void;
    toggleStoryboardImport: () => void;
    toggleShareDialog: () => void;
    toggleImportExport: () => void;

    closeAllDrawers: () => void;

    contextMenu: ContextMenuState;
    openContextMenu: (params: OpenContextMenuParams) => void;
    closeContextMenu: () => void;
}

export const useFlowUIStore = create<FlowUIStoreState>((set) => ({
    // Active tool on canvas: 'select' | 'hand' | 'comment' | 'add'
    activeTool: 'select',
    setActiveTool: (tool) => set({ activeTool: tool }),

    // Snap to grid
    isSnapToGrid: true,
    toggleSnapToGrid: () => set((state) => ({ isSnapToGrid: !state.isSnapToGrid })),

    // Canvas Dot Grid visibility
    isGridVisible: true,
    toggleGrid: () => set((state) => ({ isGridVisible: !state.isGridVisible })),

    // Minimap visibility
    isMinimapVisible: true,
    toggleMinimap: () => set((state) => ({ isMinimapVisible: !state.isMinimapVisible })),

    // Drawers, Overlays & More Menu
    isMoreMenuOpen: false,
    isLibraryOpen: false,
    isInspectorOpen: false,
    isExecutionOpen: false,
    isTemplatesOpen: false,
    isRunHistoryOpen: false,
    isCommentsOpen: false,
    isSearchOpen: false,
    isShortcutsOpen: false,
    isVariablesOpen: false,
    isLineageOpen: false,
    isHandoffModalOpen: false,
    isVersionHistoryOpen: false,
    isPublishTemplateOpen: false,
    isWebhookModalOpen: false,
    isStoryboardImportOpen: false,
    isShareDialogOpen: false,
    isImportExportOpen: false,

    toggleMoreMenu: () => toggleFlowDrawer('moreMenu'),
    toggleLibrary: () => toggleFlowDrawer('library'),
    toggleInspector: () => toggleFlowDrawer('inspector'),
    toggleExecution: () => toggleFlowDrawer('execution'),
    toggleTemplates: () => toggleFlowDrawer('templates'),
    toggleRunHistory: () => toggleFlowDrawer('runHistory'),
    toggleComments: () => toggleFlowDrawer('comments'),
    toggleSearch: () => toggleFlowDrawer('search'),
    toggleShortcuts: () => toggleFlowDrawer('shortcuts'),
    toggleVariables: () => toggleFlowDrawer('variables'),
    toggleLineage: () => toggleFlowDrawer('lineage'),
    toggleHandoffModal: () => toggleFlowDrawer('handoff'),
    toggleVersionHistory: () => toggleFlowDrawer('versionHistory'),
    togglePublishTemplate: () => toggleFlowDrawer('publishTemplate'),
    toggleWebhookModal: () => toggleFlowDrawer('webhook'),
    toggleStoryboardImport: () => toggleFlowDrawer('storyboardImport'),
    toggleShareDialog: () => toggleFlowDrawer('share'),
    toggleImportExport: () => toggleFlowDrawer('importExport'),

    closeAllDrawers: () => closeAllFlowDrawers(),

    // Context menu: type can be 'canvas' | 'node' | 'edge'
    contextMenu: {
        isOpen: false,
        x: 0,
        y: 0,
        type: null,
        targetId: null
    },

    openContextMenu: ({ x, y, type = 'canvas', targetId = null }) => set({
        contextMenu: { isOpen: true, x, y, type, targetId }
    }),

    closeContextMenu: () => set({
        contextMenu: { isOpen: false, x: 0, y: 0, type: null, targetId: null }
    })
}));

export default useFlowUIStore;
