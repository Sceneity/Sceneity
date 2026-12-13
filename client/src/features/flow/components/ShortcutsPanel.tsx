import React from 'react';
import useFlowUIStore from '../state/useFlowUIStore';
import { KEYBOARD_SHORTCUTS } from '../constants/keyboardShortcuts';
import { X, Command } from 'lucide-react';
import './ShortcutsPanel.css';

export const ShortcutsPanel = () => {
    const { isShortcutsOpen, toggleShortcuts } = useFlowUIStore();

    if (!isShortcutsOpen) return null;

    // Group shortcuts by category
    const categories = ['Navigation', 'Selection', 'Editing', 'Canvas', 'Execution'];

    return (
        <div className="flow-shortcuts-backdrop" onClick={toggleShortcuts}>
            <div className="flow-shortcuts-modal" onClick={(e) => e.stopPropagation()}>
                <div className="flow-shortcuts-header">
                    <div className="flex items-center gap-2">
                        <Command size={18} className="text-[#106876]" />
                        <h3 className="flow-shortcuts-title">Keyboard Shortcuts</h3>
                    </div>
                    <button className="flow-shortcuts-close" onClick={toggleShortcuts}>
                        <X size={16} />
                    </button>
                </div>

                <div className="flow-shortcuts-body">
                    {categories.map(cat => {
                        const items = KEYBOARD_SHORTCUTS.filter(s => s.category === cat);
                        if (items.length === 0) return null;

                        return (
                            <div key={cat} className="flow-shortcuts-section">
                                <h4 className="flow-shortcuts-section-title">{cat}</h4>
                                <div className="flow-shortcuts-grid">
                                    {items.map(s => {
                                        const parts = [];
                                        if (s.ctrlKey) parts.push('Ctrl');
                                        if (s.shiftKey) parts.push('Shift');
                                        if (s.altKey) parts.push('Alt');
                                        parts.push(s.key.toUpperCase());

                                        return (
                                            <div key={s.id} className="flow-shortcuts-row">
                                                <span className="flow-shortcuts-desc">{s.description}</span>
                                                <div className="flow-shortcuts-keys">
                                                    {parts.map((p, idx) => (
                                                        <React.Fragment key={idx}>
                                                            <kbd className="flow-kbd">{p}</kbd>
                                                            {idx < parts.length - 1 && <span className="flow-kbd-plus">+</span>}
                                                        </React.Fragment>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default ShortcutsPanel;
