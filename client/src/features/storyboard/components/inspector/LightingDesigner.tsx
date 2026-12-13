import React from 'react';
import { LIGHTING_SETUPS_FULL } from '../../constants/storyboardConstants';
import './LightingDesigner.css';

export default function LightingDesigner({ shot, onUpdateShot }: any) {
    const lightingDesign = shot.metadata?.lightingDesign || {};

    const updateDesign = (key: any, value: any) => {
        onUpdateShot(shot.id, {
            metadata: {
                ...(shot.metadata || {}),
                lightingDesign: {
                    ...lightingDesign,
                    [key]: value
                }
            }
        });
    };

    const toggleArrayItem = (array: any, item: any) => {
        const arr = array || [];
        if (arr.includes(item)) {
            return arr.filter( (i: any) => i !== item);
        } else {
            return [...arr, item];
        }
    };

    const activeLights = lightingDesign.activeLights || [];

    const handleActiveLightChange = (light: any) => {
        updateDesign('activeLights', toggleArrayItem(activeLights, light));
    };

    return (
        <div className="lighting-controls-container">
            <div className="lighting-fields-stack">
                
                <div className="lighting-field-group">
                    <label className="lighting-label">Active Light Sources</label>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                        {['Key', 'Fill', 'Rim', 'Backlight', 'Practical', 'Sun/Moon'].map(light => (
                            <label key={light} className="lighting-checkbox-group">
                                <input 
                                    type="checkbox" 
                                    className="lighting-checkbox"
                                    checked={activeLights.includes(light)}
                                    onChange={() => handleActiveLightChange(light)}
                                />
                                <span style={{ fontSize: '11px' }}>{light}</span>
                            </label>
                        ))}
                    </div>
                </div>

                <div className="lighting-fields-row">
                    <div className="lighting-field-group">
                        <label className="lighting-label">Key Light</label>
                        <select
                            value={lightingDesign.keyLight || ''}
                            onChange={(e) => updateDesign('keyLight', e.target.value)}
                            className="lighting-select"
                        >
                            <option value="">Select Key Light...</option>
                            {LIGHTING_SETUPS_FULL.map((l) => (
                                <option key={l.id} value={l.id}>{l.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="lighting-field-group">
                        <label className="lighting-label">Fill Light</label>
                        <select
                            value={lightingDesign.fillLight || ''}
                            onChange={(e) => updateDesign('fillLight', e.target.value)}
                            className="lighting-select"
                        >
                            <option value="">Select Fill Light...</option>
                            {LIGHTING_SETUPS_FULL.map((l) => (
                                <option key={l.id} value={l.id}>{l.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="lighting-fields-row">
                    <label className="lighting-checkbox-group">
                        <input 
                            type="checkbox" 
                            className="lighting-checkbox"
                            checked={!!lightingDesign.rimLight}
                            onChange={(e) => updateDesign('rimLight', e.target.checked)}
                        />
                        <span className="lighting-label">Rim Light Active</span>
                    </label>
                    <label className="lighting-checkbox-group">
                        <input 
                            type="checkbox" 
                            className="lighting-checkbox"
                            checked={!!lightingDesign.backlight}
                            onChange={(e) => updateDesign('backlight', e.target.checked)}
                        />
                        <span className="lighting-label">Backlight Active</span>
                    </label>
                </div>

                <div className="lighting-field-group">
                    <label className="lighting-label">Practical Lights Description</label>
                    <input 
                        type="text" 
                        value={lightingDesign.practicalLights || ''}
                        onChange={(e) => updateDesign('practicalLights', e.target.value)}
                        placeholder="e.g. Desk lamp, neon sign"
                        className="lighting-input"
                    />
                </div>

                <div className="lighting-field-group">
                    <label className="lighting-label">Sun/Moon Position</label>
                    <input 
                        type="text" 
                        value={lightingDesign.sunMoonPosition || ''}
                        onChange={(e) => updateDesign('sunMoonPosition', e.target.value)}
                        placeholder="e.g. low horizon left, overhead harsh"
                        className="lighting-input"
                    />
                </div>

                <div className="lighting-fields-row">
                    <div className="lighting-field-group">
                        <label className="lighting-label">Intensity ({lightingDesign.intensity || 50}%)</label>
                        <input 
                            type="range" 
                            min="0" max="100" 
                            value={lightingDesign.intensity || 50}
                            onChange={(e) => updateDesign('intensity', Number(e.target.value))}
                            style={{ width: '100%', marginTop: '8px' }}
                        />
                    </div>

                    <div className="lighting-field-group">
                        <label className="lighting-label">Color Temperature</label>
                        <select
                            value={lightingDesign.colorTemperature || '5600K'}
                            onChange={(e) => updateDesign('colorTemperature', e.target.value)}
                            className="lighting-select"
                        >
                            <option value="2700K">2700K Warm</option>
                            <option value="3200K">3200K Tungsten</option>
                            <option value="4500K">4500K Neutral</option>
                            <option value="5600K">5600K Daylight</option>
                            <option value="6500K">6500K Cool</option>
                            <option value="Custom">Custom</option>
                        </select>
                    </div>
                </div>

                <div className="lighting-fields-row">
                    <div className="lighting-field-group">
                        <label className="lighting-label">Light Quality</label>
                        <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                            <button 
                                type="button"
                                className={`lighting-toggle-btn ${lightingDesign.quality === 'hard' ? 'active' : ''}`}
                                onClick={() => updateDesign('quality', 'hard')}
                            >
                                Hard
                            </button>
                            <button 
                                type="button"
                                className={`lighting-toggle-btn ${lightingDesign.quality === 'soft' ? 'active' : ''}`}
                                onClick={() => updateDesign('quality', 'soft')}
                            >
                                Soft
                            </button>
                        </div>
                    </div>

                    <div className="lighting-field-group">
                        <label className="lighting-label">Style / Contrast</label>
                        <div style={{ display: 'flex', gap: '4px', marginTop: '4px' }}>
                            <button 
                                type="button"
                                className={`lighting-toggle-btn ${lightingDesign.style === 'high-key' ? 'active' : ''}`}
                                onClick={() => updateDesign('style', 'high-key')}
                            >
                                High-key
                            </button>
                            <button 
                                type="button"
                                className={`lighting-toggle-btn ${lightingDesign.style === 'low-key' ? 'active' : ''}`}
                                onClick={() => updateDesign('style', 'low-key')}
                            >
                                Low-key
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
