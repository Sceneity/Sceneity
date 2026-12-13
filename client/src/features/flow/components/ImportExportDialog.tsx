import React, { useState, useRef } from 'react';
import { 
    Download, Upload, X, FileJson, Check, ArrowDownCircle, ArrowUpCircle 
} from 'lucide-react';
import { useFlowStore } from '../state/useFlowStore';
import exportFlowToSceneityFile from '../utils/exportFlow';
import importFlowFromSceneityFile from '../utils/importFlow';
import { toast } from 'react-toastify';

export default function ImportExportDialog({ isOpen, onClose }: any) {
    const flowState = useFlowStore();
    const [includeVariables, setIncludeVariables] = useState(true);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<any>(null);

    if (!isOpen) return null;

    const handleExport = () => {
        exportFlowToSceneityFile(flowState, { includeVariables });
        toast.success('Workflow downloaded as .sceneity-flow.json');
        onClose();
    };

    const handleFileProcess = async (file: any) => {
        if (!file) return;
        try {
            const deserialized = await importFlowFromSceneityFile(file);
            flowState.setFlow(deserialized);
            toast.success(`Loaded "${deserialized.name}" successfully!`);
            onClose();
        } catch (err: any) {
            console.error('Import error:', err);
            toast.error(err.message || 'Failed to parse workflow file');
        }
    };

    const handleDrop = (e: any) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        handleFileProcess(file);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[#106876]/10 text-[#106876]">
                            <FileJson size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-800">Import & Export Flow</h3>
                            <p className="text-xs text-slate-500">Save your graph to a portable JSON file or load an existing pipeline</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-6">
                    {/* Export Section */}
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                        <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                            <ArrowDownCircle size={16} className="text-[#106876]" />
                            <span>Export Workflow</span>
                        </div>
                        <p className="text-xs text-slate-500">
                            Download the current nodes, connections, and configurations as a <span className="font-mono text-slate-700 font-semibold">.sceneity-flow.json</span> file.
                        </p>
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={includeVariables}
                                onChange={(e) => setIncludeVariables(e.target.checked)}
                                className="rounded text-[#106876] focus:ring-[#106876]"
                            />
                            <span>Include dynamic variables and prompt parameters</span>
                        </label>
                        <button
                            type="button"
                            onClick={handleExport}
                            className="w-full py-2 bg-[#106876] hover:bg-[#0d535f] text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition"
                        >
                            <Download size={14} />
                            <span>Download .sceneity-flow.json</span>
                        </button>
                    </div>

                    {/* Import Dropzone Section */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                            <ArrowUpCircle size={16} className="text-purple-600" />
                            <span>Import Workflow</span>
                        </div>
                        <div
                            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                                isDragging 
                                    ? 'border-[#106876] bg-[#106876]/5' 
                                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
                            }`}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".json,.sceneity-flow.json"
                                className="hidden"
                                onChange={(e) => handleFileProcess(e.target.files?.[0])}
                            />
                            <Upload size={24} className="mx-auto mb-2 text-slate-400" />
                            <p className="text-xs font-bold text-slate-700">
                                Click or drag & drop <span className="text-[#106876]">.sceneity-flow.json</span>
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                                Restores complete DAG nodes, connections, and layout.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-lg transition"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
