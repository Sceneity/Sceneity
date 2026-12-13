import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    X,
    Download,
    FileText,
    Share2,
    Clock,
    Sliders,
    Loader2,
    Table,
    FileCode,
    Layers,
    Box,
    Grid,
    FileSpreadsheet
} from 'lucide-react';
import storyboardApi from '../../api/storyboardApi';
import { toast } from 'react-toastify';
import './ExportDialog.css';

export default function ExportDialog({ storyboardId, isOpen, onClose }: any) {
    const navigate = useNavigate();
    const [exportingType, setExportingType] = useState<any>(null);
    const [panelsCount, setPanelsCount] = useState(4);

    if (!isOpen) return null;

    const handleExportMultiPanelPdf = async () => {
        setExportingType(`pdf_${panelsCount}`);
        try {
            const res = await storyboardApi.exportMultiPanelPdf(storyboardId, panelsCount);
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `storyboard_${panelsCount}panel_${storyboardId}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success(`Production Storyboard (${panelsCount} panels/page) PDF downloaded!`);
        } catch (err) {
            console.error('Failed to export multi-panel PDF:', err);
            toast.error('Failed to generate multi-panel PDF');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportJson = async () => {
        setExportingType('json');
        try {
            const res = await storyboardApi.exportJson(storyboardId);
            const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data, null, 2));
            const a = document.createElement('a');
            a.href = dataStr;
            a.download = `storyboard_${storyboardId}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            toast.success('JSON export downloaded!');
        } catch (err) {
            console.error('Failed to export JSON:', err);
            toast.error('Failed to export JSON');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportEdl = async () => {
        setExportingType('edl');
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
            console.error('Failed to export EDL:', err);
            toast.error('Failed to export CMX 3600 EDL');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportOtio = async () => {
        setExportingType('otio');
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
            console.error('Failed to export OTIO:', err);
            toast.error('Failed to export OTIO');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportPrevisUsd = async () => {
        setExportingType('usd');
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
            console.error('Failed to export USD previs:', err);
            toast.error('Failed to export USD previs');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportCsv = async () => {
        setExportingType('csv');
        try {
            const res = await storyboardApi.exportShotListCsv(storyboardId);
            const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `shot_list_${storyboardId}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('Shot list CSV downloaded!');
        } catch (err) {
            console.error('Failed to export CSV:', err);
            toast.error('Failed to export CSV shot list');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportFountain = async () => {
        setExportingType('fountain');
        try {
            const res = await storyboardApi.exportScreenplayFountain(storyboardId);
            const blob = new Blob([res.data], { type: 'text/plain;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `screenplay_${storyboardId}.fountain`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            toast.success('Screenplay (.fountain) downloaded!');
        } catch (err) {
            console.error('Failed to export Fountain:', err);
            toast.error('Failed to export Fountain screenplay');
        } finally {
            setExportingType(null);
        }
    };

    const handleExportTimeline = async () => {
        setExportingType('timeline');
        try {
            const res = await storyboardApi.exportTimeline(storyboardId);
            toast.success(`Handoff created! ${res.data?.data?.timeline?.tracks?.length || 1} video tracks assembled.`);
        } catch (err) {
            console.error('Failed to export timeline:', err);
            toast.error('Timeline export failed');
        } finally {
            setExportingType(null);
        }
    };

    const handleConvertFlow = async () => {
        setExportingType('flow');
        try {
            const res = await storyboardApi.convertFlow(storyboardId);
            const createdFlow = res.data?.data?.flow || res.data?.flow;
            toast.success('Handoff to Flow Studio ready!');
            onClose();
            if (createdFlow?.id) {
                navigate(`/flow/${createdFlow.id}`);
            } else {
                navigate('/flow', { state: { storyboardId, autoImportStoryboard: true } });
            }
        } catch (err) {
            console.error('Failed to convert flow:', err);
            toast.info('Launching Flow Studio pipeline...');
            onClose();
            navigate('/flow', { state: { storyboardId, autoImportStoryboard: true } });
        } finally {
            setExportingType(null);
        }
    };

    return (
        <div className="export-dialog-overlay">
            <div className="export-dialog-modal">
                {/* Header */}
                <div className="export-dialog-header">
                    <div className="export-header-left">
                        <div className="export-header-icon">
                            <Download size={18} />
                        </div>
                        <div>
                            <h2 className="export-header-title">Export & Production Handoff Hub</h2>
                            <p className="export-header-desc">
                                Output multi-panel PDFs, CMX 3600 EDL, OpenTimelineIO, 3D USD Previs, and production bibles.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="export-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Export Options Grid */}
                <div className="export-dialog-body">
                    <div className="export-grid">
                        {/* Multi-Panel PDF Storyboard */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon pdf">
                                    <Grid size={16} />
                                </div>
                                <h4 className="export-card-title">Multi-Panel Storyboard PDF</h4>
                                <p className="export-card-desc">
                                    Production deck with safe-frame borders, lens optics, and dialogue captions.
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
                                    <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Panels:</span>
                                    {[2, 4, 6].map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setPanelsCount(p)}
                                            style={{
                                                padding: '2px 7px',
                                                fontSize: 10.5,
                                                fontWeight: 700,
                                                borderRadius: 4,
                                                border: '1px solid',
                                                borderColor: panelsCount === p ? '#0284c7' : '#cbd5e1',
                                                background: panelsCount === p ? '#0284c7' : '#fff',
                                                color: panelsCount === p ? '#fff' : '#475569',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {p} / pg
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <button
                                onClick={handleExportMultiPanelPdf}
                                disabled={!!exportingType}
                                className="export-action-btn primary"
                            >
                                {exportingType?.startsWith('pdf_') ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Download PDF ({panelsCount} per page)</span>
                            </button>
                        </div>

                        {/* CMX 3600 Edit Decision List (EDL) */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                                    <FileSpreadsheet size={16} />
                                </div>
                                <h4 className="export-card-title">CMX 3600 EDL (NLE Handoff)</h4>
                                <p className="export-card-desc">
                                    Edit Decision List with SMPTE timecodes for DaVinci Resolve, Premiere Pro & Avid Media Composer.
                                </p>
                            </div>
                            <button
                                onClick={handleExportEdl}
                                disabled={!!exportingType}
                                className="export-action-btn"
                                style={{ background: '#059669', color: '#fff' }}
                            >
                                {exportingType === 'edl' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Export CMX 3600 EDL</span>
                            </button>
                        </div>

                        {/* OpenTimelineIO (.otio) */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                                    <Layers size={16} />
                                </div>
                                <h4 className="export-card-title">OpenTimelineIO (.otio)</h4>
                                <p className="export-card-desc">
                                    Modern Academy Software Foundation interchange format for VFX and editorial pipelines.
                                </p>
                            </div>
                            <button
                                onClick={handleExportOtio}
                                disabled={!!exportingType}
                                className="export-action-btn"
                                style={{ background: '#7c3aed', color: '#fff' }}
                            >
                                {exportingType === 'otio' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Export OTIO (.otio)</span>
                            </button>
                        </div>

                        {/* 3D Previs USD Cameras */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                                    <Box size={16} />
                                </div>
                                <h4 className="export-card-title">3D Previs USD Cameras (.usda)</h4>
                                <p className="export-card-desc">
                                    Universal Scene Description camera definitions for Unreal Engine 5.4, Blender 4.0, and Maya.
                                </p>
                            </div>
                            <button
                                onClick={handleExportPrevisUsd}
                                disabled={!!exportingType}
                                className="export-action-btn"
                                style={{ background: '#16a34a', color: '#fff' }}
                            >
                                {exportingType === 'usd' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Export USD Cameras</span>
                            </button>
                        </div>

                        {/* JSON Exchange */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon json">
                                    <Share2 size={16} />
                                </div>
                                <h4 className="export-card-title">Standard JSON Schema</h4>
                                <p className="export-card-desc">
                                    Full portable JSON schema with scenes, shots, bibles, and generation asset metadata.
                                </p>
                            </div>
                            <button
                                onClick={handleExportJson}
                                disabled={!!exportingType}
                                className="export-action-btn dark"
                            >
                                {exportingType === 'json' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Export JSON</span>
                            </button>
                        </div>

                        {/* Production Shot List CSV */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
                                    <Table size={16} />
                                </div>
                                <h4 className="export-card-title">Production Shot List (CSV)</h4>
                                <p className="export-card-desc">
                                    Spreadsheet with framing, optics, focal lengths, camera angles, actions, and takes for DP & AD.
                                </p>
                            </div>
                            <button
                                onClick={handleExportCsv}
                                disabled={!!exportingType}
                                className="export-action-btn"
                                style={{ background: '#059669', color: '#fff' }}
                            >
                                {exportingType === 'csv' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Download CSV</span>
                            </button>
                        </div>

                        {/* Screenplay Fountain Format */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                                    <FileCode size={16} />
                                </div>
                                <h4 className="export-card-title">Screenplay (.fountain)</h4>
                                <p className="export-card-desc">
                                    Industry-standard plain text screenplay format compatible with Final Draft, Highland, and WriterDuet.
                                </p>
                            </div>
                            <button
                                onClick={handleExportFountain}
                                disabled={!!exportingType}
                                className="export-action-btn"
                                style={{ background: '#d97706', color: '#fff' }}
                            >
                                {exportingType === 'fountain' ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>Download Fountain</span>
                            </button>
                        </div>

                        {/* Flow Studio DAG */}
                        <div className="export-grid-card">
                            <div>
                                <div className="export-card-icon flow">
                                    <Sliders size={16} />
                                </div>
                                <h4 className="export-card-title">Flow Studio DAG</h4>
                                <p className="export-card-desc">
                                    Converts all shots into generative node graphs with prompt chains and post-processing nodes.
                                </p>
                            </div>
                            <button
                                onClick={handleConvertFlow}
                                disabled={!!exportingType}
                                className="export-action-btn purple"
                            >
                                {exportingType === 'flow' ? <Loader2 size={13} className="animate-spin" /> : <Sliders size={13} />}
                                <span>Send to Flow</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="export-dialog-footer">
                    <button
                        onClick={onClose}
                        className="export-done-btn"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
