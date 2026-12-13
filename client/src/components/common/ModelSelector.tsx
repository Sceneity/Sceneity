import React, { useEffect, useState } from 'react';
import { getModelsForModality } from '../../services/modelsService';

/**
 * Dynamic Model Selector Component
 * Supports:
 * - "Auto" mode: Intellstudio picks best model based on tier, quality, and latency
 * - "Manual" mode: User picks specific model from eligible models
 */
export default function ModelSelector({
    modality = 'image',
    selectedModel = 'auto',
    mode = 'auto',
    onSelectModel,
    onSelectMode,
    className = ''
}: any) {
    const [models, setModels] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        setLoading(true);
        getModelsForModality(modality)
            .then((list) => {
                if (mounted) {
                    setModels(list || []);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (mounted) setLoading(false);
            });
        return () => { mounted = false; };
    }, [modality]);

    const handleModeChange = (newMode: any) => {
        if (onSelectMode) onSelectMode(newMode);
        if (newMode === 'auto' && onSelectModel) {
            onSelectModel('auto');
        }
    };

    const handleModelChange = (e: any) => {
        const val = e.target.value;
        if (val === 'auto') {
            handleModeChange('auto');
        } else {
            handleModeChange('manual');
            if (onSelectModel) onSelectModel(val);
        }
    };

    return (
        <div className={`model-selector-container flex items-center gap-2 ${className}`}>
            <div className="flex items-center bg-slate-900/80 border border-slate-700/60 rounded-lg p-1 text-xs">
                <button
                    type="button"
                    onClick={() => handleModeChange('auto')}
                    className={`px-2.5 py-1 rounded transition-all font-medium flex items-center gap-1 ${
                        mode === 'auto'
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                    }`}
                >
                    <span>⚡ Auto</span>
                    <span className="text-[10px] opacity-75 hidden sm:inline">(Smart Router)</span>
                </button>

                <button
                    type="button"
                    onClick={() => handleModeChange('manual')}
                    className={`px-2.5 py-1 rounded transition-all font-medium ${
                        mode === 'manual'
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-white'
                    }`}
                >
                    <span>Manual</span>
                </button>
            </div>

            {mode === 'manual' && (
                <div className="relative">
                    <select
                        value={selectedModel || 'auto'}
                        onChange={handleModelChange}
                        disabled={loading}
                        className="bg-slate-900 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-purple-500 focus:outline-none cursor-pointer"
                    >
                        <option value="auto">⚡ Auto (Optimal)</option>
                        {models.map((m) => (
                            <option
                                key={m.id}
                                value={m.id}
                                disabled={!m.eligible || !m.available}
                            >
                                {m.name} {m.qualityLabel ? `(${m.qualityLabel})` : ''} {!m.eligible ? '🔒 Upgrade' : ''} {!m.available ? '⚠️ Offline' : ''}
                            </option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );
}
