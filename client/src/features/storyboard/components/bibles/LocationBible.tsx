import React, { useState } from 'react';
import { Plus, MapPin, Trash2, Sun, Moon, CloudRain } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './LocationBible.css';

export default function LocationBible({ storyboardId, locations = [], onRefresh }: any) {
    const [name, setName] = useState('');
    const [environment, setEnvironment] = useState('INT');
    const [timeOfDay, setTimeOfDay] = useState('DAY');
    const [description, setDescription] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    // Variant form state per location
    const [addingVariantLocId, setAddingVariantLocId] = useState<any>(null);
    const [variantName, setVariantName] = useState('');
    const [variantDesc, setVariantDesc] = useState('');

    const handleCreateLocation = async (e: any) => {
        e.preventDefault();
        if (!name.trim()) return;
        try {
            await storyboardApi.createLocation(storyboardId, {
                name: name.trim(),
                environment,
                time_of_day: timeOfDay,
                description: description.trim()
            });
            setName('');
            setDescription('');
            setIsCreating(false);
            toast.success('Location added to Bible');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to create location:', err);
            toast.error('Failed to save location');
        }
    };

    const handleDeleteLocation = async (locId: any) => {
        try {
            await storyboardApi.deleteLocation(locId);
            toast.info('Location deleted');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to delete location:', err);
            toast.error('Failed to delete location');
        }
    };

    const handleCreateVariant = async (e: any, locId: any) => {
        e.preventDefault();
        if (!variantName.trim()) return;
        try {
            await storyboardApi.createLocationVariant(locId, {
                variant_name: variantName.trim(),
                description: variantDesc.trim()
            });
            setVariantName('');
            setVariantDesc('');
            setAddingVariantLocId(null);
            toast.success('Variant added');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to add variant:', err);
            toast.error('Failed to add variant');
        }
    };

    const handleDeleteVariant = async (variantId: any) => {
        try {
            await storyboardApi.deleteLocationVariant(variantId);
            toast.info('Variant removed');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to delete variant:', err);
            toast.error('Failed to delete variant');
        }
    };

    return (
        <div className="location-bible-container">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-slate-800 text-sm">Location Bible</h3>
                    <p className="text-[11px] text-slate-500">
                        Defines set architecture, environments, and lighting variants across scenes.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                    <Plus size={13} />
                    <span>New Location</span>
                </button>
            </div>

            {isCreating && (
                <form onSubmit={handleCreateLocation} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-1">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Type</label>
                            <select
                                value={environment}
                                onChange={(e) => setEnvironment(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden"
                            >
                                <option value="INT">INT. (Interior)</option>
                                <option value="EXT">EXT. (Exterior)</option>
                                <option value="INT/EXT">INT/EXT</option>
                            </select>
                        </div>
                        <div className="col-span-1">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Time of Day</label>
                            <select
                                value={timeOfDay}
                                onChange={(e) => setTimeOfDay(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden"
                            >
                                <option value="DAY">DAY</option>
                                <option value="NIGHT">NIGHT</option>
                                <option value="DUSK">DUSK</option>
                                <option value="DAWN">DAWN</option>
                                <option value="GOLDEN HOUR">GOLDEN HOUR</option>
                            </select>
                        </div>
                        <div className="col-span-1">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Location Name</label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Abandoned Warehouse"
                                className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-hidden"
                            >
                            </input>
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Atmosphere & Visual Style</label>
                        <textarea
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. High industrial ceiling, exposed steel beams, dusty sunbeams through broken glass, wet concrete floor..."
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
                            Save Location
                        </button>
                    </div>
                </form>
            )}

            {/* Location List */}
            <div className="flex flex-col gap-3 max-h-[460px] overflow-y-auto pr-1">
                {locations.length === 0 ? (
                    <div className="py-12 border border-dashed border-slate-200 rounded-xl text-center text-slate-400">
                        <MapPin size={28} className="mx-auto mb-2 opacity-50" />
                        <p>No locations defined in the bible yet.</p>
                        <p className="text-[11px] text-slate-400 mt-1">Add sets to keep shot background consistency.</p>
                    </div>
                ) : (
                    locations.map((loc: any) => (
                        <div key={loc.id} className="p-3 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col gap-2.5">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-xs shrink-0">
                                        <MapPin size={15} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-800 text-xs">{loc.name}</span>
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 uppercase">
                                                {loc.environment || 'INT'} • {loc.time_of_day || 'DAY'}
                                            </span>
                                        </div>
                                        {loc.description && (
                                            <p className="text-slate-600 text-[11px] mt-0.5 line-clamp-2">
                                                {loc.description}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeleteLocation(loc.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 rounded transition-colors"
                                    title="Delete location"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>

                            {/* Variants List */}
                            <div className="pl-10 flex flex-col gap-1.5 border-t border-slate-100 pt-2">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-slate-600">Lighting & Condition Variants:</span>
                                    <button
                                        type="button"
                                        onClick={() => setAddingVariantLocId(addingVariantLocId === loc.id ? null : loc.id)}
                                        className="text-sky-600 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                                    >
                                        <Plus size={11} />
                                        <span>Add Variant</span>
                                    </button>
                                </div>

                                {addingVariantLocId === loc.id && (
                                    <form onSubmit={(e) => handleCreateVariant(e, loc.id)} className="p-2 bg-slate-50 border border-slate-200 rounded-lg flex flex-col gap-1.5">
                                        <input
                                            type="text"
                                            required
                                            value={variantName}
                                            onChange={(e) => setVariantName(e.target.value)}
                                            placeholder="Variant name (e.g. Night Fog, Power Outage, Dawn Rain)"
                                            className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs outline-hidden"
                                        />
                                        <input
                                            type="text"
                                            value={variantDesc}
                                            onChange={(e) => setVariantDesc(e.target.value)}
                                            placeholder="Specific visual overrides..."
                                            className="w-full bg-white border border-slate-200 rounded p-1.5 text-xs outline-hidden"
                                        />
                                        <div className="flex justify-end gap-1.5 mt-1">
                                            <button
                                                type="button"
                                                onClick={() => setAddingVariantLocId(null)}
                                                className="px-2 py-1 text-[11px] text-slate-500 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="px-2.5 py-1 text-[11px] bg-sky-600 text-white rounded font-medium cursor-pointer"
                                            >
                                                Add
                                            </button>
                                        </div>
                                    </form>
                                )}

                                <div className="flex flex-wrap gap-1.5">
                                    {(loc.variants || []).map((v: any) => (
                                        <div
                                            key={v.id}
                                            className="group flex items-center gap-1.5 px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-[11px] text-slate-700"
                                        >
                                            <span className="font-medium">{v.variant_name || v.name}</span>
                                            {v.description && <span className="text-slate-400 text-[10px]">({v.description})</span>}
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteVariant(v.id)}
                                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity ml-1"
                                                title="Delete variant"
                                            >
                                                <Trash2 size={10} />
                                            </button>
                                        </div>
                                    ))}
                                    {(!loc.variants || loc.variants.length === 0) && !addingVariantLocId && (
                                        <span className="text-[11px] text-slate-400 italic">No variants yet (default daylight/interior will apply).</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
