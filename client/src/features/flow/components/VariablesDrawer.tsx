import React, { useState } from 'react';
import { 
    X, Plus, Trash2, Copy, Check, Database, Search, 
    Sparkles, HelpCircle, AlertCircle, Terminal, Layers
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import useFlowUIStore from '../state/useFlowUIStore';
import { toast } from 'react-toastify';
import './VariablesDrawer.css';

const PRESET_VARIABLES = [
    { key: 'themeStyle', value: 'Cinematic golden hour', type: 'string', description: 'Visual aesthetic prompt enhancer' },
    { key: 'brandName', value: 'Brand Name', type: 'string', description: 'Subject brand identity name' },
    { key: 'aspectRatio', value: '16:9', type: 'string', description: 'Standard output video aspect ratio' },
    { key: 'qualityLevel', value: 'hd', type: 'string', description: 'Image/video resolution tier' },
    { key: 'motionSpeed', value: 1.0, type: 'number', description: 'Camera motion multiplier' }
];

export default function VariablesDrawer() {
    const { variables, setVariable, deleteVariable } = useFlowStore();
    const { isVariablesOpen, toggleVariables } = useFlowUIStore();

    const [searchQuery, setSearchQuery] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [newKey, setNewKey] = useState('');
    const [newType, setNewType] = useState('string');
    const [newValue, setNewValue] = useState('');
    const [newDescription, setNewDescription] = useState('');
    const [copiedKey, setCopiedKey] = useState<any>(null);
    const [copiedSyntax, setCopiedSyntax] = useState<any>(null);

    if (!isVariablesOpen) return null;

    const normalizedVariables = Object.entries(variables || {}).map(([key, raw]) => {
        if (raw && typeof raw === 'object' && 'value' in raw) {
            return { key, ...raw };
        }
        return {
            key,
            value: raw,
            type: typeof raw === 'number' ? 'number' : typeof raw === 'boolean' ? 'boolean' : 'string',
            description: ''
        };
    });

    const filteredVars = normalizedVariables.filter(v => 
        v.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(v.value).toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.description && v.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const handleCopySyntax = (key: any) => {
        const text = `{{variables.${key}}}`;
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        toast.info(`Copied "${text}" to clipboard!`);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const handleCopyExample = (exampleText: any) => {
        navigator.clipboard.writeText(exampleText);
        setCopiedSyntax(exampleText);
        toast.info(`Copied "${exampleText}" to clipboard!`);
        setTimeout(() => setCopiedSyntax(null), 2000);
    };

    const handleCreateVariable = (e: any) => {
        e.preventDefault();
        const trimmedKey = newKey.trim().replace(/\s+/g, '_');
        if (!trimmedKey) {
            toast.error('Variable name is required');
            return;
        }

        let parsedVal: any = newValue;
        if (newType === 'number') {
            parsedVal = Number(newValue) || 0;
        } else if (newType === 'boolean') {
            parsedVal = newValue === 'true' || (newValue as unknown) === true;
        } else if (newType === 'json') {
            try {
                parsedVal = JSON.parse(newValue);
            } catch (err) {
                toast.error('Invalid JSON syntax');
                return;
            }
        }

        setVariable(trimmedKey, parsedVal, newType, newDescription.trim());
        toast.success(`Variable "${trimmedKey}" added`);
        setNewKey('');
        setNewValue('');
        setNewDescription('');
        setIsAdding(false);
    };

    const handleApplyPreset = (preset: any) => {
        setVariable(preset.key, preset.value, preset.type, preset.description);
        toast.success(`Added preset variable "${preset.key}"`);
    };

    return (
        <aside className="flow-drawer right flow-variables-drawer">
            {/* 1. Header */}
            <div className="flow-variables-header">
                <div className="flow-variables-header-left">
                    <div className="flow-variables-icon-badge">
                        <Database size={15} />
                    </div>
                    <div className="flow-variables-header-text">
                        <div className="flow-variables-title">Workflow Variables</div>
                        <div className="flow-variables-subtitle">Dynamic parameters & data mapping</div>
                    </div>
                </div>
                <button 
                    type="button" 
                    className="flow-variables-close-btn" 
                    onClick={toggleVariables}
                    title="Close Variables Panel"
                >
                    <X size={16} />
                </button>
            </div>

            {/* 2. Scrollable Body */}
            <div className="flow-variables-body">
                {/* Search Bar */}
                <div className="flow-variables-search-wrapper">
                    <Search size={14} className="flow-variables-search-icon" />
                    <input 
                        type="text" 
                        placeholder="Search variables..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="flow-variables-search-input"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            className="flow-variables-search-clear"
                            onClick={() => setSearchQuery('')}
                            title="Clear search"
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>

                {/* Add Variable Button / Form */}
                {!isAdding ? (
                    <button 
                        type="button"
                        className="flow-variables-add-trigger-btn"
                        onClick={() => setIsAdding(true)}
                    >
                        <Plus size={14} />
                        <span>Add Workflow Variable</span>
                    </button>
                ) : (
                    <form onSubmit={handleCreateVariable} className="flow-variables-form-container">
                        <div className="flow-variables-form-header">
                            <span className="flow-variables-form-title">New Variable</span>
                            <button 
                                type="button" 
                                className="flow-variables-form-close"
                                onClick={() => setIsAdding(false)}
                            >
                                <X size={13} />
                            </button>
                        </div>

                        <div className="flow-variables-form-field">
                            <label className="flow-variables-form-label">
                                Variable Key (Name)
                            </label>
                            <input 
                                type="text"
                                placeholder="e.g. heroCharacter"
                                value={newKey}
                                onChange={(e) => setNewKey(e.target.value)}
                                className="flow-variables-form-input font-mono"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="flow-variables-form-row">
                            <div className="flow-variables-form-field">
                                <label className="flow-variables-form-label">
                                    Type
                                </label>
                                <select 
                                    value={newType}
                                    onChange={(e) => setNewType(e.target.value)}
                                    className="flow-variables-form-select"
                                >
                                    <option value="string">String</option>
                                    <option value="number">Number</option>
                                    <option value="boolean">Boolean</option>
                                    <option value="json">JSON</option>
                                </select>
                            </div>

                            <div className="flow-variables-form-field">
                                <label className="flow-variables-form-label">
                                    Default Value
                                </label>
                                {newType === 'boolean' ? (
                                    <select 
                                        value={newValue}
                                        onChange={(e) => setNewValue(e.target.value)}
                                        className="flow-variables-form-select"
                                    >
                                        <option value="true">true</option>
                                        <option value="false">false</option>
                                    </select>
                                ) : (
                                    <input 
                                        type={newType === 'number' ? 'number' : 'text'}
                                        placeholder="Value..."
                                        value={newValue}
                                        onChange={(e) => setNewValue(e.target.value)}
                                        className="flow-variables-form-input"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="flow-variables-form-field">
                            <label className="flow-variables-form-label">
                                Description (Optional)
                            </label>
                            <input 
                                type="text"
                                placeholder="Explain variable usage..."
                                value={newDescription}
                                onChange={(e) => setNewDescription(e.target.value)}
                                className="flow-variables-form-input"
                            />
                        </div>

                        <div className="flow-variables-form-actions">
                            <button 
                                type="button" 
                                className="flow-variables-form-btn-cancel"
                                onClick={() => setIsAdding(false)}
                            >
                                Cancel
                            </button>
                            <button 
                                type="submit" 
                                className="flow-variables-form-btn-submit"
                            >
                                Save Variable
                            </button>
                        </div>
                    </form>
                )}

                {/* Variables Section Header */}
                <div className="flow-variables-section-header">
                    <span className="flow-variables-section-title">Workflow Variables</span>
                    <span className="flow-variables-count-badge">{filteredVars.length}</span>
                </div>

                {/* Variable List or Empty State */}
                {filteredVars.length === 0 ? (
                    <div className="flow-variables-empty-card">
                        <div className="flow-variables-empty-icon-wrap">
                            <Database size={22} />
                        </div>
                        <div className="flow-variables-empty-title">No variables declared yet.</div>
                        <p className="flow-variables-empty-text">
                            Declare variables to parameterize prompts, models, or aspect ratios across nodes.
                        </p>

                        {/* Preset Suggestions */}
                        <div className="flow-variables-presets-container">
                            <div className="flow-variables-presets-title">
                                Suggested Presets:
                            </div>
                            <div className="flow-variables-presets-chips">
                                {PRESET_VARIABLES.map(preset => (
                                    <button
                                        key={preset.key}
                                        type="button"
                                        className="flow-variables-preset-chip"
                                        onClick={() => handleApplyPreset(preset)}
                                        title={`Add preset ${preset.key} (${preset.type})`}
                                    >
                                        <span className="flow-variables-preset-chip-plus">+</span>
                                        <span>{preset.key}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flow-variables-list">
                        {filteredVars.map((v) => (
                            <div key={v.key} className="flow-variables-card">
                                <div className="flow-variables-card-header">
                                    <div className="flow-variables-key-group">
                                        <span className="flow-variables-key-prefix">$</span>
                                        <span className="flow-variables-key-name">{v.key}</span>
                                        <span className={`flow-variables-type-tag type-${v.type}`}>
                                            {v.type}
                                        </span>
                                    </div>

                                    <div className="flow-variables-card-actions">
                                        <button
                                            type="button"
                                            className="flow-variables-action-btn"
                                            onClick={() => handleCopySyntax(v.key)}
                                            title="Copy syntax {{variables.key}}"
                                        >
                                            {copiedKey === v.key ? (
                                                <Check size={12} className="text-emerald-600" />
                                            ) : (
                                                <Copy size={12} />
                                            )}
                                        </button>
                                        <button
                                            type="button"
                                            className="flow-variables-action-btn delete"
                                            onClick={() => deleteVariable(v.key)}
                                            title="Delete variable"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>

                                <div className="flow-variables-card-value-wrap">
                                    <input 
                                        type="text"
                                        value={typeof v.value === 'object' ? JSON.stringify(v.value) : v.value}
                                        onChange={(e) => setVariable(v.key, e.target.value, v.type, v.description)}
                                        className="flow-variables-value-input"
                                        placeholder="Value..."
                                    />
                                </div>

                                {v.description && (
                                    <div className="flow-variables-card-desc">
                                        {v.description}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Interpolation Syntax Quick Reference Box */}
                <div className="flow-variables-syntax-card">
                    <div className="flow-variables-syntax-header">
                        <div className="flow-variables-syntax-title-icon">
                            <Sparkles size={14} />
                        </div>
                        <span className="flow-variables-syntax-title">Interpolation Syntax</span>
                    </div>
                    <p className="flow-variables-syntax-description">
                        Use double braces in any prompt or text input:
                    </p>
                    <div className="flow-variables-syntax-code-list">
                        {[
                            '{{variables.brandName}}',
                            '{{nodes.node_img_1.image}}',
                            '{{runtime.timestamp}}'
                        ].map((codeStr) => (
                            <button
                                key={codeStr}
                                type="button"
                                className="flow-variables-syntax-code-item"
                                onClick={() => handleCopyExample(codeStr)}
                                title={`Click to copy ${codeStr}`}
                            >
                                <code className="flow-variables-syntax-code-text">{codeStr}</code>
                                <span className="flow-variables-syntax-copy-icon">
                                    {copiedSyntax === codeStr ? (
                                        <Check size={11} className="text-emerald-600" />
                                    ) : (
                                        <Copy size={11} />
                                    )}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </aside>
    );
}
