import { useFlowStore } from '../state/useFlowStore';
import { useFlowUIStore } from '../state/useFlowUIStore';

/**
 * Closes all open drawers, sidebars, panels, and the more-tools dropdown.
 * Guarantees that only one panel/drawer/dropdown can be active at a time.
 */
export const closeAllFlowDrawers = () => {
    // 1. Close drawers and clear node inspector in useFlowStore
    useFlowStore.setState({
        isLibraryOpen: false,
        isInspectorOpen: false,
        selectedNodeId: null,
        isTemplateDrawerOpen: false,
        isRunHistoryOpen: false,
        isExecutionPanelOpen: false,
    });

    // 2. Close drawers and more-dropdown in useFlowUIStore
    useFlowUIStore.setState({
        isMoreMenuOpen: false,
        isVariablesOpen: false,
        isLineageOpen: false,
        isVersionHistoryOpen: false,
        isCommentsOpen: false,
        isLibraryOpen: false,
        isInspectorOpen: false,
        isTemplatesOpen: false,
        isRunHistoryOpen: false,
        isExecutionOpen: false,
        isSearchOpen: false,
        isShortcutsOpen: false,
        isHandoffModalOpen: false,
        isPublishTemplateOpen: false,
        isWebhookModalOpen: false,
        isStoryboardImportOpen: false,
        isShareDialogOpen: false,
        isImportExportOpen: false,
    });
};

export type FlowDrawerName =
    | 'moreMenu'
    | 'variables'
    | 'lineage'
    | 'versionHistory'
    | 'comments'
    | 'execution'
    | 'runHistory'
    | 'library'
    | 'inspector'
    | 'templates'
    | 'search'
    | 'shortcuts'
    | 'handoff'
    | 'webhook'
    | 'share'
    | 'importExport'
    | 'publishTemplate'
    | 'storyboardImport';

/**
 * Toggles a specific drawer or dropdown while automatically closing all others.
 * "If one active, another close"
 */
export const toggleFlowDrawer = (drawerName: FlowDrawerName): void => {
    let isCurrentlyOpen = false;
    const uiState = useFlowUIStore.getState();
    const flowState = useFlowStore.getState();

    switch (drawerName) {
        case 'moreMenu':
            isCurrentlyOpen = Boolean(uiState.isMoreMenuOpen);
            break;
        case 'variables':
            isCurrentlyOpen = Boolean(uiState.isVariablesOpen);
            break;
        case 'lineage':
            isCurrentlyOpen = Boolean(uiState.isLineageOpen);
            break;
        case 'versionHistory':
            isCurrentlyOpen = Boolean(uiState.isVersionHistoryOpen);
            break;
        case 'comments':
            isCurrentlyOpen = Boolean(uiState.isCommentsOpen);
            break;
        case 'execution':
            isCurrentlyOpen = Boolean(flowState.isExecutionPanelOpen);
            break;
        case 'runHistory':
            isCurrentlyOpen = Boolean(flowState.isRunHistoryOpen);
            break;
        case 'library':
            isCurrentlyOpen = Boolean(flowState.isLibraryOpen);
            break;
        case 'templates':
            isCurrentlyOpen = Boolean(flowState.isTemplateDrawerOpen);
            break;
        case 'search':
            isCurrentlyOpen = Boolean(uiState.isSearchOpen);
            break;
        case 'shortcuts':
            isCurrentlyOpen = Boolean(uiState.isShortcutsOpen);
            break;
        case 'handoff':
            isCurrentlyOpen = Boolean(uiState.isHandoffModalOpen);
            break;
        case 'webhook':
            isCurrentlyOpen = Boolean(uiState.isWebhookModalOpen);
            break;
        case 'share':
            isCurrentlyOpen = Boolean(uiState.isShareDialogOpen);
            break;
        case 'importExport':
            isCurrentlyOpen = Boolean(uiState.isImportExportOpen);
            break;
        case 'publishTemplate':
            isCurrentlyOpen = Boolean(uiState.isPublishTemplateOpen);
            break;
        case 'storyboardImport':
            isCurrentlyOpen = Boolean(uiState.isStoryboardImportOpen);
            break;
        default:
            break;
    }

    // Always close all active drawers and dropdowns first
    closeAllFlowDrawers();

    // If it was not open, open only this one
    if (!isCurrentlyOpen) {
        switch (drawerName) {
            case 'moreMenu':
                useFlowUIStore.setState({ isMoreMenuOpen: true });
                break;
            case 'variables':
                useFlowUIStore.setState({ isVariablesOpen: true });
                break;
            case 'lineage':
                useFlowUIStore.setState({ isLineageOpen: true });
                break;
            case 'versionHistory':
                useFlowUIStore.setState({ isVersionHistoryOpen: true });
                break;
            case 'comments':
                useFlowUIStore.setState({ isCommentsOpen: true });
                break;
            case 'execution':
                useFlowStore.setState({ isExecutionPanelOpen: true });
                useFlowUIStore.setState({ isExecutionOpen: true });
                break;
            case 'runHistory':
                useFlowStore.setState({ isRunHistoryOpen: true });
                useFlowUIStore.setState({ isRunHistoryOpen: true });
                break;
            case 'library':
                useFlowStore.setState({ isLibraryOpen: true });
                useFlowUIStore.setState({ isLibraryOpen: true });
                break;
            case 'templates':
                useFlowStore.setState({ isTemplateDrawerOpen: true });
                useFlowUIStore.setState({ isTemplatesOpen: true });
                break;
            case 'search':
                useFlowUIStore.setState({ isSearchOpen: true });
                break;
            case 'shortcuts':
                useFlowUIStore.setState({ isShortcutsOpen: true });
                break;
            case 'handoff':
                useFlowUIStore.setState({ isHandoffModalOpen: true });
                break;
            case 'webhook':
                useFlowUIStore.setState({ isWebhookModalOpen: true });
                break;
            case 'share':
                useFlowUIStore.setState({ isShareDialogOpen: true });
                break;
            case 'importExport':
                useFlowUIStore.setState({ isImportExportOpen: true });
                break;
            case 'publishTemplate':
                useFlowUIStore.setState({ isPublishTemplateOpen: true });
                break;
            case 'storyboardImport':
                useFlowUIStore.setState({ isStoryboardImportOpen: true });
                break;
            default:
                break;
        }
    }
};

/**
 * Focuses on a node by selecting it and opening the inspector while closing any other open drawer.
 */
export const openNodeInspector = (nodeId: string | null): void => {
    closeAllFlowDrawers();
    useFlowStore.setState({ selectedNodeId: nodeId, isInspectorOpen: true });
    useFlowUIStore.setState({ isInspectorOpen: true });
};
