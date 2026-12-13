import React, { useRef, useCallback, useState, useMemo, useEffect } from 'react';
import {
  Sun,
  Sparkles,
  Zap,
  Flame,
  Moon,
  Tv,
  RotateCcw,
  Check,
  X,
  Compass,
  Sliders,
  Palette,
  Layers,
  Lightbulb,
  Film,
  Camera,
  SunMedium,
  Focus,
  CloudFog,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './RelightTool.css';

const PRESETS = [
  { 
    id: 'studio_soft', 
    label: 'Studio Soft', 
    icon: Sun, 
    color: '#ffffff', 
    desc: 'Even neutral beauty softbox lighting with balanced fill',
    elevation: 45,
    softness: 'soft',
    fillColor: '#94a3b8',
    rimColor: '#ffffff',
    hasFill: true,
    hasRim: false,
    chips: []
  },
  { 
    id: 'golden_hour', 
    label: 'Golden Hour', 
    icon: Flame, 
    color: '#f59e0b', 
    desc: 'Warm sunset key with amber rim light and sunbeams',
    elevation: 25,
    softness: 'medium',
    fillColor: '#ea580c',
    rimColor: '#fbbf24',
    hasFill: true,
    hasRim: true,
    chips: ['Sunbeam rays', 'Rim halo']
  },
  { 
    id: 'neon_cyber', 
    label: 'Cyber Neon', 
    icon: Zap, 
    color: '#06b6d4', 
    desc: 'Vibrant dual-tone cyan key and magenta backlight',
    elevation: 50,
    softness: 'hard',
    fillColor: '#3b82f6',
    rimColor: '#ec4899',
    hasFill: true,
    hasRim: true,
    chips: ['Volumetric fog']
  },
  { 
    id: 'film_noir', 
    label: 'Film Noir', 
    icon: Film, 
    color: '#fef08a', 
    desc: 'High-contrast chiaroscuro with dramatic venetian window blinds',
    elevation: 35,
    softness: 'hard',
    fillColor: '#1e293b',
    rimColor: '#ffffff',
    hasFill: false,
    hasRim: true,
    chips: ['Window blinds']
  },
  { 
    id: 'moody_rim', 
    label: 'Moody Rim', 
    icon: Sparkles, 
    color: '#ec4899', 
    desc: 'High-contrast edge silhouette glow with deep shadows',
    elevation: 60,
    softness: 'hard',
    fillColor: '#475569',
    rimColor: '#f43f5e',
    hasFill: false,
    hasRim: true,
    chips: ['Rim halo']
  },
  { 
    id: 'moonlight', 
    label: 'Moonlight', 
    icon: Moon, 
    color: '#60a5fa', 
    desc: 'Cool celestial nighttime illumination with mist',
    elevation: 70,
    softness: 'soft',
    fillColor: '#1e3a8a',
    rimColor: '#93c5fd',
    hasFill: true,
    hasRim: false,
    chips: ['Volumetric fog']
  },
  { 
    id: 'theatrical_spot', 
    label: 'Spotlight', 
    icon: Tv, 
    color: '#eab308', 
    desc: 'Focused cinematic beam with crisp direct cast shadows',
    elevation: 80,
    softness: 'hard',
    fillColor: '#0f172a',
    rimColor: '#fde047',
    hasFill: false,
    hasRim: false,
    chips: []
  },
  { 
    id: 'aurora_glow', 
    label: 'Aurora Glow', 
    icon: SunMedium, 
    color: '#10b981', 
    desc: 'Ethereal bioluminescent emerald key and cyan fill',
    elevation: 40,
    softness: 'medium',
    fillColor: '#06b6d4',
    rimColor: '#34d399',
    hasFill: true,
    hasRim: true,
    chips: ['Volumetric fog', 'Rim halo']
  },
];

const COLOR_SWATCHES = [
  { label: 'Studio White', color: '#ffffff' },
  { label: 'Warm Golden', color: '#f59e0b' },
  { label: 'Sunset Amber', color: '#f97316' },
  { label: 'Cyber Cyan', color: '#06b6d4' },
  { label: 'Neon Magenta', color: '#ec4899' },
  { label: 'Nocturnal Blue', color: '#3b82f6' },
  { label: 'Emerald Mint', color: '#10b981' },
];

const FILL_SWATCHES = [
  { label: 'Neutral Gray', color: '#94a3b8' },
  { label: 'Cool Blue', color: '#3b82f6' },
  { label: 'Deep Cyan', color: '#0891b2' },
  { label: 'Warm Peach', color: '#fdba74' },
  { label: 'Subtle Violet', color: '#818cf8' },
];

const RIM_SWATCHES = [
  { label: 'Crisp White', color: '#ffffff' },
  { label: 'Golden Rim', color: '#fbbf24' },
  { label: 'Magenta Halo', color: '#ec4899' },
  { label: 'Cyan Edge', color: '#22d3ee' },
  { label: 'Electric Purple', color: '#c084fc' },
];

const ATMOSPHERE_CHIPS = [
  'Volumetric fog',
  'Sunbeam rays',
  'Window blinds',
  'Tree foliage shadow',
  'Rim halo',
  'Lens flare',
  'Smoke & haze',
  'Rain sheen',
];

const CARDINAL_POINTS = [
  { label: 'Top', angle: 0 },
  { label: 'Right', angle: 90 },
  { label: 'Bottom', angle: 180 },
  { label: 'Left', angle: 270 },
];

const isLightColor = (hex: any) => {
  if (!hex || typeof hex !== 'string') return true;
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  const num = parseInt(c, 16);
  if (isNaN(num)) return true;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 165;
};

export default function RelightTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);
  const relightAngle = useEditorStore((state) => state.relightAngle ?? 45);
  const setRelightAngle = useEditorStore((state) => state.setRelightAngle);
  const relightPreset = useEditorStore((state) => state.relightPreset || 'studio_soft');
  const setRelightPreset = useEditorStore((state) => state.setRelightPreset);
  const relightIntensity = useEditorStore((state) => state.relightIntensity ?? 70);
  const setRelightIntensity = useEditorStore((state) => state.setRelightIntensity);
  const relightColor = useEditorStore((state) => state.relightColor || '#ffffff');
  const setRelightColor = useEditorStore((state) => state.setRelightColor);
  const relightPrompt = useEditorStore((state) => state.relightPrompt || '');
  const setRelightPrompt = useEditorStore((state) => state.setRelightPrompt);

  // Advanced Cinematic Relight State
  const [activeTab, setActiveTab] = useState('key'); // 'key' | 'fill' | 'rim' | 'optics'
  const [elevation, setElevation] = useState(45); // 15 to 85 degrees
  const [softness, setSoftness] = useState('soft'); // 'hard' | 'medium' | 'soft'
  const [targetScope, setTargetScope] = useState('both'); // 'both' | 'subject' | 'background'
  
  // Secondary Fill Light
  const [fillEnabled, setFillEnabled] = useState(false);
  const [fillIntensity, setFillIntensity] = useState(35);
  const [fillColor, setFillColor] = useState('#3b82f6');

  // Backlight / Rim Light
  const [rimEnabled, setRimEnabled] = useState(false);
  const [rimIntensity, setRimIntensity] = useState(55);
  const [rimColor, setRimColor] = useState('#ec4899');

  const dialRef = useRef<any>(null);
  const [isDraggingDial, setIsDraggingDial] = useState(false);

  const selectedPreset = useMemo(() => {
    return PRESETS.find((p) => p.id === relightPreset) || PRESETS[0];
  }, [relightPreset]);

  // When a preset is clicked, load its lighting configuration
  const handlePresetSelect = (preset: any) => {
    setRelightPreset(preset.id);
    if (preset.color) setRelightColor(preset.color);
    if (preset.elevation) setElevation(preset.elevation);
    if (preset.softness) setSoftness(preset.softness);
    if (preset.hasFill !== undefined) setFillEnabled(preset.hasFill);
    if (preset.fillColor) setFillColor(preset.fillColor);
    if (preset.hasRim !== undefined) setRimEnabled(preset.hasRim);
    if (preset.rimColor) setRimColor(preset.rimColor);

    // Apply preset chips cleanly
    if (preset.chips && preset.chips.length > 0) {
      setRelightPrompt(preset.chips.join(', '));
    }
  };

  const updateAngleFromEvent = useCallback((e: any) => {
    const dial = dialRef.current;
    if (!dial) return;
    const rect = dial.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const clientX = e.clientX ?? (e.touches && e.touches[0]?.clientX) ?? 0;
    const clientY = e.clientY ?? (e.touches && e.touches[0]?.clientY) ?? 0;

    const dx = clientX - centerX;
    const dy = clientY - centerY;

    let deg = Math.round(Math.atan2(dx, -dy) * (180 / Math.PI));
    if (deg < 0) deg += 360;

    setRelightAngle(deg);
  }, [setRelightAngle]);

  const handleDialPointerDown = (e: any) => {
    setIsDraggingDial(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    updateAngleFromEvent(e);
  };

  const handleDialPointerMove = (e: any) => {
    if (!isDraggingDial) return;
    updateAngleFromEvent(e);
  };

  const handleDialPointerUp = (e: any) => {
    setIsDraggingDial(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const isChipActive = (chip: any) => {
    return (relightPrompt || '').toLowerCase().includes(chip.toLowerCase());
  };

  const handleToggleChip = (chip: any) => {
    const current = (relightPrompt || '').trim();
    if (isChipActive(chip)) {
      const parts = current
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p.toLowerCase() !== chip.toLowerCase() && p.length > 0);
      setRelightPrompt(parts.join(', '));
    } else {
      if (!current) {
        setRelightPrompt(chip);
      } else {
        setRelightPrompt(`${current}, ${chip}`);
      }
    }
  };

  const handleResetDefaults = () => {
    setRelightAngle(45);
    setRelightPreset('studio_soft');
    setRelightIntensity(70);
    setRelightColor('#ffffff');
    setRelightPrompt('');
    setElevation(45);
    setSoftness('soft');
    setTargetScope('both');
    setFillEnabled(false);
    setFillColor('#3b82f6');
    setFillIntensity(35);
    setRimEnabled(false);
    setRimColor('#ec4899');
    setRimIntensity(55);
  };

  // Compile rich multi-light cinematic prompt on submission
  const handleApplyWrapped = () => {
    const lightDetails = [];

    // Elevation & Softness
    const elevationText = elevation > 65 ? 'high overhead zenith angle' : elevation < 30 ? 'low dramatic up-angle' : 'standard 45° studio elevation';
    lightDetails.push(elevationText);

    if (softness === 'hard') lightDetails.push('hard direct spotlight beam with crisp shadows');
    else if (softness === 'soft') lightDetails.push('ultra-soft diffused softbox lighting with smooth gradient falloff');
    else lightDetails.push('medium studio beauty dish diffusion');

    // Fill Light
    if (fillEnabled) {
      lightDetails.push(`secondary fill light (${fillIntensity}% power, tint ${fillColor}) softening ambient shadows`);
    }

    // Rim / Backlight
    if (rimEnabled) {
      lightDetails.push(`cinematic rim backlight (${rimIntensity}% power, tint ${rimColor}) creating vibrant edge separation halo`);
    }

    // Target scope
    if (targetScope === 'subject') lightDetails.push('relight foreground subject only keeping background original');
    else if (targetScope === 'background') lightDetails.push('relight background environment only');

    // User prompt
    if (relightPrompt.trim()) {
      lightDetails.push(relightPrompt.trim());
    }

    // Pass compiled prompt to store before applying
    setRelightPrompt(lightDetails.join(', '));
    onApply();
  };

  // 3D Sphere Shading Physics
  const rad = (relightAngle * Math.PI) / 180;
  const orbitRadius = 45;
  const sunX = Math.sin(rad) * orbitRadius;
  const sunY = -Math.cos(rad) * orbitRadius;

  // Elevation adjusts vertical highlight position
  const elevationFactor = (90 - elevation) / 90;
  const highlightX = 50 + Math.sin(rad) * 32 * elevationFactor;
  const highlightY = 50 - Math.cos(rad) * 32 * elevationFactor - (1 - elevationFactor) * 14;

  const buttonLabel = loading
    ? 'Relighting...'
    : `Apply ${selectedPreset ? selectedPreset.label : 'Studio Soft'}`;

  return (
    <aside className="image-editor-side-panel relight-clean-panel" aria-label="Relight Studio">
      {/* Header */}
      <div className="relight-header">
        <div className="relight-header-title-row">
          <div className="relight-title-icon-wrapper">
            <Sun size={17} className="relight-header-sun" />
          </div>
          <h3 className="relight-title">Relight</h3>
        </div>
        <button
          type="button"
          className="relight-reset-button"
          onClick={handleResetDefaults}
          title="Reset to Studio Soft defaults"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* 1. Cinematic Atmosphere Presets */}
      <div className="relight-section-card">
        <div className="relight-section-header">
          <label className="relight-section-title">Atmosphere Presets</label>
          <span className="relight-mini-badge">{selectedPreset?.label}</span>
        </div>
        <div className="relight-presets-grid">
          {PRESETS.map((preset) => {
            const Icon = preset.icon;
            const isSelected = relightPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`relight-preset-card ${isSelected ? 'active' : ''}`}
                onClick={() => handlePresetSelect(preset)}
                title={preset.desc}
              >
                <div className="relight-preset-icon-box" style={{ '--preset-color': preset.color } as React.CSSProperties}>
                  <Icon size={13} />
                </div>
                <span className="relight-preset-name">{preset.label}</span>
                {isSelected && <span className="relight-preset-glow" style={{ background: preset.color }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Interactive 3D Multi-Light Studio Sphere */}
      <div className="relight-section-card">
        <div className="relight-section-header">
          <div className="relight-title-with-icon">
            <Compass size={14} className="relight-label-icon" />
            <label className="relight-section-title">3D Light Direction</label>
          </div>
          <div className="relight-header-badges">
            <span className="relight-angle-badge">{relightAngle}°</span>
            <span className="relight-elevation-badge">{elevation}° Tilt</span>
          </div>
        </div>

        <div className="relight-sphere-wrapper">
          <div
            ref={dialRef}
            className={`relight-sphere-dial ${isDraggingDial ? 'is-dragging' : ''}`}
            onPointerDown={handleDialPointerDown}
            onPointerMove={handleDialPointerMove}
            onPointerUp={handleDialPointerUp}
            onPointerCancel={handleDialPointerUp}
            title="Drag or tap around the sphere to aim primary light source"
          >
            {/* Orbital Guide Ring */}
            <div className="relight-orbital-ring" />

            {/* 3D Multi-Light Core Ball */}
            <div
              className="relight-sphere-ball"
              style={{
                background: `radial-gradient(circle at ${highlightX}% ${highlightY}%, ${relightColor} 0%, rgba(45, 55, 72, 0.95) 55%, rgba(15, 23, 42, 1) 100%)`,
                boxShadow: rimEnabled 
                  ? `0 0 16px ${rimColor}, inset 0 0 12px ${rimColor}80` 
                  : `0 8px 24px rgba(0, 0, 0, 0.4)`,
              }}
            >
              {/* Secondary Fill Glow on opposite side */}
              {fillEnabled && (
                <div
                  className="relight-fill-glow-layer"
                  style={{
                    background: `radial-gradient(circle at ${100 - highlightX}% ${100 - highlightY}%, ${fillColor} 0%, transparent 60%)`,
                    opacity: (fillIntensity / 100) * 0.75,
                  }}
                />
              )}

              {/* Specular Highlight */}
              <div
                className="relight-specular-glare"
                style={{
                  transform: `translate(${Math.sin(rad) * 16}px, ${-Math.cos(rad) * 16}px)`,
                }}
              />
            </div>

            {/* Floating Key Light Orb Handle */}
            <div
              className="relight-orb-handle"
              style={{
                transform: `translate(calc(-50% + ${sunX}px), calc(-50% + ${sunY}px))`,
                boxShadow: `0 0 14px ${relightColor}, 0 0 4px #ffffff`,
              }}
            >
              <div className="relight-orb-core" style={{ background: relightColor }} />
            </div>

            {/* Cardinal Quick Snaps */}
            {CARDINAL_POINTS.map((pt) => {
              const pRad = (pt.angle * Math.PI) / 180;
              const px = Math.sin(pRad) * 45;
              const py = -Math.cos(pRad) * 45;
              const isClose = Math.abs(relightAngle - pt.angle) < 6;
              return (
                <button
                  key={pt.label}
                  type="button"
                  className={`relight-cardinal-point ${isClose ? 'is-active' : ''}`}
                  style={{
                    transform: `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setRelightAngle(pt.angle);
                  }}
                  title={`Aim light from ${pt.label} (${pt.angle}°)`}
                >
                  <span className="relight-cardinal-dot" />
                </button>
              );
            })}
          </div>

          <span className="relight-sphere-hint">Drag or tap around the sphere to aim light</span>
        </div>

        {/* 3D Vertical Elevation / Height Slider */}
        <div className="relight-elevation-row">
          <div className="relight-sub-header">
            <span className="relight-sub-label">Elevation / Height</span>
            <span className="relight-sub-val">{elevation}°</span>
          </div>
          <input
            type="range"
            min="15"
            max="85"
            step="5"
            value={elevation}
            onChange={(e) => setElevation(Number(e.target.value))}
            className="relight-mini-slider"
          />
          <div className="relight-elevation-hints">
            <span>Low Angle (15°)</span>
            <span>Eye Level (45°)</span>
            <span>Overhead (85°)</span>
          </div>
        </div>
      </div>

      {/* 3. Studio Lighting Controls (Key Light, Fill Light, Rim Light, Optics) */}
      <div className="relight-section-card">
        {/* Navigation Tabs */}
        <div className="relight-tabs-nav">
          <button
            type="button"
            className={`relight-tab-btn ${activeTab === 'key' ? 'active' : ''}`}
            onClick={() => setActiveTab('key')}
          >
            <Sun size={12} />
            <span>Key</span>
          </button>
          <button
            type="button"
            className={`relight-tab-btn ${activeTab === 'fill' ? 'active' : ''}`}
            onClick={() => setActiveTab('fill')}
          >
            <Lightbulb size={12} />
            <span>Fill {fillEnabled && '•'}</span>
          </button>
          <button
            type="button"
            className={`relight-tab-btn ${activeTab === 'rim' ? 'active' : ''}`}
            onClick={() => setActiveTab('rim')}
          >
            <Sparkles size={12} />
            <span>Rim {rimEnabled && '•'}</span>
          </button>
          <button
            type="button"
            className={`relight-tab-btn ${activeTab === 'optics' ? 'active' : ''}`}
            onClick={() => setActiveTab('optics')}
          >
            <Focus size={12} />
            <span>Optics</span>
          </button>
        </div>

        {/* TAB 1: Key Light */}
        {activeTab === 'key' && (
          <div className="relight-tab-content">
            <div className="relight-sub-header">
              <span className="relight-sub-label">Key Light Intensity</span>
              <span className="relight-intensity-badge">{relightIntensity}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={relightIntensity}
              onChange={(e) => setRelightIntensity(Number(e.target.value))}
              className="relight-range-slider"
              style={{
                '--slider-progress': `${((relightIntensity - 10) / 90) * 100}%`,
                '--slider-tint': relightColor,
              } as React.CSSProperties}
            />

            {/* Beam Softness */}
            <div className="relight-sub-header" style={{ marginTop: '4px' }}>
              <span className="relight-sub-label">Beam Spread</span>
            </div>
            <div className="relight-pill-selector">
              <button
                type="button"
                className={`relight-pill-btn ${softness === 'hard' ? 'active' : ''}`}
                onClick={() => setSoftness('hard')}
              >
                Hard Beam
              </button>
              <button
                type="button"
                className={`relight-pill-btn ${softness === 'medium' ? 'active' : ''}`}
                onClick={() => setSoftness('medium')}
              >
                Softbox
              </button>
              <button
                type="button"
                className={`relight-pill-btn ${softness === 'soft' ? 'active' : ''}`}
                onClick={() => setSoftness('soft')}
              >
                Diffused
              </button>
            </div>

            {/* Tint Color Swatches */}
            <div className="relight-tint-row" style={{ marginTop: '6px' }}>
              <span className="relight-tint-label">Tint:</span>
              <div className="relight-swatches-group">
                {COLOR_SWATCHES.map((swatch) => {
                  const isSelected = relightColor.toLowerCase() === swatch.color.toLowerCase();
                  return (
                    <button
                      key={swatch.label}
                      type="button"
                      className={`relight-color-swatch ${isSelected ? 'active' : ''}`}
                      style={{ backgroundColor: swatch.color }}
                      onClick={() => setRelightColor(swatch.color)}
                      title={swatch.label}
                    >
                      {isSelected && (
                        <Check
                          size={11}
                          strokeWidth={3}
                          className={swatch.color === '#ffffff' ? 'text-black' : 'text-white'}
                        />
                      )}
                    </button>
                  );
                })}

                <label className="relight-custom-color-btn" title="Choose custom key light color">
                  <input
                    type="color"
                    value={relightColor.startsWith('#') && relightColor.length === 7 ? relightColor : '#ffffff'}
                    onChange={(e) => setRelightColor(e.target.value)}
                    className="relight-native-color-picker"
                  />
                  <span
                    className="relight-custom-preview"
                    style={{
                      backgroundColor: relightColor,
                      color: isLightColor(relightColor) ? '#0f172a' : '#ffffff',
                    }}
                  >
                    <Palette size={11} className="relight-palette-icon" />
                  </span>
                </label>
              </div>
            </div>

            {/* Custom Color Box */}
            <div className="relight-custom-color-box">
              <label className="relight-color-box-swatch" style={{ backgroundColor: relightColor }} title="Click to open color picker">
                <input
                  type="color"
                  value={relightColor.startsWith('#') && relightColor.length === 7 ? relightColor : '#ffffff'}
                  onChange={(e) => setRelightColor(e.target.value)}
                  className="relight-native-color-picker"
                />
              </label>
              <span className="relight-custom-hex-label">Custom Color:</span>
              <div className="relight-hex-input-wrap">
                <span className="relight-hex-hash">#</span>
                <input
                  type="text"
                  value={relightColor.replace('#', '').toUpperCase()}
                  onChange={(e) => {
                    const cleanHex = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
                    setRelightColor(`#${cleanHex}`);
                  }}
                  placeholder="FFFFFF"
                  className="relight-custom-hex-input"
                  maxLength={6}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Fill Light */}
        {activeTab === 'fill' && (
          <div className="relight-tab-content">
            <div className="relight-toggle-row">
              <div className="relight-toggle-meta">
                <span className="relight-toggle-title">Secondary Fill Light</span>
                <small className="relight-toggle-desc">Softens dark cast shadows & balances contrast</small>
              </div>
              <button
                type="button"
                className={`relight-switch-btn ${fillEnabled ? 'is-on' : ''}`}
                onClick={() => setFillEnabled(!fillEnabled)}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            {fillEnabled && (
              <div className="relight-nested-controls">
                <div className="relight-sub-header">
                  <span className="relight-sub-label">Fill Power</span>
                  <span className="relight-sub-val">{fillIntensity}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="70"
                  step="5"
                  value={fillIntensity}
                  onChange={(e) => setFillIntensity(Number(e.target.value))}
                  className="relight-mini-slider"
                />

                <div className="relight-tint-row" style={{ marginTop: '6px' }}>
                  <span className="relight-tint-label">Fill Tint:</span>
                  <div className="relight-swatches-group">
                    {FILL_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.label}
                        type="button"
                        className={`relight-color-swatch ${fillColor === swatch.color ? 'active' : ''}`}
                        style={{ backgroundColor: swatch.color }}
                        onClick={() => setFillColor(swatch.color)}
                        title={swatch.label}
                      >
                        {fillColor === swatch.color && <Check size={11} strokeWidth={3} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Fill Color Box */}
                <div className="relight-custom-color-box">
                  <label className="relight-color-box-swatch" style={{ backgroundColor: fillColor }} title="Click to choose custom fill color">
                    <input
                      type="color"
                      value={fillColor.startsWith('#') && fillColor.length === 7 ? fillColor : '#3b82f6'}
                      onChange={(e) => setFillColor(e.target.value)}
                      className="relight-native-color-picker"
                    />
                  </label>
                  <span className="relight-custom-hex-label">Custom Fill:</span>
                  <div className="relight-hex-input-wrap">
                    <span className="relight-hex-hash">#</span>
                    <input
                      type="text"
                      value={fillColor.replace('#', '').toUpperCase()}
                      onChange={(e) => {
                        const cleanHex = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
                        setFillColor(`#${cleanHex}`);
                      }}
                      placeholder="3B82F6"
                      className="relight-custom-hex-input"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Rim / Backlight */}
        {activeTab === 'rim' && (
          <div className="relight-tab-content">
            <div className="relight-toggle-row">
              <div className="relight-toggle-meta">
                <span className="relight-toggle-title">Rim / Hair Backlight</span>
                <small className="relight-toggle-desc">Sharp edge illumination for silhouette pop</small>
              </div>
              <button
                type="button"
                className={`relight-switch-btn ${rimEnabled ? 'is-on' : ''}`}
                onClick={() => setRimEnabled(!rimEnabled)}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            {rimEnabled && (
              <div className="relight-nested-controls">
                <div className="relight-sub-header">
                  <span className="relight-sub-label">Rim Intensity</span>
                  <span className="relight-sub-val">{rimIntensity}%</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="100"
                  step="5"
                  value={rimIntensity}
                  onChange={(e) => setRimIntensity(Number(e.target.value))}
                  className="relight-mini-slider"
                />

                <div className="relight-tint-row" style={{ marginTop: '6px' }}>
                  <span className="relight-tint-label">Rim Tint:</span>
                  <div className="relight-swatches-group">
                    {RIM_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.label}
                        type="button"
                        className={`relight-color-swatch ${rimColor === swatch.color ? 'active' : ''}`}
                        style={{ backgroundColor: swatch.color }}
                        onClick={() => setRimColor(swatch.color)}
                        title={swatch.label}
                      >
                        {rimColor === swatch.color && <Check size={11} strokeWidth={3} className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Rim Color Box */}
                <div className="relight-custom-color-box">
                  <label className="relight-color-box-swatch" style={{ backgroundColor: rimColor }} title="Click to choose custom rim color">
                    <input
                      type="color"
                      value={rimColor.startsWith('#') && rimColor.length === 7 ? rimColor : '#ec4899'}
                      onChange={(e) => setRimColor(e.target.value)}
                      className="relight-native-color-picker"
                    />
                  </label>
                  <span className="relight-custom-hex-label">Custom Rim:</span>
                  <div className="relight-hex-input-wrap">
                    <span className="relight-hex-hash">#</span>
                    <input
                      type="text"
                      value={rimColor.replace('#', '').toUpperCase()}
                      onChange={(e) => {
                        const cleanHex = e.target.value.replace(/[^0-9A-Fa-f]/g, '').slice(0, 6);
                        setRimColor(`#${cleanHex}`);
                      }}
                      placeholder="EC4899"
                      className="relight-custom-hex-input"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Optics & Mask Scope */}
        {activeTab === 'optics' && (
          <div className="relight-tab-content">
            <div className="relight-sub-header">
              <span className="relight-sub-label">Relighting Target</span>
            </div>
            <div className="relight-pill-selector">
              <button
                type="button"
                className={`relight-pill-btn ${targetScope === 'both' ? 'active' : ''}`}
                onClick={() => setTargetScope('both')}
              >
                Entire Scene
              </button>
              <button
                type="button"
                className={`relight-pill-btn ${targetScope === 'subject' ? 'active' : ''}`}
                onClick={() => setTargetScope('subject')}
              >
                Subject Only
              </button>
              <button
                type="button"
                className={`relight-pill-btn ${targetScope === 'background' ? 'active' : ''}`}
                onClick={() => setTargetScope('background')}
              >
                Background Only
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. Atmosphere & Cinematic Mood (Gobo & Optical FX) */}
      <div className="relight-section-card">
        <label className="relight-section-title">Atmosphere & Mood</label>

        <div className="relight-prompt-input-wrapper">
          <input
            type="text"
            value={relightPrompt}
            onChange={(e) => setRelightPrompt(e.target.value)}
            placeholder="e.g. volumetric rays, window shadow..."
            className="relight-prompt-input"
          />
          {relightPrompt && (
            <button
              type="button"
              className="relight-clear-prompt-btn"
              onClick={() => setRelightPrompt('')}
              title="Clear atmosphere prompt"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Atmosphere Quick Chips */}
        <div className="relight-chips-container">
          {ATMOSPHERE_CHIPS.map((chip) => {
            const active = isChipActive(chip);
            return (
              <button
                key={chip}
                type="button"
                className={`relight-chip-pill ${active ? 'active' : ''}`}
                onClick={() => handleToggleChip(chip)}
              >
                {active ? <Check size={11} strokeWidth={2.5} /> : <span className="chip-plus">+</span>}
                <span>{chip}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Primary Apply Action Button (Properly positioned below) */}
      <div className="relight-action-container">
        <button
          type="button"
          className="editor-primary-btn relight-proper-btn"
          onClick={handleApplyWrapped}
          disabled={loading}
          title={`Apply ${selectedPreset ? selectedPreset.label : 'Studio Soft'} lighting`}
        >
          <Sun size={16} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Relighting...' : buttonLabel}</span>
        </button>
      </div>
    </aside>
  );
}