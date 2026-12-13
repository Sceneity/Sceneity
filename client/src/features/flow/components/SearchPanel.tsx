import React, { useState, useEffect, useRef } from 'react';
import useFlowStore from '../state/useFlowStore';
import useSelectionStore from '../state/useSelectionStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { NODE_REGISTRY } from '../types/nodeTypes';
import { Search, X, ArrowRight } from 'lucide-react';
import './SearchPanel.css';

export const SearchPanel = ({ onFocusNode }: any) => {
    const { isSearchOpen, toggleSearch } = useFlowUIStore();
    const { nodes } = useFlowStore();
    const { setSelectedNodes } = useSelectionStore();
    const [query, setQuery] = useState('');
    const inputRef = useRef<any>(null);

    useEffect(() => {
        if (isSearchOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
        } else {
            setQuery('');
        }
    }, [isSearchOpen]);

    if (!isSearchOpen) return null;

    const trimmed = query.trim().toLowerCase();
    const results = trimmed ? nodes.filter(node => {
        const def = NODE_REGISTRY[node.type];
        const label = (def?.label || node.type).toLowerCase();
        const type = node.type.toLowerCase();
        const prompt = (node.config?.prompt || node.config?.text || '').toLowerCase();
        const model = (node.config?.model || '').toLowerCase();

        return label.includes(trimmed) || type.includes(trimmed) || prompt.includes(trimmed) || model.includes(trimmed);
    }) : [];

    const handleSelectNode = (nodeId: any) => {
        setSelectedNodes([nodeId]);
        if (onFocusNode) onFocusNode(nodeId);
        toggleSearch();
    };

    return (
        <div className="flow-search-modal-backdrop" onClick={toggleSearch}>
            <div className="flow-search-modal" onClick={(e) => e.stopPropagation()}>
                <div className="flow-search-input-wrapper">
                    <Search size={18} className="text-[#106876] ml-3" />
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Search nodes in canvas by name, prompt, or model..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="flow-search-input"
                    />
                    {query && (
                        <button className="flow-search-clear" onClick={() => setQuery('')}>
                            <X size={14} />
                        </button>
                    )}
                    <span className="flow-search-badge">ESC</span>
                </div>

                <div className="flow-search-results">
                    {trimmed && results.length === 0 && (
                        <div className="flow-search-empty">
                            No nodes found matching "{query}"
                        </div>
                    )}

                    {!trimmed && (
                        <div className="flow-search-hint">
                            Type to search across {nodes.length} canvas nodes...
                        </div>
                    )}

                    {results.map(node => {
                        const def = NODE_REGISTRY[node.type];
                        const label = def?.label || node.type;
                        const cat = def?.category || 'input';
                        const prompt = node.config?.prompt || node.config?.text || '';

                        return (
                            <div
                                key={node.id}
                                className="flow-search-item"
                                onClick={() => handleSelectNode(node.id)}
                            >
                                <div className="flow-search-item-info">
                                    <div className="flow-search-item-title-row">
                                        <span className="flow-search-item-label">{label}</span>
                                        <span className={`flow-search-item-category cat-${cat}`}>{cat}</span>
                                        <span className="flow-search-item-id">{node.id}</span>
                                    </div>
                                    {prompt && (
                                        <p className="flow-search-item-snippet">{prompt}</p>
                                    )}
                                </div>
                                <ArrowRight size={14} className="flow-search-item-arrow" />
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default SearchPanel;
