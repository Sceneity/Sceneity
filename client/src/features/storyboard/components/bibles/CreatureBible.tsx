import React, { useState, useEffect } from 'react';
import { Plus, Sparkles, Trash2, Shield, Eye, Flame } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './CreatureBible.css';

export default function CreatureBible({ storyboardId }: any) {
    const [creatures, setCreatures] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        category: 'Creature',
        scale: 'Humanoid',
        description: '',
        vfxRequirements: '',
        referenceImageUrl: ''
    });

    const loadCreatures = async () => {
        if (!storyboardId) return;
        setIsLoading(true);
        try {
            const res = await storyboardApi.listCreatures(storyboardId);
            setCreatures(res.data || []);
        } catch (err) {
            console.error('Failed to load creatures:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCreatures();
    }, [storyboardId]);

    const handleCreate = async (e: any) => {
        e.preventDefault();
        if (!formData.name.trim()) return;

        try {
            await storyboardApi.createCreature(storyboardId, {
                ...formData,
                name: formData.name.trim(),
                referenceImages: formData.referenceImageUrl ? [formData.referenceImageUrl] : []
            });
            setFormData({
                name: '',
                category: 'Creature',
                scale: 'Humanoid',
                description: '',
                vfxRequirements: '',
                referenceImageUrl: ''
            });
            setIsCreating(false);
            toast.success(`Asset "${formData.name.trim()}" added to Bible!`);
            loadCreatures();
        } catch (err) {
            console.error('Failed to create creature/asset:', err);
            toast.error('Failed to save asset');
        }
    };

    const handleDelete = async (assetId: any) => {
        try {
            await storyboardApi.deleteCreature(assetId);
            toast.info('Asset deleted from Bible');
            loadCreatures();
        } catch (err) {
            console.error('Failed to delete asset:', err);
            toast.error('Failed to delete asset');
        }
    };

    return (
        <div className="creature-bible-container">
            <div className="creature-bible-header">
                <div>
                    <h3 className="creature-bible-title">Creatures, Androids & VFX Assets</h3>
                    <p className="creature-bible-subtitle">
                        Manages alien species, robotic droids, titans, and specialized CGI/practical assets.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className="btn-create-creature"
                >
                    <Plus size={13} />
                    <span>{isCreating ? 'Cancel' : 'Add Creature / Asset'}</span>
                </button>
            </div>

            {/* Creation Form */}
            {isCreating && (
                <form onSubmit={handleCreate} className="creature-create-card">
                    <h4 className="creature-card-form-title">New Creature or Key Asset</h4>

                    <div className="creature-form-grid-2">
                        <div className="c-field-group">
                            <label>Asset Name *</label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                                placeholder="e.g. Apex Xenomorph Swarm Leader"
                            />
                        </div>

                        <div className="c-field-group">
                            <label>Classification</label>
                            <select
                                value={formData.category}
                                onChange={(e) => setFormData(p => ({ ...p, category: e.target.value }))}
                            >
                                <option value="Creature">Creature / Monster</option>
                                <option value="Alien">Alien Species</option>
                                <option value="Robotic / Android">Robotic / Android Unit</option>
                                <option value="Mystical Asset">Mystical / Supernatural Asset</option>
                            </select>
                        </div>

                        <div className="c-field-group">
                            <label>Scale / Size</label>
                            <select
                                value={formData.scale}
                                onChange={(e) => setFormData(p => ({ ...p, scale: e.target.value }))}
                            >
                                <option value="Microscopic">Microscopic / Particle</option>
                                <option value="Small">Small (Canine, Drone size)</option>
                                <option value="Humanoid">Humanoid (6-8 ft)</option>
                                <option value="Gigantic">Gigantic (15-40 ft)</option>
                                <option value="Colossal">Colossal / Titan (100+ ft)</option>
                            </select>
                        </div>

                        <div className="c-field-group">
                            <label>Reference Image URL</label>
                            <input
                                type="url"
                                value={formData.referenceImageUrl}
                                onChange={(e) => setFormData(p => ({ ...p, referenceImageUrl: e.target.value }))}
                                placeholder="https://..."
                            />
                        </div>
                    </div>

                    <div className="c-field-group" style={{ marginTop: 8 }}>
                        <label>VFX / Simulation Requirements</label>
                        <input
                            type="text"
                            value={formData.vfxRequirements}
                            onChange={(e) => setFormData(p => ({ ...p, vfxRequirements: e.target.value }))}
                            placeholder="e.g. Bioluminescent glow, cloth simulation, digital fur, particle spore trail"
                        />
                    </div>

                    <div className="c-field-group" style={{ marginTop: 8 }}>
                        <label>Anatomy & Physical Traits</label>
                        <textarea
                            rows={2}
                            value={formData.description}
                            onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                            placeholder="Biomechanical exoskeleton, quad-jointed limbs, optical sensor cluster..."
                        />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                        <button type="button" onClick={() => setIsCreating(false)} className="btn-cancel-c">
                            Cancel
                        </button>
                        <button type="submit" className="btn-save-c">
                            Lock in Bible
                        </button>
                    </div>
                </form>
            )}

            {/* Asset Cards Grid */}
            {isLoading ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12 }}>
                    Loading creature assets...
                </div>
            ) : creatures.length === 0 ? (
                <div className="creature-empty-card">
                    <Sparkles size={32} />
                    <p>No creatures or android assets defined yet. Click "Add Creature / Asset" to define non-human entities and VFX creature rigs.</p>
                </div>
            ) : (
                <div className="creatures-grid">
                    {creatures.map((c) => (
                        <div key={c.id} className="creature-item-card">
                            <div className="creature-item-top">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div className="creature-icon-wrap">
                                        <Sparkles size={16} />
                                    </div>
                                    <div>
                                        <h4 className="c-item-name">{c.name}</h4>
                                        <span className="c-item-type">{c.category} • {c.scale}</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(c.id)}
                                    className="c-item-del-btn"
                                    title="Delete asset"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>

                            <p className="c-item-desc">{c.description || 'No anatomical traits specified.'}</p>

                            {c.vfx_requirements && (
                                <div className="c-vfx-row">
                                    <Flame size={11} style={{ flexShrink: 0, color: '#0ea5e9' }} />
                                    <span>VFX: {c.vfx_requirements}</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
