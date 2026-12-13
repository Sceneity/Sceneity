import React, { useState, useEffect } from 'react';
import { Plus, Car, Trash2, Shield, Wrench, Sparkles, Image as ImageIcon } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './VehicleBible.css';

export default function VehicleBible({ storyboardId }: any) {
    const [vehicles, setVehicles] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        vehicleType: 'Ground',
        description: '',
        driverOwner: '',
        color: '',
        weaponsOrMods: '',
        referenceImageUrl: ''
    });

    const loadVehicles = async () => {
        if (!storyboardId) return;
        setIsLoading(true);
        try {
            const res = await storyboardApi.listVehicles(storyboardId);
            setVehicles(res.data || []);
        } catch (err) {
            console.error('Failed to load vehicles:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadVehicles();
    }, [storyboardId]);

    const handleCreate = async (e: any) => {
        e.preventDefault();
        if (!formData.name.trim()) return;

        try {
            await storyboardApi.createVehicle(storyboardId, {
                ...formData,
                name: formData.name.trim(),
                referenceImages: formData.referenceImageUrl ? [formData.referenceImageUrl] : []
            });
            setFormData({
                name: '',
                vehicleType: 'Ground',
                description: '',
                driverOwner: '',
                color: '',
                weaponsOrMods: '',
                referenceImageUrl: ''
            });
            setIsCreating(false);
            toast.success(`Vehicle "${formData.name.trim()}" added to Bible!`);
            loadVehicles();
        } catch (err) {
            console.error('Failed to create vehicle:', err);
            toast.error('Failed to save vehicle');
        }
    };

    const handleDelete = async (vehicleId: any) => {
        try {
            await storyboardApi.deleteVehicle(vehicleId);
            toast.info('Vehicle deleted from Bible');
            loadVehicles();
        } catch (err) {
            console.error('Failed to delete vehicle:', err);
            toast.error('Failed to delete vehicle');
        }
    };

    return (
        <div className="vehicle-bible-container">
            <div className="vehicle-bible-header">
                <div>
                    <h3 className="vehicle-bible-title">Vehicles & Pursuit Craft</h3>
                    <p className="vehicle-bible-subtitle">
                        Tracks hero vehicles, aerial craft, exotic transport, and weaponized pursuit assets.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className="btn-create-vehicle"
                >
                    <Plus size={13} />
                    <span>{isCreating ? 'Cancel' : 'Add Vehicle'}</span>
                </button>
            </div>

            {/* Creation Form */}
            {isCreating && (
                <form onSubmit={handleCreate} className="vehicle-create-card">
                    <h4 className="vehicle-card-form-title">New Vehicle Specification</h4>

                    <div className="vehicle-form-grid-2">
                        <div className="v-field-group">
                            <label>Vehicle Name *</label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))}
                                placeholder="e.g. Talon Interceptor Mark II"
                            />
                        </div>

                        <div className="v-field-group">
                            <label>Category / Environment</label>
                            <select
                                value={formData.vehicleType}
                                onChange={(e) => setFormData(p => ({ ...p, vehicleType: e.target.value }))}
                            >
                                <option value="Ground">Ground (Armored, Tactical, Speed)</option>
                                <option value="Air">Air (Jets, Drones, VTOL)</option>
                                <option value="Space">Space / Orbital</option>
                                <option value="Water">Water (Submersible, Hydrofoil)</option>
                                <option value="Exotic">Exotic / Alien Craft</option>
                            </select>
                        </div>

                        <div className="v-field-group">
                            <label>Primary Operator / Driver</label>
                            <input
                                type="text"
                                value={formData.driverOwner}
                                onChange={(e) => setFormData(p => ({ ...p, driverOwner: e.target.value }))}
                                placeholder="e.g. Commander Vance"
                            />
                        </div>

                        <div className="v-field-group">
                            <label>Color Palette & Hull Finish</label>
                            <input
                                type="text"
                                value={formData.color}
                                onChange={(e) => setFormData(p => ({ ...p, color: e.target.value }))}
                                placeholder="e.g. Matte Carbon Black with Neon Cyan Trim"
                            />
                        </div>
                    </div>

                    <div className="v-field-group" style={{ marginTop: 8 }}>
                        <label>Tactical Modifications & Armament</label>
                        <input
                            type="text"
                            value={formData.weaponsOrMods}
                            onChange={(e) => setFormData(p => ({ ...p, weaponsOrMods: e.target.value }))}
                            placeholder="e.g. EMP blast emitter, reinforced kinetic ram, stealth shielding"
                        />
                    </div>

                    <div className="v-field-group" style={{ marginTop: 8 }}>
                        <label>Visual Description & Architecture</label>
                        <textarea
                            rows={2}
                            value={formData.description}
                            onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                            placeholder="Angular stealth profile, dual thruster nacelles, cockpit canopy..."
                        />
                    </div>

                    <div className="v-field-group" style={{ marginTop: 8 }}>
                        <label>Reference Image URL</label>
                        <input
                            type="url"
                            value={formData.referenceImageUrl}
                            onChange={(e) => setFormData(p => ({ ...p, referenceImageUrl: e.target.value }))}
                            placeholder="https://..."
                        />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                        <button type="button" onClick={() => setIsCreating(false)} className="btn-cancel-v">
                            Cancel
                        </button>
                        <button type="submit" className="btn-save-v">
                            Lock Vehicle in Bible
                        </button>
                    </div>
                </form>
            )}

            {/* Vehicle Cards Grid */}
            {isLoading ? (
                <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 12 }}>
                    Loading vehicle assets...
                </div>
            ) : vehicles.length === 0 ? (
                <div className="vehicle-empty-card">
                    <Car size={32} />
                    <p>No vehicles defined yet. Click "Add Vehicle" to lock hero transports, aircraft, or tactical pursuits into production.</p>
                </div>
            ) : (
                <div className="vehicles-grid">
                    {vehicles.map((v) => (
                        <div key={v.id} className="vehicle-item-card">
                            <div className="vehicle-item-top">
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div className="vehicle-icon-wrap">
                                        <Car size={16} />
                                    </div>
                                    <div>
                                        <h4 className="v-item-name">{v.name}</h4>
                                        <span className="v-item-type">{v.vehicle_type}</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(v.id)}
                                    className="v-item-del-btn"
                                    title="Delete vehicle"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>

                            <p className="v-item-desc">{v.description || 'No visual description added.'}</p>

                            <div className="v-item-meta-row">
                                {v.driver_owner && (
                                    <span className="v-meta-tag">Pilot: {v.driver_owner}</span>
                                )}
                                {v.color && (
                                    <span className="v-meta-tag">{v.color}</span>
                                )}
                            </div>

                            {v.weapons_or_mods && (
                                <div className="v-mods-row">
                                    <Shield size={11} style={{ flexShrink: 0, color: '#f59e0b' }} />
                                    <span>{v.weapons_or_mods}</span>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
