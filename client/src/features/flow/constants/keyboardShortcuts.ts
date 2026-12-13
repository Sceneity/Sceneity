/**
 * Sceneity Flow Studio — Keyboard Shortcuts Registry
 */

export interface KeyboardShortcutDef {
    id: string;
    key: string;
    description: string;
    category: string;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    altKey?: boolean;
}

export const KEYBOARD_SHORTCUTS: KeyboardShortcutDef[] = [
    // Navigation
    { id: 'tool_select', key: 'V', description: 'Select / Pointer Tool', category: 'Navigation' },
    { id: 'tool_hand', key: 'H', description: 'Hand / Pan Tool', category: 'Navigation' },
    { id: 'tool_comment', key: 'C', description: 'Comment / Sticky Note Tool', category: 'Navigation' },
    { id: 'scroll_vert', key: 'Wheel', description: 'Scroll Vertically', category: 'Navigation' },
    { id: 'scroll_horiz', key: 'Wheel', shiftKey: true, description: 'Scroll Horizontally', category: 'Navigation' },
    { id: 'zoom_wheel', key: 'Wheel', ctrlKey: true, description: 'Zoom In / Out at Cursor', category: 'Navigation' },
    { id: 'zoom_in', key: '=', ctrlKey: true, description: 'Zoom In', category: 'Navigation' },
    { id: 'zoom_out', key: '-', ctrlKey: true, description: 'Zoom Out', category: 'Navigation' },
    { id: 'zoom_fit', key: '1', shiftKey: true, description: 'Fit All Nodes to Screen', category: 'Navigation' },
    { id: 'zoom_reset', key: '0', ctrlKey: true, description: 'Reset View (100% Centered)', category: 'Navigation' },
    { id: 'toggle_minimap', key: 'M', description: 'Toggle Minimap', category: 'Navigation' },

    // Selection
    { id: 'select_all', key: 'a', ctrlKey: true, description: 'Select All Nodes', category: 'Selection' },
    { id: 'deselect_all', key: 'Escape', description: 'Deselect All / Dismiss', category: 'Selection' },

    // Editing
    { id: 'copy', key: 'c', ctrlKey: true, description: 'Copy Selected Nodes', category: 'Editing' },
    { id: 'paste', key: 'v', ctrlKey: true, description: 'Paste Nodes', category: 'Editing' },
    { id: 'cut', key: 'x', ctrlKey: true, description: 'Cut Selected Nodes', category: 'Editing' },
    { id: 'duplicate', key: 'd', ctrlKey: true, description: 'Duplicate Selected Nodes', category: 'Editing' },
    { id: 'delete', key: 'Delete', description: 'Delete Selected Nodes / Wire', category: 'Editing' },
    { id: 'undo', key: 'z', ctrlKey: true, description: 'Undo Last Action', category: 'Editing' },
    { id: 'redo', key: 'y', ctrlKey: true, description: 'Redo Action', category: 'Editing' },

    // Canvas & Search
    { id: 'quick_add', key: 'Space', description: 'Quick-Add Command Palette', category: 'Canvas' },
    { id: 'toggle_grid', key: 'G', description: 'Toggle Dot Grid', category: 'Canvas' },
    { id: 'search', key: 'f', ctrlKey: true, description: 'Search Nodes', category: 'Canvas' },
    { id: 'shortcuts', key: '?', description: 'Keyboard Shortcuts Cheat Sheet', category: 'Canvas' },
    { id: 'save', key: 's', ctrlKey: true, description: 'Save Workflow', category: 'Canvas' },
    { id: 'auto_layout', key: 'l', ctrlKey: true, shiftKey: true, description: 'Auto-Layout Nodes (DAG)', category: 'Canvas' },

    // Execution
    { id: 'run_flow', key: 'Enter', ctrlKey: true, description: 'Run Entire Workflow', category: 'Execution' }
];

export const getShortcutLabel = (id: any) => {
    const sc = KEYBOARD_SHORTCUTS.find(s => s.id === id);
    if (!sc) return '';
    const parts = [];
    if (sc.ctrlKey) parts.push('Ctrl');
    if (sc.shiftKey) parts.push('Shift');
    if (sc.altKey) parts.push('Alt');
    parts.push(sc.key.toUpperCase());
    return parts.join('+');
};
