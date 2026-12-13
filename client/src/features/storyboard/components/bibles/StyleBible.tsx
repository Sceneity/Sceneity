import React, { useState, useEffect } from 'react';
import {
    Palette,
    Camera,
    Sliders,
    Film,
    Sparkles,
    Check,
    Save
} from 'lucide-react';
import { toast } from 'react-toastify';
import './StyleBible.css';

export default function StyleBible({ storyboard, onUpdateStoryboard }: any) {
    const defaultStyle = {
        cameraLanguage: '35mm anamorphic primes, slow motivated camera movements, heavy physical blocking',
        lensLanguage: 'Cooke Anamorphic /i Full Frame Plus, 35mm & 50mm, creamy oval bokeh',
        framingPhilosophy: 'Wide headroom, asymmetrical negative space, subject isolated in frame left',
        lightingPhilosophy: 'Low-key chiaroscuro, 8:1 contrast ratio, high directional practical sources',
        colorPalettePrimary: ['#040d1a', '#0284c7', '#f59e0b'],
        colorPaletteSecondary: ['#0f172a', '#38bdf8', '#fbbf24'],
        contrastLevel: 80,
        saturationLevel: 45,
        temperatureBias: -10, // cool cyan bias
        filmGrain: 'Kodak 5219 35mm Subtle',
        textureLook: 'Anamorphic Streak & Halation',
        artDirection: 'Cinematic Neo-Noir Photorealistic'
    };

    const [styleData, setStyleData] = useState(() => {
        return storyboard?.metadata?.styleBible || defaultStyle;
    });

    const handleChange = (field: any, value: any) => {
        setStyleData((prev: any) => ({ ...prev, [field]: value }));
    };

    const handleSave = () => {
        onUpdateStoryboard?.({
            metadata: {
                ...(storyboard?.metadata || {}),
                styleBible: styleData
            }
        });
        toast.success('Style Bible visual rules updated across project.');
    };

    return (
        <div className="style-bible-container">
            <div className="style-bible-header">
                <div>
                    <h3 className="style-title">Style Bible & Visual Identity</h3>
                    <p className="style-subtitle">
                        Controls the visual DNA of the film: camera grammar, lenses, color grading, and texture.
                    </p>
                </div>

                <button type="button" onClick={handleSave} className="btn-save-style">
                    <Save size={13} />
                    <span>Save Style Bible</span>
                </button>
            </div>

            {/* 1. Cinematography Section */}
            <div className="style-section-card">
                <div className="section-head-flex">
                    <Camera size={14} style={{ color: '#0284c7' }} />
                    <span className="section-title">Cinematography & Optical Grammar</span>
                </div>

                <div className="style-fields-grid-2">
                    <div className="field-group">
                        <label>Camera Language</label>
                        <textarea
                            rows={2}
                            value={styleData.cameraLanguage}
                            onChange={(e) => handleChange('cameraLanguage', e.target.value)}
                            placeholder="Slow motivated push-ins, low eye-level angles..."
                        />
                    </div>
                    <div className="field-group">
                        <label>Lens Language & Optical Character</label>
                        <textarea
                            rows={2}
                            value={styleData.lensLanguage}
                            onChange={(e) => handleChange('lensLanguage', e.target.value)}
                            placeholder="Anamorphic primes, oval bokeh, subtle barrel distortion..."
                        />
                    </div>
                    <div className="field-group">
                        <label>Framing & Composition</label>
                        <input
                            type="text"
                            value={styleData.framingPhilosophy}
                            onChange={(e) => handleChange('framingPhilosophy', e.target.value)}
                            placeholder="Wide headroom, asymmetrical negative space..."
                        />
                    </div>
                    <div className="field-group">
                        <label>Lighting Philosophy</label>
                        <input
                            type="text"
                            value={styleData.lightingPhilosophy}
                            onChange={(e) => handleChange('lightingPhilosophy', e.target.value)}
                            placeholder="Low-key chiaroscuro, warm tungsten practicals..."
                        />
                    </div>
                </div>
            </div>

            {/* 2. Color & Palette Section */}
            <div className="style-section-card">
                <div className="section-head-flex">
                    <Palette size={14} style={{ color: '#0284c7' }} />
                    <span className="section-title">Color Palette & Contrast</span>
                </div>

                <div className="palette-swatches-row">
                    <div className="swatch-group">
                        <span className="swatch-label">Primary Color Swatches:</span>
                        <div className="swatches-list">
                            {(styleData.colorPalettePrimary || []).map((col: any, i: any) => (
                                <div key={i} className="color-swatch-box" style={{ background: col }}>
                                    <span>{col}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="swatch-group">
                        <span className="swatch-label">Secondary / Practical Accents:</span>
                        <div className="swatches-list">
                            {(styleData.colorPaletteSecondary || []).map((col: any, i: any) => (
                                <div key={i} className="color-swatch-box" style={{ background: col }}>
                                    <span>{col}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="style-sliders-grid-3">
                    <div className="slider-box">
                        <div className="slider-header-flex">
                            <span>Contrast Level</span>
                            <span className="slider-val">{styleData.contrastLevel}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={styleData.contrastLevel}
                            onChange={(e) => handleChange('contrastLevel', parseInt(e.target.value, 10))}
                        />
                    </div>

                    <div className="slider-box">
                        <div className="slider-header-flex">
                            <span>Saturation</span>
                            <span className="slider-val">{styleData.saturationLevel}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={styleData.saturationLevel}
                            onChange={(e) => handleChange('saturationLevel', parseInt(e.target.value, 10))}
                        />
                    </div>

                    <div className="slider-box">
                        <div className="slider-header-flex">
                            <span>Color Temperature</span>
                            <span className="slider-val">{styleData.temperatureBias > 0 ? `+${styleData.temperatureBias}` : styleData.temperatureBias}</span>
                        </div>
                        <input
                            type="range"
                            min="-50"
                            max="50"
                            value={styleData.temperatureBias}
                            onChange={(e) => handleChange('temperatureBias', parseInt(e.target.value, 10))}
                        />
                    </div>
                </div>
            </div>

            {/* 3. Texture & Art Direction */}
            <div className="style-section-card">
                <div className="section-head-flex">
                    <Film size={14} style={{ color: '#0284c7' }} />
                    <span className="section-title">Texture, Film Stock & Art Direction</span>
                </div>

                <div className="style-fields-grid-3">
                    <div className="field-group">
                        <label>Film Grain Preset</label>
                        <select
                            value={styleData.filmGrain}
                            onChange={(e) => handleChange('filmGrain', e.target.value)}
                        >
                            <option>Kodak 5219 35mm Subtle</option>
                            <option>16mm Gritty Documentary Grain</option>
                            <option>Clean Modern 8K Digital</option>
                            <option>Vintage 70s Kodak 5247</option>
                        </select>
                    </div>

                    <div className="field-group">
                        <label>Optical Texture Look</label>
                        <select
                            value={styleData.textureLook}
                            onChange={(e) => handleChange('textureLook', e.target.value)}
                        >
                            <option>Anamorphic Streak & Halation</option>
                            <option>Crisp Spherical Zero Distortion</option>
                            <option>Vintage Diffused Soft Focus</option>
                            <option>Dreamlike Mist Filter</option>
                        </select>
                    </div>

                    <div className="field-group">
                        <label>Art Direction Style</label>
                        <select
                            value={styleData.artDirection}
                            onChange={(e) => handleChange('artDirection', e.target.value)}
                        >
                            <option>Cinematic Neo-Noir Photorealistic</option>
                            <option>Sci-Fi Cyberpunk Realism</option>
                            <option>Anime Feature Film Aesthetic</option>
                            <option>Stylized 3D Cinematic</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
    );
}
