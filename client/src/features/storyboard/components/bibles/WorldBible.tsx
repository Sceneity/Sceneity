import React, { useState, useEffect } from 'react';
import {
    Globe,
    Cpu,
    Building2,
    CloudRain,
    Clock,
    Scale,
    Palette,
    Save,
    Sparkles,
    Check
} from 'lucide-react';
import { toast } from 'react-toastify';
import './WorldBible.css';

export default function WorldBible({ storyboard, onUpdateStoryboard }: any) {
    const defaultWorld = {
        worldName: 'Cyberpunk Metropolis 2098',
        timeEra: 'Late 21st Century (2098 AD)',
        geography: 'Dense coastal mega-city, multi-level skyways, sunken lower alleys',
        architecture: 'Brutalist concrete foundations overlaid with holographic neon signage and rain deflectors',
        technologyLevel: 'Autonomous aerial vehicles, neural memory cartridges, pervasive surveillance grid',
        cultureSociology: 'Corporate syndicate dominance, underground detective freelancers, street market traders',
        climateWeather: 'Perpetual acidic drizzle, heavy nighttime cloud cover, reflective wet surfaces',
        lightingPalette: 'Chiaroscuro shadows, high contrast, blue-cyan ambient, piercing hot magenta neon practicals',
        filmRules: [
            'Every exterior scene must display wet ground and rain mist',
            'No natural daylight; scenes occur in overcast twilight or deep neon night',
            'Technology is physical, tactile, and grimy, not clean minimalist sci-fi',
            'Characters always carry mechanical or optical tools, not fantasy gadgets'
        ]
    };

    const [worldData, setWorldData] = useState(() => {
        return storyboard?.metadata?.worldBible || defaultWorld;
    });

    const [newRule, setNewRule] = useState('');

    const handleChange = (field: any, value: any) => {
        setWorldData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleAddRule = (e: any) => {
        e.preventDefault();
        if (!newRule.trim()) return;
        setWorldData((prev: any) => ({
            ...prev,
            filmRules: [...(prev.filmRules || []), newRule.trim()]
        }));
        setNewRule('');
    };

    const handleRemoveRule = (index: any) => {
        setWorldData((prev: any) => ({
            ...prev,
            filmRules: prev.filmRules.filter((_: any, i: any) => i !== index)
        }));
    };

    const handleSave = () => {
        onUpdateStoryboard?.({
            metadata: {
                ...(storyboard?.metadata || {}),
                worldBible: worldData
            }
        });
        toast.success('World Bible rules saved. Inherited across all scenes!');
    };

    return (
        <div className="world-bible-container">
            <div className="world-bible-header">
                <div>
                    <h3 className="world-title">Film World Bible</h3>
                    <p className="world-subtitle">
                        Establishes foundational universe lore, technology levels, climate, and cinematic rules inherited by every generated shot.
                    </p>
                </div>

                <button type="button" onClick={handleSave} className="btn-save-world">
                    <Save size={13} />
                    <span>Save World Rules</span>
                </button>
            </div>

            {/* Core Universe Parameters */}
            <div className="world-grid-fields">
                <div className="world-field-group">
                    <label className="world-label">
                        <Globe size={12} style={{ color: '#0284c7' }} />
                        <span>World Name & Setting</span>
                    </label>
                    <input
                        type="text"
                        value={worldData.worldName}
                        onChange={(e) => handleChange('worldName', e.target.value)}
                        placeholder="e.g. Cyberpunk Metropolis 2098"
                    />
                </div>

                <div className="world-field-group">
                    <label className="world-label">
                        <Clock size={12} style={{ color: '#0284c7' }} />
                        <span>Time Period / Era</span>
                    </label>
                    <input
                        type="text"
                        value={worldData.timeEra}
                        onChange={(e) => handleChange('timeEra', e.target.value)}
                        placeholder="e.g. Late 21st Century (2098 AD)"
                    />
                </div>

                <div className="world-field-group full-width">
                    <label className="world-label">
                        <Building2 size={12} style={{ color: '#0284c7' }} />
                        <span>Architecture & Set Aesthetic</span>
                    </label>
                    <textarea
                        rows={2}
                        value={worldData.architecture}
                        onChange={(e) => handleChange('architecture', e.target.value)}
                        placeholder="Brutalist concrete structures, multi-tier skywalks, tangled cables..."
                    />
                </div>

                <div className="world-field-group full-width">
                    <label className="world-label">
                        <Cpu size={12} style={{ color: '#0284c7' }} />
                        <span>Technology Level & Society</span>
                    </label>
                    <textarea
                        rows={2}
                        value={worldData.technologyLevel}
                        onChange={(e) => handleChange('technologyLevel', e.target.value)}
                        placeholder="Autonomous hover-taxis, analog memory tapes, biometric terminals..."
                    />
                </div>

                <div className="world-field-group">
                    <label className="world-label">
                        <CloudRain size={12} style={{ color: '#0284c7' }} />
                        <span>Climate & Weather Rules</span>
                    </label>
                    <input
                        type="text"
                        value={worldData.climateWeather}
                        onChange={(e) => handleChange('climateWeather', e.target.value)}
                        placeholder="Perpetual acid rain, heavy fog, slick asphalt"
                    />
                </div>

                <div className="world-field-group">
                    <label className="world-label">
                        <Palette size={12} style={{ color: '#0284c7' }} />
                        <span>Lighting & Visual Palette</span>
                    </label>
                    <input
                        type="text"
                        value={worldData.lightingPalette}
                        onChange={(e) => handleChange('lightingPalette', e.target.value)}
                        placeholder="Deep blue-cyan ambient with hot pink/orange practicals"
                    />
                </div>
            </div>

            {/* Universal Cinematic Continuity Rules */}
            <div className="world-rules-card">
                <div className="rules-header">
                    <Scale size={14} style={{ color: '#0284c7' }} />
                    <span className="rules-card-title">Universal Film Continuity Rules</span>
                </div>
                <p className="rules-desc">
                    These rules are injected into prompt generation for every shot in this storyboard to prevent world drift.
                </p>

                <div className="rules-list">
                    {(worldData.filmRules || []).map((rule: any, idx: any) => (
                        <div key={idx} className="rule-item-row">
                            <Check size={12} style={{ color: '#10b981', flexShrink: 0 }} />
                            <span className="rule-text">{rule}</span>
                            <button
                                type="button"
                                onClick={() => handleRemoveRule(idx)}
                                className="rule-remove-btn"
                                title="Remove rule"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>

                <form onSubmit={handleAddRule} className="rule-add-form">
                    <input
                        type="text"
                        value={newRule}
                        onChange={(e) => setNewRule(e.target.value)}
                        placeholder="Add a new universal consistency rule (e.g. 'All weapons must show laser sights')..."
                    />
                    <button type="submit" className="btn-add-rule">
                        Add Rule
                    </button>
                </form>
            </div>
        </div>
    );
}
