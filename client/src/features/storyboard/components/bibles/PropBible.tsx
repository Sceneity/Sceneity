import React, { useState } from 'react';
import { Plus, Package, Trash2, Tag } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './PropBible.css';

export default function PropBible({ storyboardId, props = [], characters = [], onRefresh }: any) {
    const [name, setName] = useState('');
    const [category, setCategory] = useState('Hero Prop');
    const [description, setDescription] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateProp = async (e: any) => {
        e.preventDefault();
        if (!name.trim()) return;
        try {
            await storyboardApi.createProp(storyboardId, {
                name: name.trim(),
                category,
                description: description.trim()
            });
            setName('');
            setDescription('');
            setIsCreating(false);
            toast.success('Prop added to Bible');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to create prop:', err);
            toast.error('Failed to save prop');
        }
    };

    const handleDeleteProp = async (propId: any) => {
        try {
            await storyboardApi.deleteProp(propId);
            toast.info('Prop deleted');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to delete prop:', err);
            toast.error('Failed to delete prop');
        }
    };

    return (
        <div className="prop-bible-container">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-slate-800 text-sm">Prop Bible</h3>
                    <p className="text-[11px] text-slate-500">
                        Tracks hero items, vehicles, and key narrative devices for shot continuity.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                    <Plus size={13} />
                    <span>New Prop</span>
                </button>
            </div>

            {isCreating && (
                <form onSubmit={handleCreateProp} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Prop Name</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Damascus Dagger, Neural Core USB"
                                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden"
                            >
                                <option value="Hero Prop">Hero Prop</option>
                                <option value="Weapon">Weapon</option>
                                <option value="Vehicle">Vehicle</option>
                                <option value="Gadget / Tech">Gadget / Tech</option>
                                <option value="Document">Document</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Visual Specifications</label>
                        <textarea
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. Glowing cyan LEDs along the seam, weathered brushed titanium casing, serial number etched near handle..."
                            className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden resize-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setIsCreating(false)}
                            className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200 rounded-lg"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-1.5 text-xs font-semibold bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer shadow-xs"
                        >
                            Save Prop
                        </button>
                    </div>
                </form>
            )}

            {/* Props List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {props.length === 0 ? (
                    <div className="col-span-full py-12 border border-dashed border-slate-200 rounded-xl text-center text-slate-400">
                        <Package size={28} className="mx-auto mb-2 opacity-50" />
                        <p>No props registered in the bible yet.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Register signature items to keep their visual style persistent.</p>
                    </div>
                ) : (
                    props.map((p: any) => (
                        <div key={p.id} className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col justify-between gap-2">
                            <div>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0">
                                            <Package size={14} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-slate-800 text-xs">{p.name}</h4>
                                            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                                {p.category || 'Prop'}
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteProp(p.id)}
                                        className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                                        title="Delete prop"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                                {p.description && (
                                    <p className="text-slate-600 text-[11px] mt-2 line-clamp-3">
                                        {p.description}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
