import React, { useState, useEffect } from 'react';
import {
    X,
    Flame,
    Box,
    Camera,
    Music,
    Download,
    Layers,
    Sparkles,
    CheckCircle2,
    Clock,
    Cpu,
    ExternalLink,
    FileCode,
    Sliders,
    Activity,
    Compass,
    Volume2,
    FileSpreadsheet,
    Loader2
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './VFXHandoffDialog.css';

export default function VFXHandoffDialog({ storyboardId, isOpen, onClose, storyboardTitle = 'Blockbuster Production' }: any) {
    const [activeTab, setActiveTab] = useState('vfx'); // 'vfx' | 'previs' | 'sound'
    const [loading, setLoading] = useState(false);
    const [vfxData, setVfxData] = useState<any>(null);
    const [soundData, setSoundData] = useState<any>(null);
    const [previsData, setPrevisData] = useState<any>(null);
    const [exportingFormat, setExportingFormat] = useState<any>(null);

    useEffect(() => {
        if (!isOpen || !storyboardId) return;

        const loadData = async () => {
            setLoading(true);
            try {
                const [vfxRes, soundRes, previsRes] = await Promise.allSettled([
                    storyboardApi.getVfxBreakdown(storyboardId),
                    storyboardApi.getSoundMusicPlan(storyboardId),
                    storyboardApi.exportPrevisPackage(storyboardId, 'json')
                ]);

                if (vfxRes.status === 'fulfilled' && vfxRes.value.data?.success) {
                    setVfxData(vfxRes.value.data.data);
                }
                if (soundRes.status === 'fulfilled' && soundRes.value.data?.success) {
                    setSoundData(soundRes.value.data.data);
                }
                if (previsRes.status === 'fulfilled' && previsRes.value.data?.success) {
                    setPrevisData(previsRes.value.data.data);
                }
            } catch (err) {
                console.error('Error fetching handoff data:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [isOpen, storyboardId]);

    if (!isOpen) return null;

    // Export Handlers
    const handleDownloadEdl = async () => {
        setExportingFormat('edl');
        try {
            const res = await storyboardApi.exportTimelineEdl(storyboardId);
            const blob = new Blob([res.data], { type: 'text/plain' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `timeline_${storyboardId}.edl`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('CMX 3600 EDL exported successfully!');
        } catch (err) {
            toast.error('Failed to export EDL');
        } finally {
            setExportingFormat(null);
        }
    };

    const handleDownloadOtio = async () => {
        setExportingFormat('otio');
        try {
            const res = await storyboardApi.exportTimelineOtio(storyboardId);
            const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `timeline_${storyboardId}.otio`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('OpenTimelineIO (.otio) exported successfully!');
        } catch (err) {
            toast.error('Failed to export OTIO');
        } finally {
            setExportingFormat(null);
        }
    };

    const handleDownloadPrevisUsd = async () => {
        setExportingFormat('usd');
        try {
            const res = await storyboardApi.exportPrevisPackage(storyboardId, 'usd');
            const blob = new Blob([res.data], { type: 'text/plain' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `previs_cameras_${storyboardId}.usda`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('USD Previs Camera Schema (.usda) exported!');
        } catch (err) {
            toast.error('Failed to export USD previs');
        } finally {
            setExportingFormat(null);
        }
    };

    const handleDownloadPrevisJson = async () => {
        setExportingFormat('previs_json');
        try {
            const res = await storyboardApi.exportPrevisPackage(storyboardId, 'json');
            const blob = new Blob([JSON.stringify(res.data?.data || res.data, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `previs_metadata_${storyboardId}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('Previs JSON schema exported!');
        } catch (err) {
            toast.error('Failed to export Previs JSON');
        } finally {
            setExportingFormat(null);
        }
    };

    const vfxShots = vfxData?.vfxShots || [];
    const previsShots = previsData?.shots || [];
    const musicCues = soundData?.musicCues || [];
    const soundCues = soundData?.soundCues || [];

    return (
        <div className="vfx-handoff-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="vfx-handoff-modal">
                {/* Header */}
                <div className="vfx-modal-header">
                    <div className="vfx-header-left">
                        <div className="vfx-badge-icon">
                            <Box size={20} />
                        </div>
                        <div>
                            <div className="vfx-title-row">
                                <h2 className="vfx-modal-title">3D, VFX & Previs Production Handoff</h2>
                                <span className="vfx-blockbuster-tag">HOLLYWOOD PIPELINE</span>
                            </div>
                            <p className="vfx-modal-desc">
                                Automated VFX breakdown, 3D camera USD/FBX metadata, Unreal Engine virtual set configs, and CMX 3600 timeline exports.
                            </p>
                        </div>
                    </div>

                    <div className="vfx-header-actions">
                        <button
                            type="button"
                            onClick={handleDownloadPrevisUsd}
                            disabled={!!exportingFormat}
                            className="vfx-quick-btn usd"
                            title="Export USD Previs cameras for Unreal/Blender/Maya"
                        >
                            {exportingFormat === 'usd' ? <Loader2 size={13} className="animate-spin" /> : <FileCode size={13} />}
                            <span>USD Cameras</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleDownloadEdl}
                            disabled={!!exportingFormat}
                            className="vfx-quick-btn edl"
                            title="Export CMX 3600 EDL for DaVinci Resolve"
                        >
                            {exportingFormat === 'edl' ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />}
                            <span>CMX 3600 EDL</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleDownloadOtio}
                            disabled={!!exportingFormat}
                            className="vfx-quick-btn otio"
                            title="Export OpenTimelineIO JSON"
                        >
                            {exportingFormat === 'otio' ? <Loader2 size={13} className="animate-spin" /> : <Layers size={13} />}
                            <span>OpenTimelineIO</span>
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="vfx-close-btn"
                            aria-label="Close"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Tabs Bar */}
                <div className="vfx-tabs-bar">
                    <button
                        type="button"
                        onClick={() => setActiveTab('vfx')}
                        className={`vfx-tab-btn ${activeTab === 'vfx' ? 'active' : ''}`}
                    >
                        <Flame size={15} />
                        <span>VFX Shot Breakdown ({vfxShots.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('previs')}
                        className={`vfx-tab-btn ${activeTab === 'previs' ? 'active' : ''}`}
                    >
                        <Camera size={15} />
                        <span>3D Previs & Virtual Sets ({previsShots.length})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('sound')}
                        className={`vfx-tab-btn ${activeTab === 'sound' ? 'active' : ''}`}
                    >
                        <Music size={15} />
                        <span>Sound & Score Cue Sheet ({musicCues.length} Cues)</span>
                    </button>
                </div>

                {/* Body Content */}
                <div className="vfx-modal-body">
                    {loading ? (
                        <div className="vfx-loading-state">
                            <Loader2 size={32} className="animate-spin" style={{ color: '#0ea5e9' }} />
                            <span>Computing 3D camera vectors & VFX simulation breakdown...</span>
                        </div>
                    ) : (
                        <>
                            {/* TAB 1: VFX Shot Breakdown */}
                            {activeTab === 'vfx' && (
                                <div className="vfx-tab-pane">
                                    {/* Stats Banner */}
                                    <div className="vfx-stats-banner">
                                        <div className="vfx-stat-card">
                                            <span className="stat-label">Total VFX Shots</span>
                                            <strong className="stat-value">{vfxData?.totalVfxShots || 0}</strong>
                                            <span className="stat-sub">{vfxData?.vfxRatio || '0%'} of production</span>
                                        </div>
                                        <div className="vfx-stat-card">
                                            <span className="stat-label">Hero / Level D VFX</span>
                                            <strong className="stat-value" style={{ color: '#f43f5e' }}>{vfxData?.complexityStats?.Hero_D || 0}</strong>
                                            <span className="stat-sub">Heavy destruction & doubles</span>
                                        </div>
                                        <div className="vfx-stat-card">
                                            <span className="stat-label">Simulations Needed</span>
                                            <strong className="stat-value" style={{ color: '#38bdf8' }}>
                                                {Object.keys(vfxData?.simulationStats || {}).length}
                                            </strong>
                                            <span className="stat-sub">Pyro, fluid, Voronoi & particles</span>
                                        </div>
                                        <div className="vfx-stat-card">
                                            <span className="stat-label">CG Assets Required</span>
                                            <strong className="stat-value" style={{ color: '#34d399' }}>
                                                {vfxData?.assetChecklist?.length || 0}
                                            </strong>
                                            <span className="stat-sub">High-res rigs & environments</span>
                                        </div>
                                    </div>

                                    {/* Asset Checklist Pill Bar */}
                                    {vfxData?.assetChecklist?.length > 0 && (
                                        <div className="vfx-asset-checklist-box">
                                            <div className="checklist-header">
                                                <Cpu size={14} />
                                                <span>3D CG Asset Deliverables Required:</span>
                                            </div>
                                            <div className="checklist-tags">
                                                {vfxData.assetChecklist.map((asset: any, i: any) => (
                                                    <span key={i} className="asset-tag">
                                                        <CheckCircle2 size={11} style={{ color: '#10b981' }} />
                                                        {asset}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* VFX Shot Cards Grid */}
                                    <div className="vfx-shot-grid">
                                        {vfxShots.length === 0 ? (
                                            <div className="vfx-empty-box">
                                                <Flame size={36} style={{ color: '#64748b', marginBottom: 8 }} />
                                                <h4>No Explicit VFX Shots Detected</h4>
                                                <p>All shots appear to be standard practical photography or have not yet been flagged for VFX.</p>
                                            </div>
                                        ) : (
                                            vfxShots.map((sh: any, idx: any) => (
                                                <div key={sh.shotId || idx} className="vfx-shot-card">
                                                    <div className="vfx-card-header">
                                                        <div className="vfx-card-title-group">
                                                            <span className="vfx-card-num">SC {sh.sceneNumber} • SHOT {sh.shotNumber}</span>
                                                            <h4 className="vfx-card-name">{sh.title}</h4>
                                                        </div>
                                                        <span className={`complexity-badge ${sh.complexity.toLowerCase()}`}>
                                                            {sh.complexity.replace('_', ' ')}
                                                        </span>
                                                    </div>

                                                    <div className="vfx-card-details">
                                                        <div className="vfx-card-row">
                                                            <span className="label">Camera:</span>
                                                            <span className="val">{sh.framing} • {sh.focalLength} • {sh.movement}</span>
                                                        </div>
                                                        <div className="vfx-card-row">
                                                            <span className="label">Duration:</span>
                                                            <span className="val">{sh.duration}s ({Math.round(sh.duration * 24)} frames @ 24fps)</span>
                                                        </div>
                                                        <div className="vfx-card-row">
                                                            <span className="label">Vendor:</span>
                                                            <span className="val">{sh.vendorAssignment}</span>
                                                        </div>
                                                        <div className="vfx-card-row">
                                                            <span className="label">Est. Turnaround:</span>
                                                            <span className="val" style={{ color: '#38bdf8', fontWeight: 600 }}>~{sh.estimatedDays} Days</span>
                                                        </div>
                                                    </div>

                                                    {/* Simulation Tags */}
                                                    <div className="vfx-sim-tags">
                                                        {sh.simulations.map((sim: any, sIdx: any) => (
                                                            <span key={sIdx} className={`sim-tag ${sim}`}>
                                                                <Sparkles size={10} />
                                                                {sim.replace('_', ' ')}
                                                            </span>
                                                        ))}
                                                    </div>

                                                    {/* Plate requirements */}
                                                    <div className="vfx-plates-box">
                                                        <span className="plates-title">Plates Needed:</span>
                                                        <span className="plates-list">{sh.platesNeeded.join(', ')}</span>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* TAB 2: 3D Previs & Virtual Sets */}
                            {activeTab === 'previs' && (
                                <div className="vfx-tab-pane">
                                    <div className="previs-intro-banner">
                                        <div>
                                            <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                                                Hollywood 3D Previs & Virtual Production Interchange
                                            </h4>
                                            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#94a3b8' }}>
                                                Sensor geometry: Full Frame 35mm (36x24mm). Exact horizontal & vertical FOV calculated per focal length. Compatible with Unreal Engine 5.4+ nDisplay LED walls, Blender 4.0, Maya, and Houdini Solaris.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleDownloadPrevisJson}
                                            className="vfx-quick-btn json"
                                        >
                                            <Download size={13} />
                                            <span>Export Previs JSON</span>
                                        </button>
                                    </div>

                                    <div className="previs-table-wrapper">
                                        <table className="previs-table">
                                            <thead>
                                                <tr>
                                                    <th>Camera ID</th>
                                                    <th>Shot Timing</th>
                                                    <th>Focal Length</th>
                                                    <th>Aperture</th>
                                                    <th>FOV (H / V)</th>
                                                    <th>Movement Profile</th>
                                                    <th>Virtual Set / LED Frustum</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {previsShots.map((pShot: any, pIdx: any) => {
                                                    const cam = pShot.camera;
                                                    const timing = pShot.timing;
                                                    return (
                                                        <tr key={pShot.shot_id || pIdx}>
                                                            <td className="cam-id-cell">
                                                                <strong>{cam.name}</strong>
                                                                <span>SC {pShot.scene_number} • SH {pShot.shot_number}</span>
                                                            </td>
                                                            <td>
                                                                <span className="timecode">{timing.timecode_in} &rarr; {timing.timecode_out}</span>
                                                                <span className="frame-count">{timing.frame_count} frames ({timing.duration_seconds}s)</span>
                                                            </td>
                                                            <td>
                                                                <span className="focal-badge">{cam.optics.focal_length_mm}mm</span>
                                                            </td>
                                                            <td>{cam.optics.aperture_fstop}</td>
                                                            <td>
                                                                <span className="fov-badge">{cam.optics.horizontal_fov_degrees}&deg; H</span>
                                                                <span className="fov-sub">{cam.optics.vertical_fov_degrees}&deg; V</span>
                                                            </td>
                                                            <td>
                                                                <span className="movement-tag">{cam.movement_type}</span>
                                                            </td>
                                                            <td>
                                                                <span className="unreal-badge">{pShot.virtual_set_unreal?.level_sequence_name}</span>
                                                                <span className="frustum-note">Overscan: {pShot.virtual_set_unreal?.inner_frustum_overscan_pct}%</span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* TAB 3: Sound & Score Cue Sheet */}
                            {activeTab === 'sound' && (
                                <div className="vfx-tab-pane">
                                    <div className="sound-cue-sheet-header">
                                        <div>
                                            <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#f8fafc' }}>
                                                Production Sound & Music Cue Sheet
                                            </h4>
                                            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#94a3b8' }}>
                                                Temp score cues, BPM tempos, instrumentation, and emotional intensity curve across the timeline.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Music Cues Grid */}
                                    <div className="music-cues-grid">
                                        {musicCues.map((cue: any, mIdx: any) => (
                                            <div key={mIdx} className="music-cue-card">
                                                <div className="music-card-header">
                                                    <span className="cue-number">{cue.cueNumber}</span>
                                                    <span className="cue-key">{cue.keySignature}</span>
                                                </div>
                                                <h4 className="cue-title">{cue.title}</h4>
                                                <div className="cue-mood-row">
                                                    <Activity size={12} style={{ color: '#38bdf8' }} />
                                                    <span>{cue.mood}</span>
                                                </div>
                                                <div className="cue-specs">
                                                    <span>BPM: <strong>{cue.bpm}</strong></span>
                                                    <span>Duration: <strong>{cue.duration}s</strong></span>
                                                </div>
                                                <div className="cue-instrumentation">
                                                    <span className="inst-label">Orchestration:</span>
                                                    <span className="inst-text">{cue.instrumentation}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Per Shot Foley & SFX List */}
                                    <div className="sound-shots-section">
                                        <h4 className="section-title">Per-Shot Sound Design Breakdown</h4>
                                        <div className="sound-shots-list">
                                            {soundCues.map((sc: any, sIdx: any) => (
                                                <div key={sc.shotId || sIdx} className="sound-shot-item">
                                                    <div className="sound-shot-badge">
                                                        <span>SC {sc.sceneNumber} • SH {sc.shotNumber}</span>
                                                        <span className="timing">{sc.startTime}s - {sc.endTime}s</span>
                                                    </div>
                                                    <div className="sound-shot-content">
                                                        <div className="foley-col">
                                                            <strong>Foley:</strong>
                                                            <span>{sc.foley.join(', ')}</span>
                                                        </div>
                                                        <div className="sfx-col">
                                                            <strong>SFX:</strong>
                                                            <span>{sc.sfx.join(', ')}</span>
                                                        </div>
                                                        <div className="ambience-col">
                                                            <strong>Ambience:</strong>
                                                            <span>{sc.ambience}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="vfx-modal-footer">
                    <span className="vfx-footer-note">
                        Compatible with DaVinci Resolve, Unreal Engine 5.4, Blender 4.0, Houdini Solaris, and Avid Media Composer.
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="vfx-done-btn"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
