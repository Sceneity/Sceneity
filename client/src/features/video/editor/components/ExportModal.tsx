import { useState, useMemo } from 'react';
import { X, Download, Settings, Tv2, Smartphone, Youtube, Twitter } from 'lucide-react';
import '../panels/Panels.css';
import { useVideoEditorStore } from '../store/useVideoEditorStore';

const PRESETS = [
  { id: 'custom', label: 'Custom Settings', icon: Settings },
  { id: 'tiktok', label: 'TikTok / Reels', icon: Smartphone, format: 'mp4' },
  { id: 'youtube', label: 'YouTube HD', icon: Youtube, format: 'mp4' },
  { id: 'twitter', label: 'Twitter / X', icon: Twitter, format: 'mp4' },
  { id: 'master', label: 'Master (ProRes)', icon: Tv2, format: 'mov' },
];

export default function ExportModal({ onClose, onExport, isExporting }: any) {
  const projectAspectRatio = useVideoEditorStore((state) => state.project?.aspectRatio || '16:9');
  
  const getDefaultResolution = (aspect: any) => {
    if (aspect === '9:16') return '1080x1920';
    if (aspect === '1:1') return '1080x1080';
    if (aspect === '4:3') return '1440x1080';
    return '1920x1080'; // 16:9
  };

  const [activePreset, setActivePreset] = useState('custom');
  
  const [settings, setSettings] = useState({
    format: 'mp4',
    resolution: getDefaultResolution(projectAspectRatio),
    hdr: false,
    alpha: false
  });

  const validateExportSettings = (s: any) => {
    const errors = [];
    if (s.alpha && !['mov', 'webm'].includes(s.format)) {
      errors.push('Alpha Channel requires MOV (ProRes) or WebM (VP9).');
    }
    if (s.hdr && s.format === 'webm') {
      errors.push('10-Bit HDR is not supported in WebM export.');
    }
    if (activePreset === 'master' && s.format !== 'mov') {
      errors.push('Master preset requires MOV (ProRes).');
    }
    return errors;
  };

  const effectiveFormat = useMemo(() => {
    let fmt = settings.format;
    if (settings.alpha && fmt === 'mp4') fmt = 'webm';
    if (activePreset === 'master' && fmt !== 'mov') fmt = 'mov';
    return fmt;
  }, [settings.format, settings.alpha, activePreset]);

  const effectiveSettings = useMemo(() => ({
    ...settings,
    format: effectiveFormat,
  }), [settings, effectiveFormat]);

  const errors = validateExportSettings(effectiveSettings);

  const applyPreset = (presetId: any) => {
    setActivePreset(presetId);
    const preset = PRESETS.find(p => p.id === presetId);
    if (preset && presetId !== 'custom') {
      setSettings({
        format: preset.format || 'mp4',
        resolution: getDefaultResolution(projectAspectRatio),
        hdr: false,
        alpha: false
      });
    }
  };

  const handleExport = () => {
    onExport(effectiveSettings);
  };

  return (
    <div className="ve-modal-overlay" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="ve-modal-content" style={{ background: '#fff', borderRadius: '12px', width: '480px', padding: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: 0 }}>Export Video</h2>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '8px' }}>Export Preset</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px', padding: '10px',
                  background: activePreset === preset.id ? '#eef2ff' : '#f9fafb',
                  border: `1px solid ${activePreset === preset.id ? '#6366f1' : '#e5e7eb'}`,
                  borderRadius: '8px', cursor: 'pointer',
                  color: activePreset === preset.id ? '#4f46e5' : '#374151',
                  fontWeight: '500', fontSize: '13px'
                }}
              >
                <preset.icon size={16} />
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '6px' }}>Format</label>
            <select 
              value={effectiveSettings.format}
              onChange={(e) => { setSettings({...settings, format: e.target.value}); setActivePreset('custom'); }}
              style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
            >
              <option value="mp4">MP4 (H.264)</option>
              <option value="mov">MOV (ProRes)</option>
              <option value="webm">WebM (VP9)</option>
              <option value="gif">GIF</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#4b5563', marginBottom: '6px' }}>Resolution</label>
            <select 
              value={settings.resolution}
              onChange={(e) => { setSettings({...settings, resolution: e.target.value}); setActivePreset('custom'); }}
              style={{ width: '100%', padding: '10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
            >
              <option value={getDefaultResolution(projectAspectRatio)}>Auto (Match Canvas)</option>
              <option value="1280x720">720p (16:9)</option>
              <option value="1920x1080">1080p (16:9)</option>
              <option value="1080x1920">1080p (9:16)</option>
              <option value="1080x1080">1080p (1:1)</option>
              <option value="1440x1080">1080p (4:3)</option>
              <option value="3840x2160">4K (16:9)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px', padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={settings.hdr}
              onChange={(e) => setSettings({...settings, hdr: e.target.checked})}
              style={{ width: '16px', height: '16px' }}
            />
            <div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>10-Bit HDR Export</div>
              <div style={{ fontSize: '11px', color: '#6b7280' }}>Increases dynamic range (takes longer to render)</div>
            </div>
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', opacity: (settings.format === 'mov' || settings.format === 'webm') ? 1 : 0.5 }}>
            <input 
              type="checkbox" 
              checked={settings.alpha}
              disabled={settings.format !== 'mov' && settings.format !== 'webm'}
              onChange={(e) => setSettings({...settings, alpha: e.target.checked})}
              style={{ width: '16px', height: '16px' }}
            />
            <div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827' }}>Alpha Channel (Transparency)</div>
              <div style={{ fontSize: '11px', color: '#6b7280' }}>Requires MOV (ProRes) or WebM (VP9) format</div>
            </div>
          </label>
        </div>

        {errors.length > 0 && (
          <div style={{ padding: '12px', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', fontSize: '13px', marginBottom: '16px' }}>
            <ul style={{ margin: 0, paddingLeft: '20px' }}>
              {errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          </div>
        )}

        <button 
          onClick={handleExport}
          disabled={isExporting || errors.length > 0}
          style={{ width: '100%', padding: '12px', background: (isExporting || errors.length > 0) ? '#9ca3af' : '#4f46e5', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '600', cursor: (isExporting || errors.length > 0) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          {isExporting ? (
            'Rendering...'
          ) : (
            <>
              <Download size={18} />
              Export Now
            </>
          )}
        </button>
      </div>
    </div>
  );
}
