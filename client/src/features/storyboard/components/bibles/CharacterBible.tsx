import React, { useState } from 'react';
import {
    Plus,
    User,
    Trash2,
    ChevronDown,
    Sparkles,
    Shirt,
    Brain,
    Image as ImageIcon,
    ShieldCheck,
    Check,
    Camera
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './CharacterBible.css';

export default function CharacterBible({ storyboardId, characters = [], onRefresh }: any) {
    const initialFormState = {
        name: '',
        age: '',
        gender: 'Female',
        role: 'Protagonist',
        faceDescription: '',
        hair: '',
        skinTone: '',
        bodyType: 'Average',
        height: '',
        distinguishingFeatures: '',
        primaryClothing: '',
        accessories: '',
        colorPalette: '',
        personality: '',
        background: '',
        motivation: '',
        relationships: '',
        voiceDescription: '',
        defaultEmotion: 'Neutral',
        characterArc: '',
        faceReference: '',
        bodyReference: ''
    };

    const [formData, setFormData] = useState(initialFormState);
    const [isCreating, setIsCreating] = useState(false);
    const [expandedCards, setExpandedCards] = useState<Record<string, any>>({});
    const [openSections, setOpenSections] = useState<Record<string, boolean>>({
        physical: false,
        wardrobe: false,
        depth: false,
        images: false
    });

    const handleChange = (field: any, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const toggleSection = (section: any) => {
        setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
    };

    const toggleCard = (id: any) => {
        setExpandedCards(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleCreateCharacter = async (e: any) => {
        e.preventDefault();
        if (!formData.name.trim()) return;
        try {
            await storyboardApi.createCharacter(storyboardId, {
                ...formData,
                name: formData.name.trim(),
            });
            setFormData(initialFormState);
            setIsCreating(false);
            toast.success(`Character "${formData.name.trim()}" locked in Bible`);
            onRefresh?.();
        } catch (err) {
            console.error('Failed to create character:', err);
            toast.error('Failed to save character');
        }
    };

    const handleDeleteCharacter = async (charId: any) => {
        try {
            await storyboardApi.deleteCharacter(charId);
            toast.info('Character deleted from Bible');
            onRefresh?.();
        } catch (err) {
            console.error('Failed to delete character:', err);
            toast.error('Failed to delete character');
        }
    };

    const getRoleClass = (role = '') => {
        const lower = role.toLowerCase();
        if (lower.includes('protagonist')) return 'cb-role-protagonist';
        if (lower.includes('antagonist') || lower.includes('villain')) return 'cb-role-antagonist';
        if (lower.includes('supporting') || lower.includes('mentor') || lower.includes('interest')) return 'cb-role-supporting';
        return 'cb-role-other';
    };

    const countPhysicalFields = () => {
        let count = 0;
        if (formData.faceDescription) count++;
        if (formData.hair) count++;
        if (formData.skinTone) count++;
        if (formData.bodyType && formData.bodyType !== 'Average') count++;
        if (formData.height) count++;
        if (formData.distinguishingFeatures) count++;
        return count;
    };

    const countWardrobeFields = () => {
        let count = 0;
        if (formData.primaryClothing) count++;
        if (formData.accessories) count++;
        if (formData.colorPalette) count++;
        return count;
    };

    const countDepthFields = () => {
        let count = 0;
        if (formData.personality) count++;
        if (formData.background) count++;
        if (formData.motivation) count++;
        if (formData.characterArc) count++;
        if (formData.relationships) count++;
        if (formData.voiceDescription) count++;
        return count;
    };

    const countImageFields = () => {
        let count = 0;
        if (formData.faceReference) count++;
        if (formData.bodyReference) count++;
        return count;
    };

    return (
        <div className="character-bible-container">
            {/* Header */}
            <div className="cb-header">
                <div className="cb-header-title-wrap">
                    <div className="cb-header-title-row">
                        <h3 className="cb-header-title">Character Continuity Bible</h3>
                        <span className="cb-header-badge">
                            <ShieldCheck size={11} />
                            <span>Identity Locked</span>
                        </span>
                    </div>
                    <p className="cb-header-desc">
                        Locks facial traits, signature wardrobes, and art styles to eliminate AI character drift across all scene shots.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreating(!isCreating)}
                    className={`cb-new-btn ${isCreating ? 'active' : ''}`}
                >
                    <Plus size={14} />
                    <span>{isCreating ? 'Close Form' : 'New Character'}</span>
                </button>
            </div>

            {/* Creation Form */}
            {isCreating && (
                <form onSubmit={handleCreateCharacter} className="cb-form">
                    <div className="cb-form-banner">
                        <div className="cb-form-banner-title">
                            <User size={15} className="text-sky-600" />
                            <span>Register New Character</span>
                        </div>
                        <span className="text-[11px] text-slate-400">Step 1 of 1: Identity Profile</span>
                    </div>

                    {/* 1. Primary Identity */}
                    <div className="cb-form-grid">
                        <div className="cb-col-span-6 cb-field-group">
                            <label className="cb-label">
                                Character Name <span className="cb-label-req">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => handleChange('name', e.target.value)}
                                placeholder="e.g. Elena Vance"
                                className="cb-input"
                                autoFocus
                            />
                        </div>

                        <div className="cb-col-span-2 cb-field-group">
                            <label className="cb-label">Age</label>
                            <input
                                type="number"
                                value={formData.age}
                                onChange={(e) => handleChange('age', e.target.value)}
                                placeholder="e.g. 28"
                                className="cb-input"
                            />
                        </div>

                        <div className="cb-col-span-2 cb-field-group">
                            <label className="cb-label">Gender</label>
                            <select
                                value={formData.gender}
                                onChange={(e) => handleChange('gender', e.target.value)}
                                className="cb-select"
                            >
                                <option value="Female">Female</option>
                                <option value="Male">Male</option>
                                <option value="Non-Binary">Non-Binary</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div className="cb-col-span-2 cb-field-group">
                            <label className="cb-label">Role / Archetype</label>
                            <select
                                value={formData.role}
                                onChange={(e) => handleChange('role', e.target.value)}
                                className="cb-select"
                            >
                                {['Protagonist', 'Antagonist', 'Supporting', 'Mentor', 'Love Interest', 'Comic Relief', 'Villain', 'Anti-Hero', 'Narrator', 'Extra'].map(r => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* 2. Physical Appearance Accordion */}
                    <div className={`cb-accordion ${openSections.physical ? 'is-open' : ''}`}>
                        <button
                            type="button"
                            onClick={() => toggleSection('physical')}
                            className="cb-accordion-header"
                        >
                            <div className="cb-accordion-header-left">
                                <div className="cb-accordion-icon-wrap">
                                    <Sparkles size={13} />
                                </div>
                                <span className="cb-accordion-title">Physical Appearance & Facial Features</span>
                                <span className="cb-accordion-subtitle">— face, hair, build, traits</span>
                            </div>
                            <div className="cb-accordion-header-right">
                                {countPhysicalFields() > 0 ? (
                                    <span className="cb-accordion-pill has-data">{countPhysicalFields()} set</span>
                                ) : (
                                    <span className="cb-accordion-pill">Optional</span>
                                )}
                                <ChevronDown size={14} className={`cb-chevron ${openSections.physical ? 'rotated' : ''}`} />
                            </div>
                        </button>

                        {openSections.physical && (
                            <div className="cb-accordion-body">
                                <div className="cb-form-grid">
                                    <div className="cb-col-span-12 cb-field-group">
                                        <label className="cb-label">Detailed Facial Description</label>
                                        <textarea
                                            rows={2}
                                            value={formData.faceDescription}
                                            onChange={e => handleChange('faceDescription', e.target.value)}
                                            placeholder="e.g. High cheekbones, sharp jawline, slight scar over left eyebrow, emerald eyes..."
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-3 cb-field-group">
                                        <label className="cb-label">Hair (Color & Style)</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Dark wavy bob, raven black"
                                            value={formData.hair}
                                            onChange={e => handleChange('hair', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-3 cb-field-group">
                                        <label className="cb-label">Skin Tone / Ethnicity</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Warm olive, sun-tanned"
                                            value={formData.skinTone}
                                            onChange={e => handleChange('skinTone', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-3 cb-field-group">
                                        <label className="cb-label">Body Build</label>
                                        <select
                                            value={formData.bodyType}
                                            onChange={e => handleChange('bodyType', e.target.value)}
                                            className="cb-select"
                                        >
                                            {['Slim', 'Athletic', 'Average', 'Muscular', 'Heavy', 'Petite', 'Tall'].map(b => (
                                                <option key={b} value={b}>{b}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="cb-col-span-3 cb-field-group">
                                        <label className="cb-label">Height</label>
                                        <input
                                            type="text"
                                            placeholder='e.g. 5&#39;8" (173cm)'
                                            value={formData.height}
                                            onChange={e => handleChange('height', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-12 cb-field-group">
                                        <label className="cb-label">Distinguishing Physical Features</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Forearm tattoo of a compass, freckles across nose bridge"
                                            value={formData.distinguishingFeatures}
                                            onChange={e => handleChange('distinguishingFeatures', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 3. Wardrobe & Style Accordion */}
                    <div className={`cb-accordion ${openSections.wardrobe ? 'is-open' : ''}`}>
                        <button
                            type="button"
                            onClick={() => toggleSection('wardrobe')}
                            className="cb-accordion-header"
                        >
                            <div className="cb-accordion-header-left">
                                <div className="cb-accordion-icon-wrap">
                                    <Shirt size={13} />
                                </div>
                                <span className="cb-accordion-title">Wardrobe & Style Continuity</span>
                                <span className="cb-accordion-subtitle">— outfits, palettes, accessories</span>
                            </div>
                            <div className="cb-accordion-header-right">
                                {countWardrobeFields() > 0 ? (
                                    <span className="cb-accordion-pill has-data">{countWardrobeFields()} set</span>
                                ) : (
                                    <span className="cb-accordion-pill">Optional</span>
                                )}
                                <ChevronDown size={14} className={`cb-chevron ${openSections.wardrobe ? 'rotated' : ''}`} />
                            </div>
                        </button>

                        {openSections.wardrobe && (
                            <div className="cb-accordion-body">
                                <div className="cb-form-grid">
                                    <div className="cb-col-span-12 cb-field-group">
                                        <label className="cb-label">Primary Outfit / Costume</label>
                                        <textarea
                                            rows={2}
                                            value={formData.primaryClothing}
                                            onChange={e => handleChange('primaryClothing', e.target.value)}
                                            placeholder="e.g. Weathered distressed leather jacket over a charcoal henley, dark cargo trousers, combat boots"
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Signature Accessories</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Silver signet ring, vintage aviator sunglasses"
                                            value={formData.accessories}
                                            onChange={e => handleChange('accessories', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Wardrobe Color Palette</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Charcoal, weathered earth brown, deep navy accents"
                                            value={formData.colorPalette}
                                            onChange={e => handleChange('colorPalette', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 4. Character Depth & Psychology Accordion */}
                    <div className={`cb-accordion ${openSections.depth ? 'is-open' : ''}`}>
                        <button
                            type="button"
                            onClick={() => toggleSection('depth')}
                            className="cb-accordion-header"
                        >
                            <div className="cb-accordion-header-left">
                                <div className="cb-accordion-icon-wrap">
                                    <Brain size={13} />
                                </div>
                                <span className="cb-accordion-title">Character Psychology & Story Arc</span>
                                <span className="cb-accordion-subtitle">— motivations, emotions, backstory</span>
                            </div>
                            <div className="cb-accordion-header-right">
                                {countDepthFields() > 0 ? (
                                    <span className="cb-accordion-pill has-data">{countDepthFields()} set</span>
                                ) : (
                                    <span className="cb-accordion-pill">Optional</span>
                                )}
                                <ChevronDown size={14} className={`cb-chevron ${openSections.depth ? 'rotated' : ''}`} />
                            </div>
                        </button>

                        {openSections.depth && (
                            <div className="cb-accordion-body">
                                <div className="cb-form-grid">
                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Personality & Temperament</label>
                                        <textarea
                                            rows={2}
                                            value={formData.personality}
                                            onChange={e => handleChange('personality', e.target.value)}
                                            placeholder="e.g. Analytical, guarded, quick-witted, reluctant leader..."
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Core Motivation / Desire</label>
                                        <textarea
                                            rows={2}
                                            value={formData.motivation}
                                            onChange={e => handleChange('motivation', e.target.value)}
                                            placeholder="e.g. Seeks redemption for a past covert mission that went wrong..."
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-12 cb-field-group">
                                        <label className="cb-label">Backstory & Context</label>
                                        <textarea
                                            rows={2}
                                            value={formData.background}
                                            onChange={e => handleChange('background', e.target.value)}
                                            placeholder="e.g. Former naval intelligence analyst who retreated to an off-grid sanctuary..."
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-12 cb-field-group">
                                        <label className="cb-label">Character Arc Progression</label>
                                        <textarea
                                            rows={1}
                                            placeholder="Starts cynical and isolated → Confronts past → Sacrifices pride for the team"
                                            value={formData.characterArc}
                                            onChange={e => handleChange('characterArc', e.target.value)}
                                            className="cb-textarea"
                                        />
                                    </div>

                                    <div className="cb-col-span-4 cb-field-group">
                                        <label className="cb-label">Key Relationships</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Distrusted partner of Marcus"
                                            value={formData.relationships}
                                            onChange={e => handleChange('relationships', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-4 cb-field-group">
                                        <label className="cb-label">Voice / Tone</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Low, calm, deliberate cadence"
                                            value={formData.voiceDescription}
                                            onChange={e => handleChange('voiceDescription', e.target.value)}
                                            className="cb-input"
                                        />
                                    </div>

                                    <div className="cb-col-span-4 cb-field-group">
                                        <label className="cb-label">Default Emotion</label>
                                        <select
                                            value={formData.defaultEmotion}
                                            onChange={e => handleChange('defaultEmotion', e.target.value)}
                                            className="cb-select"
                                        >
                                            {['Neutral', 'Calm', 'Tense', 'Happy', 'Sad', 'Angry', 'Fearful', 'Determined', 'Mysterious', 'Melancholic'].map(e => (
                                                <option key={e} value={e}>{e}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 5. Reference Images Accordion */}
                    <div className={`cb-accordion ${openSections.images ? 'is-open' : ''}`}>
                        <button
                            type="button"
                            onClick={() => toggleSection('images')}
                            className="cb-accordion-header"
                        >
                            <div className="cb-accordion-header-left">
                                <div className="cb-accordion-icon-wrap">
                                    <ImageIcon size={13} />
                                </div>
                                <span className="cb-accordion-title">Visual References & Consistency URLs</span>
                                <span className="cb-accordion-subtitle">— face close-up, full turnaround</span>
                            </div>
                            <div className="cb-accordion-header-right">
                                {countImageFields() > 0 ? (
                                    <span className="cb-accordion-pill has-data">{countImageFields()} linked</span>
                                ) : (
                                    <span className="cb-accordion-pill">Optional</span>
                                )}
                                <ChevronDown size={14} className={`cb-chevron ${openSections.images ? 'rotated' : ''}`} />
                            </div>
                        </button>

                        {openSections.images && (
                            <div className="cb-accordion-body">
                                <div className="cb-form-grid">
                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Face Reference URL</label>
                                        <input
                                            type="url"
                                            placeholder="https://... /face-reference.jpg"
                                            value={formData.faceReference}
                                            onChange={e => handleChange('faceReference', e.target.value)}
                                            className="cb-input"
                                        />
                                        {formData.faceReference && (
                                            <div className="cb-img-preview-box">
                                                <img
                                                    src={formData.faceReference}
                                                    alt="Face reference"
                                                    className="cb-img-preview-thumb"
                                                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                />
                                                <span className="cb-img-preview-text">Face reference preview loaded</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="cb-col-span-6 cb-field-group">
                                        <label className="cb-label">Full Body Reference URL</label>
                                        <input
                                            type="url"
                                            placeholder="https://... /body-reference.jpg"
                                            value={formData.bodyReference}
                                            onChange={e => handleChange('bodyReference', e.target.value)}
                                            className="cb-input"
                                        />
                                        {formData.bodyReference && (
                                            <div className="cb-img-preview-box">
                                                <img
                                                    src={formData.bodyReference}
                                                    alt="Body reference"
                                                    className="cb-img-preview-thumb"
                                                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                />
                                                <span className="cb-img-preview-text">Body reference preview loaded</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Form Buttons */}
                    <div className="cb-form-actions">
                        <button
                            type="button"
                            onClick={() => setIsCreating(false)}
                            className="cb-btn-cancel"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="cb-btn-save"
                        >
                            <Check size={14} />
                            <span>Save & Lock Character</span>
                        </button>
                    </div>
                </form>
            )}

            {/* Characters List or Empty State */}
            <div className="cb-list">
                {characters.length === 0 ? (
                    <div className="cb-empty-state">
                        <div className="cb-empty-icon-circle">
                            <User size={22} />
                        </div>
                        <h4 className="cb-empty-title">No characters registered yet</h4>
                        <p className="cb-empty-desc">
                            Register characters to lock their facial geometry, signature wardrobe, and visual palette. All generated storyboard shots will inherit these traits without prompt drift.
                        </p>
                        {!isCreating && (
                            <button
                                type="button"
                                onClick={() => setIsCreating(true)}
                                className="cb-empty-cta"
                            >
                                <Plus size={14} />
                                <span>Register First Character</span>
                            </button>
                        )}
                    </div>
                ) : (
                    characters.map((char: any) => {
                        const isExpanded = !!expandedCards[char.id];
                        const initials = char.name
                            ? char.name.split(' ').map( (n: any) => n[0]).join('').substring(0, 2).toUpperCase()
                            : '?';

                        return (
                            <div key={char.id} className="cb-card">
                                {/* Card Header */}
                                <div className="cb-card-header" onClick={() => toggleCard(char.id)}>
                                    <div className="cb-card-left">
                                        <div className="cb-avatar">
                                            {char.faceReference ? (
                                                <img
                                                    src={char.faceReference}
                                                    alt={char.name}
                                                    className="cb-avatar-img"
                                                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                                                />
                                            ) : (
                                                <span className="cb-avatar-initials">{initials}</span>
                                            )}
                                        </div>

                                        <div className="cb-card-info">
                                            <div className="cb-card-name-row">
                                                <span className="cb-card-name">{char.name}</span>
                                                <span className={`cb-role-badge ${getRoleClass(char.role)}`}>
                                                    {char.role || 'Character'}
                                                </span>
                                                {char.age && (
                                                    <span className="cb-meta-tag">{char.age} yrs</span>
                                                )}
                                                {char.gender && (
                                                    <span className="cb-meta-tag">{char.gender}</span>
                                                )}
                                            </div>

                                            {!isExpanded && (
                                                <p className="cb-card-preview-text">
                                                    {char.faceDescription || char.primaryClothing || char.personality || char.description || 'Continuity profile registered.'}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="cb-card-actions">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (window.confirm(`Delete "${char.name}" from Character Bible?`)) {
                                                    handleDeleteCharacter(char.id);
                                                }
                                            }}
                                            className="cb-card-btn-delete"
                                            title="Delete character"
                                        >
                                            <Trash2 size={13} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleCard(char.id);
                                            }}
                                            className="cb-card-btn-toggle"
                                            title={isExpanded ? 'Collapse' : 'Expand'}
                                        >
                                            <ChevronDown size={14} className={`cb-chevron ${isExpanded ? 'rotated' : ''}`} />
                                        </button>
                                    </div>
                                </div>

                                {/* Expanded Details */}
                                {isExpanded && (
                                    <div className="cb-card-details">
                                        {/* Row 1: Appearance & Wardrobe */}
                                        <div className="cb-details-grid">
                                            <div className="cb-details-box">
                                                <span className="cb-details-box-label">Facial & Physical Definition</span>
                                                <span className="cb-details-box-val">
                                                    {char.faceDescription || 'No detailed facial description specified.'}
                                                </span>
                                                {(char.hair || char.skinTone || char.bodyType || char.height || char.distinguishingFeatures) && (
                                                    <div className="cb-traits-row">
                                                        {char.hair && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Hair:</span> {char.hair}
                                                            </span>
                                                        )}
                                                        {char.skinTone && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Skin:</span> {char.skinTone}
                                                            </span>
                                                        )}
                                                        {char.bodyType && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Build:</span> {char.bodyType}
                                                            </span>
                                                        )}
                                                        {char.height && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Height:</span> {char.height}
                                                            </span>
                                                        )}
                                                        {char.distinguishingFeatures && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Trait:</span> {char.distinguishingFeatures}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="cb-details-box">
                                                <span className="cb-details-box-label">Wardrobe & Signature Style</span>
                                                <span className="cb-details-box-val">
                                                    {char.primaryClothing || 'No specific primary outfit specified.'}
                                                </span>
                                                {(char.accessories || char.colorPalette) && (
                                                    <div className="cb-traits-row">
                                                        {char.accessories && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Accessories:</span> {char.accessories}
                                                            </span>
                                                        )}
                                                        {char.colorPalette && (
                                                            <span className="cb-trait-chip">
                                                                <span className="cb-trait-chip-key">Palette:</span> {char.colorPalette}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Row 2: Character Depth & Story Details */}
                                        {(char.personality || char.motivation || char.background || char.characterArc || char.relationships || char.voiceDescription || char.defaultEmotion) && (
                                            <div className="cb-details-grid">
                                                {char.personality && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Personality</span>
                                                        <span className="cb-details-box-val">{char.personality}</span>
                                                    </div>
                                                )}
                                                {char.motivation && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Motivation</span>
                                                        <span className="cb-details-box-val">{char.motivation}</span>
                                                    </div>
                                                )}
                                                {char.background && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Backstory</span>
                                                        <span className="cb-details-box-val">{char.background}</span>
                                                    </div>
                                                )}
                                                {char.characterArc && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Story Arc</span>
                                                        <span className="cb-details-box-val">{char.characterArc}</span>
                                                    </div>
                                                )}
                                                {char.relationships && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Key Relationships</span>
                                                        <span className="cb-details-box-val">{char.relationships}</span>
                                                    </div>
                                                )}
                                                {char.voiceDescription && (
                                                    <div className="cb-details-box">
                                                        <span className="cb-details-box-label">Voice / Tone</span>
                                                        <span className="cb-details-box-val">{char.voiceDescription}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Multi-Angle Turnaround & Reference Pack */}
                                        <div className="cb-turnaround-box">
                                            <div className="cb-turnaround-header">
                                                <span className="cb-turnaround-title">
                                                    <Camera size={13} className="text-sky-600" />
                                                    Multi-Angle Turnaround & Expressions Consistency Pack
                                                </span>
                                                <span className="cb-turnaround-badge">
                                                    Continuity Model v4.2
                                                </span>
                                            </div>

                                            <div className="cb-turnaround-grid">
                                                {[
                                                    { label: 'Front View', icon: '👤', state: char.faceReference ? 'Linked' : 'Ready' },
                                                    { label: 'Side Profile', icon: '👤', state: 'Ready' },
                                                    { label: 'Back 3/4', icon: '👤', state: 'Ready' },
                                                    { label: 'Face Close-Up', icon: '🙂', state: char.faceReference ? 'Linked' : 'Ready' },
                                                    { label: '6 Expressions', icon: '🎭', state: 'Synced' },
                                                    { label: 'Action Poses', icon: '🏃', state: 'Ready' }
                                                ].map((item, idx) => (
                                                    <div key={idx} className="cb-turnaround-item">
                                                        <span className="cb-turnaround-item-icon">{item.icon}</span>
                                                        <span className="cb-turnaround-item-label">{item.label}</span>
                                                        <span className={`cb-turnaround-item-status ${item.state === 'Linked' || item.state === 'Synced' ? 'active' : ''}`}>
                                                            {item.state}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
