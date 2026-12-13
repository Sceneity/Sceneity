import React, { useState, useEffect } from 'react';
import { X, Palette, Sliders, Film } from 'lucide-react';
import './VisualBibleDialog.css';

export default function VisualBibleDialog({ storyboard, isOpen, onClose, onUpdateStoryboard }: any) {
    const defaultVisualBible = {
        primaryColors: ['#ffffff', '#ffffff', '#ffffff'],
        secondaryColors: ['#ffffff', '#ffffff', '#ffffff'],
        accentColor: '#ffffff',
        contrast: 50,
        saturation: 50,
        filmGrain: 0,
        exposure: 0,
        blackLevels: 10,
        highlightRolloff: 'Medium',
        lut: 'None',
        filmStock: 'Digital Clean',
        visualReferenceNotes: ''
    };

    const [values, setValues] = useState(defaultVisualBible);

    useEffect(() => {
        if (isOpen && storyboard?.metadata?.visualBible) {
            setValues({ ...defaultVisualBible, ...storyboard.metadata.visualBible });
        } else if (isOpen) {
            setValues(defaultVisualBible);
        }
    }, [isOpen, storyboard]);

    const handleChange = (field: any, value: any) => {
        setValues(prev => ({ ...prev, [field]: value }));
    };

    const handleColorChange = (type: keyof typeof defaultVisualBible, index: number, value: any) => {
        setValues(prev => {
            const current = prev[type];
            const newColors = Array.isArray(current) ? [...current] : [];
            newColors[index] = value;
            return { ...prev, [type]: newColors };
        });
    };

    const handleSave = () => {
        onUpdateStoryboard({
            metadata: {
                ...(storyboard?.metadata || {}),
                visualBible: values
            }
        });
        onClose();
    };

    const applyPreset = (preset: any) => {
        switch (preset) {
            case 'Cyberpunk Detective':
                setValues(prev => ({
                    ...prev,
                    primaryColors: ['#000033', '#0044ff', '#ff0055'],
                    secondaryColors: ['#1a1a1a', '#00ffff', '#9900ff'],
                    accentColor: '#ff00ff',
                    contrast: 80,
                    saturation: 70,
                    filmGrain: 40,
                    exposure: -0.5,
                    blackLevels: 20,
                    highlightRolloff: 'Sharp',
                    lut: 'CineStill 800T',
                    filmStock: '35mm Film'
                }));
                break;
            case 'Golden Hour Romance':
                setValues(prev => ({
                    ...prev,
                    primaryColors: ['#ffddaa', '#ffaa55', '#cc6600'],
                    secondaryColors: ['#ffffff', '#ffcc88', '#aa4400'],
                    accentColor: '#ffbb44',
                    contrast: 40,
                    saturation: 60,
                    filmGrain: 20,
                    exposure: 0.2,
                    blackLevels: 5,
                    highlightRolloff: 'Soft',
                    lut: 'Kodak 5219',
                    filmStock: '35mm Film'
                }));
                break;
            case 'Noir Mystery':
                setValues(prev => ({
                    ...prev,
                    primaryColors: ['#000000', '#333333', '#666666'],
                    secondaryColors: ['#111111', '#444444', '#999999'],
                    accentColor: '#ffffff',
                    contrast: 90,
                    saturation: 0,
                    filmGrain: 80,
                    exposure: -0.3,
                    blackLevels: 30,
                    highlightRolloff: 'Filmic',
                    lut: 'None',
                    filmStock: '16mm Grain'
                }));
                break;
            case 'Sci-Fi Clean':
                setValues(prev => ({
                    ...prev,
                    primaryColors: ['#ffffff', '#e6f2ff', '#b3d9ff'],
                    secondaryColors: ['#cccccc', '#99ccff', '#66b3ff'],
                    accentColor: '#0088ff',
                    contrast: 60,
                    saturation: 40,
                    filmGrain: 0,
                    exposure: 0,
                    blackLevels: 5,
                    highlightRolloff: 'Sharp',
                    lut: 'ACES',
                    filmStock: 'Digital Clean'
                }));
                break;
            case 'Vintage Warmth':
                setValues(prev => ({
                    ...prev,
                    primaryColors: ['#f2e6d9', '#d9b38c', '#bf8040'],
                    secondaryColors: ['#e6ccb3', '#cc9966', '#a65926'],
                    accentColor: '#cc3300',
                    contrast: 45,
                    saturation: 45,
                    filmGrain: 50,
                    exposure: 0.1,
                    blackLevels: 15,
                    highlightRolloff: 'Soft',
                    lut: 'Fuji 8553',
                    filmStock: 'Super 8'
                }));
                break;
            default:
                break;
        }
    };

    if (!isOpen) return null;

    return (
        <div className="vb-dialog-overlay">
            <div className="vb-dialog-modal">
                {/* Header */}
                <div className="vb-dialog-header">
                    <div className="vb-header-left">
                        <div className="vb-header-icon">
                            <Palette size={18} />
                        </div>
                        <div>
                            <h2 className="vb-header-title">Visual & Color Bible</h2>
                            <p className="vb-header-desc">
                                Define the visual identity, color palette, and look for your storyboard.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="vb-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Content Body */}
                <div className="vb-dialog-body">
                    <div className="vb-dialog-grid">
                        {/* Left Column */}
                        <div className="vb-dialog-column">
                            {/* Style Presets */}
                            <div className="vb-section">
                                <h3 className="vb-section-title"><Film size={14} /> Quick Style Presets</h3>
                                <div className="vb-presets-container">
                                    {['Cyberpunk Detective', 'Golden Hour Romance', 'Noir Mystery', 'Sci-Fi Clean', 'Vintage Warmth'].map(preset => (
                                        <button
                                            key={preset}
                                            type="button"
                                            onClick={() => applyPreset(preset)}
                                            className="vb-preset-btn"
                                        >
                                            {preset}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Color Palette Section */}
                            <div className="vb-section">
                                <h3 className="vb-section-title"><Palette size={14} /> Color Palette</h3>
                                
                                <div className="vb-field-group">
                                    <label className="vb-label">Primary Colors</label>
                                    <div className="vb-color-row">
                                        {[0, 1, 2].map(i => (
                                            <div key={`prim-${i}`} className="vb-color-item">
                                                <input
                                                    type="color"
                                                    value={values.primaryColors[i]}
                                                    onChange={(e) => handleColorChange('primaryColors', i, e.target.value)}
                                                    className="vb-color-input"
                                                />
                                                <span className="vb-color-hex">{values.primaryColors[i]}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="vb-field-group">
                                    <label className="vb-label">Secondary Colors</label>
                                    <div className="vb-color-row">
                                        {[0, 1, 2].map(i => (
                                            <div key={`sec-${i}`} className="vb-color-item">
                                                <input
                                                    type="color"
                                                    value={values.secondaryColors[i]}
                                                    onChange={(e) => handleColorChange('secondaryColors', i, e.target.value)}
                                                    className="vb-color-input"
                                                />
                                                <span className="vb-color-hex">{values.secondaryColors[i]}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="vb-field-group">
                                    <label className="vb-label">Accent Color</label>
                                    <div className="vb-color-item" style={{ alignItems: 'flex-start' }}>
                                        <input
                                            type="color"
                                            value={values.accentColor}
                                            onChange={(e) => handleChange('accentColor', e.target.value)}
                                            className="vb-color-input"
                                        />
                                        <span className="vb-color-hex">{values.accentColor}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="vb-dialog-column">
                            {/* Visual Style Section */}
                            <div className="vb-section">
                                <h3 className="vb-section-title"><Sliders size={14} /> Visual Style</h3>
                                
                                <div className="vb-grid-dual">
                                    <div className="vb-field-group">
                                        <label className="vb-label">
                                            <span>Contrast</span>
                                            <span>{values.contrast}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0" max="100"
                                            value={values.contrast}
                                            onChange={(e) => handleChange('contrast', parseInt(e.target.value))}
                                            className="vb-range"
                                        />
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">
                                            <span>Saturation</span>
                                            <span>{values.saturation}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0" max="100"
                                            value={values.saturation}
                                            onChange={(e) => handleChange('saturation', parseInt(e.target.value))}
                                            className="vb-range"
                                        />
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">
                                            <span>Film Grain</span>
                                            <span>{values.filmGrain}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0" max="100"
                                            value={values.filmGrain}
                                            onChange={(e) => handleChange('filmGrain', parseInt(e.target.value))}
                                            className="vb-range"
                                        />
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">
                                            <span>Exposure</span>
                                            <span>{values.exposure}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="-2" max="2" step="0.1"
                                            value={values.exposure}
                                            onChange={(e) => handleChange('exposure', parseFloat(e.target.value))}
                                            className="vb-range"
                                        />
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">
                                            <span>Black Levels</span>
                                            <span>{values.blackLevels}</span>
                                        </label>
                                        <input
                                            type="range"
                                            min="0" max="100"
                                            value={values.blackLevels}
                                            onChange={(e) => handleChange('blackLevels', parseInt(e.target.value))}
                                            className="vb-range"
                                        />
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">Highlight Rolloff</label>
                                        <select
                                            value={values.highlightRolloff}
                                            onChange={(e) => handleChange('highlightRolloff', e.target.value)}
                                            className="vb-select"
                                        >
                                            {['Sharp', 'Medium', 'Soft', 'Filmic'].map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Film Look Section */}
                            <div className="vb-section">
                                <h3 className="vb-section-title"><Film size={14} /> Film Look & Notes</h3>
                                
                                <div className="vb-grid-dual">
                                    <div className="vb-field-group">
                                        <label className="vb-label">LUT / Look</label>
                                        <select
                                            value={values.lut}
                                            onChange={(e) => handleChange('lut', e.target.value)}
                                            className="vb-select"
                                        >
                                            {['None', 'Kodak 5219', 'Fuji 8553', 'CineStill 800T', 'ACES', 'Custom'].map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="vb-field-group">
                                        <label className="vb-label">Film Stock</label>
                                        <select
                                            value={values.filmStock}
                                            onChange={(e) => handleChange('filmStock', e.target.value)}
                                            className="vb-select"
                                        >
                                            {['Digital Clean', '35mm Film', '16mm Grain', 'Super 8', 'IMAX'].map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                                <div className="vb-field-group" style={{ marginTop: '16px' }}>
                                    <label className="vb-label">Visual Reference Notes</label>
                                    <textarea
                                        rows={3}
                                        value={values.visualReferenceNotes}
                                        onChange={(e) => handleChange('visualReferenceNotes', e.target.value)}
                                        placeholder="Add references to movies, artists, or specific visual styles..."
                                        className="vb-textarea"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="vb-dialog-footer">
                    <button
                        type="button"
                        onClick={onClose}
                        className="vb-cancel-btn"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className="vb-save-btn"
                    >
                        Save Bible
                    </button>
                </div>
            </div>
        </div>
    );
}
