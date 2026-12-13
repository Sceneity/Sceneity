import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Shirt, Sparkles, Check, AlertCircle, Clock, CloudRain } from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './CostumeBible.css';

export default function CostumeBible({ characters = [], storyboardId }: any) {
    const [selectedCharId, setSelectedCharId] = useState(characters[0]?.id || 'char_1');
    const [variantType, setVariantType] = useState('costume');
    const [damageState, setDamageState] = useState('pristine');
    const [costumes, setCostumes] = useState([
        {
            id: 'costume_1',
            charId: characters[0]?.id || 'char_1',
            charName: characters[0]?.name || 'Alex Morgan',
            name: 'Costume 01 (Classic Detective Trench)',
            status: 'Approved',
            items: {
                outerwear: 'Heavy black wool double-breasted trench coat with storm collar',
                top: 'Crisp pressed white cotton dress shirt',
                bottom: 'Charcoal tailored wool trousers',
                footwear: 'Scuffed black leather service boots',
                accessories: 'Silver vintage pocket watch, gun holster, leather gloves'
            },
            continuityState: 'Pristine (Shots 01–06), Wet & Rain-soaked (Shots 07–14)',
            dirtDamage: 'Slight mud on hem from alleyway, light blood smear on right cuff in Scene 4',
            scenesTracked: ['Scene 01', 'Scene 02', 'Scene 03', 'Scene 04']
        }
    ]);

    const [isCreating, setIsCreating] = useState(false);
    const [newCostumeName, setNewCostumeName] = useState('');
    const [outerwear, setOuterwear] = useState('');
    const [top, setTop] = useState('');
    const [bottom, setBottom] = useState('');
    const [footwear, setFootwear] = useState('');
    const [accessories, setAccessories] = useState('');
    const [referenceImageUrl, setReferenceImageUrl] = useState('');

    const activeChar = characters.find((c: any) => c.id === selectedCharId) || { name: 'Alex Morgan' };

    useEffect(() => {
        if (characters.length > 0 && (!selectedCharId || selectedCharId === 'char_1')) {
            setSelectedCharId(characters[0].id);
        }
    }, [characters]);

    useEffect(() => {
        if (!selectedCharId || selectedCharId === 'char_1') return;
        storyboardApi.listCharacterVariants(selectedCharId)
            .then(res => {
                const dbVariants = res.data?.data || [];
                if (dbVariants.length > 0) {
                    const mapped = dbVariants.map( (v: any) => ({
                        id: v.id,
                        charId: v.character_id,
                        charName: activeChar.name,
                        name: v.variant_name,
                        status: 'Approved',
                        items: {
                            outerwear: v.clothing_details?.outerwear || 'Specified in variant description',
                            top: v.clothing_details?.top || 'Included in costume spec',
                            bottom: v.clothing_details?.bottom || 'Included in costume spec',
                            footwear: v.clothing_details?.footwear || 'Standard boots/shoes',
                            accessories: v.clothing_details?.accessories || 'Standard gear'
                        },
                        continuityState: `Damage: ${v.damage_state || 'none'} • Variant: ${v.variant_type}`,
                        dirtDamage: v.damage_state || 'none',
                        scenesTracked: ['Scene Continuity Locked'],
                        referenceImageUrl: v.reference_image_url
                    }));
                    setCostumes(mapped);
                }
            })
            .catch(() => {});
    }, [selectedCharId]);

    const charCostumes = costumes.filter((c) => c.charId === selectedCharId || c.charName === activeChar.name);

    const handleCreate = async (e: any) => {
        e.preventDefault();
        if (!newCostumeName.trim()) return;

        const clothingDetails = {
            outerwear: outerwear || 'Tailored outerwear',
            top: top || 'Shirt/Top',
            bottom: bottom || 'Trousers/Pants',
            footwear: footwear || 'Boots/Shoes',
            accessories: accessories || 'Standard gear'
        };

        try {
            if (selectedCharId && selectedCharId !== 'char_1') {
                const res = await storyboardApi.createCharacterVariant(selectedCharId, {
                    variantName: newCostumeName.trim(),
                    variantType: variantType,
                    damageState: damageState,
                    clothingDetails: clothingDetails,
                    referenceImageUrl: referenceImageUrl.trim() || null,
                    notes: `${variantType} variant for ${activeChar.name}`
                });
                const v = res.data?.data;
                const created = {
                    id: v?.id || `costume_${Date.now()}`,
                    charId: selectedCharId,
                    charName: activeChar.name,
                    name: newCostumeName.trim(),
                    status: 'Approved',
                    items: clothingDetails,
                    continuityState: `Damage: ${damageState} • Variant: ${variantType}`,
                    dirtDamage: damageState,
                    scenesTracked: ['Scene Continuity Locked'],
                    referenceImageUrl: referenceImageUrl.trim() || null
                };
                setCostumes((prev) => [...prev, created]);
            } else {
                const created = {
                    id: `costume_${Date.now()}`,
                    charId: selectedCharId,
                    charName: activeChar.name,
                    name: newCostumeName.trim(),
                    status: 'Approved',
                    items: clothingDetails,
                    continuityState: `Damage: ${damageState} • Variant: ${variantType}`,
                    dirtDamage: damageState,
                    scenesTracked: ['Scene Continuity Locked'],
                    referenceImageUrl: referenceImageUrl.trim() || null
                };
                setCostumes((prev) => [...prev, created]);
            }

            setIsCreating(false);
            setNewCostumeName('');
            setOuterwear('');
            setTop('');
            setBottom('');
            setFootwear('');
            setAccessories('');
            setReferenceImageUrl('');
            toast.success(`Costume variant added to ${activeChar.name}'s Wardrobe Bible`);
        } catch (err) {
            console.error('Failed to save character variant:', err);
            toast.error('Failed to persist variant to server');
        }
    };

    return (
        <div className="costume-bible-container">
            <div className="costume-bible-header">
                <div>
                    <h3 className="costume-title">Costume & Wardrobe Bible</h3>
                    <p className="costume-subtitle">
                        Tracks outfits, clothing damage states, and accessories across scenes to prevent costume drift.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className="btn-new-costume"
                >
                    <Plus size={13} />
                    <span>New Costume</span>
                </button>
            </div>

            {/* Character Selector Pill Strip */}
            <div className="costume-char-picker">
                {(characters.length > 0 ? characters : [{ id: 'char_1', name: 'Alex Morgan' }]).map((c: any) => (
                    <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCharId(c.id)}
                        className={`costume-char-pill ${selectedCharId === c.id ? 'active' : ''}`}
                    >
                        <Shirt size={12} />
                        <span>{c.name}</span>
                    </button>
                ))}
            </div>

            {/* Create Form Modal / Drawer */}
            {isCreating && (
                <form onSubmit={handleCreate} className="costume-create-form">
                    <div className="form-row-2">
                        <div className="form-group">
                            <label>Costume Name</label>
                            <input
                                type="text"
                                value={newCostumeName}
                                onChange={(e) => setNewCostumeName(e.target.value)}
                                placeholder="e.g. Costume 01 (Tactical Stealth Suit)"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Variant Classification</label>
                            <select
                                value={variantType}
                                onChange={(e) => setVariantType(e.target.value)}
                                className="cb-select"
                            >
                                <option value="costume">Costume / Wardrobe Change</option>
                                <option value="damaged">Battle Damaged / Injured</option>
                                <option value="age">Age / Flashback Variant</option>
                                <option value="special_power">Superpower / VFX Transformed</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-row-2">
                        <div className="form-group">
                            <label>Damage / Distress State</label>
                            <select
                                value={damageState}
                                onChange={(e) => setDamageState(e.target.value)}
                                className="cb-select"
                            >
                                <option value="pristine">Pristine / Mint</option>
                                <option value="light_wear">Light Scuffs / Dust</option>
                                <option value="torn">Torn / Burned Fabric</option>
                                <option value="heavy_damage">Severe Battle Damage</option>
                                <option value="bloody">Wounded / Blood Smears</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Reference Image URL (Optional)</label>
                            <input
                                type="url"
                                value={referenceImageUrl}
                                onChange={(e) => setReferenceImageUrl(e.target.value)}
                                placeholder="https://... /costume-variant.jpg"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Outerwear / Coat / Armor</label>
                        <input
                            type="text"
                            value={outerwear}
                            onChange={(e) => setOuterwear(e.target.value)}
                            placeholder="Heavy reinforced ballistic vest, storm collar"
                        />
                    </div>

                    <div className="form-row-3">
                        <div className="form-group">
                            <label>Top / Shirt</label>
                            <input
                                type="text"
                                value={top}
                                onChange={(e) => setTop(e.target.value)}
                                placeholder="White pressed dress shirt"
                            />
                        </div>
                        <div className="form-group">
                            <label>Bottom / Trousers</label>
                            <input
                                type="text"
                                value={bottom}
                                onChange={(e) => setBottom(e.target.value)}
                                placeholder="Charcoal tailored trousers"
                            />
                        </div>
                        <div className="form-group">
                            <label>Footwear</label>
                            <input
                                type="text"
                                value={footwear}
                                onChange={(e) => setFootwear(e.target.value)}
                                placeholder="Scuffed black leather boots"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Accessories & Props Worn</label>
                        <input
                            type="text"
                            value={accessories}
                            onChange={(e) => setAccessories(e.target.value)}
                            placeholder="Silver pocket watch, shoulder holster, leather gloves"
                        />
                    </div>

                    <div className="form-actions-right">
                        <button type="button" onClick={() => setIsCreating(false)} className="btn-cancel">
                            Cancel
                        </button>
                        <button type="submit" className="btn-save">
                            Save Costume
                        </button>
                    </div>
                </form>
            )}

            {/* Costume Cards List */}
            <div className="costumes-cards-grid">
                {charCostumes.map((costume) => (
                    <div key={costume.id} className="costume-card">
                        <div className="costume-card-header">
                            <div>
                                <span className="costume-card-name">{costume.name}</span>
                                <span className="costume-card-char">Worn by {costume.charName}</span>
                            </div>
                            <span className="costume-approved-badge">
                                <Check size={11} />
                                <span>{costume.status}</span>
                            </span>
                        </div>

                        {/* Breakdown items */}
                        <div className="costume-items-breakdown">
                            <div className="costume-item-row">
                                <span className="item-label">Outerwear:</span>
                                <span className="item-val">{costume.items.outerwear}</span>
                            </div>
                            <div className="costume-item-row">
                                <span className="item-label">Top:</span>
                                <span className="item-val">{costume.items.top}</span>
                            </div>
                            <div className="costume-item-row">
                                <span className="item-label">Bottom:</span>
                                <span className="item-val">{costume.items.bottom}</span>
                            </div>
                            <div className="costume-item-row">
                                <span className="item-label">Boots:</span>
                                <span className="item-val">{costume.items.footwear}</span>
                            </div>
                            <div className="costume-item-row">
                                <span className="item-label">Accessories:</span>
                                <span className="item-val">{costume.items.accessories}</span>
                            </div>
                        </div>

                        {/* Continuity state & Damage */}
                        <div className="costume-continuity-strip">
                            <div className="continuity-indicator">
                                <CloudRain size={11} style={{ color: '#0284c7' }} />
                                <span>State: {costume.continuityState}</span>
                            </div>
                            <div className="continuity-indicator">
                                <AlertCircle size={11} style={{ color: '#f59e0b' }} />
                                <span>Distress: {costume.dirtDamage}</span>
                            </div>
                        </div>

                        {/* Tracked scenes */}
                        <div className="costume-scenes-row">
                            <span className="scenes-label">Tracked in Scenes:</span>
                            <div className="scenes-badges">
                                {costume.scenesTracked.map((sc, i) => (
                                    <span key={i} className="scene-track-pill">{sc}</span>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
