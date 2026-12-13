import React, { useState, useMemo } from 'react';
import { X, ClipboardList, List, Box, Calendar } from 'lucide-react';
import './ProductionBreakdownDialog.css';

export default function ProductionBreakdownDialog({ storyboard, scenes = [], isOpen, onClose }: any) {
    const [activeTab, setActiveTab] = useState('shotlist');

    const allShots = useMemo(() => {
        return scenes.flatMap((s: any) => (s.shots || []).map( (shot: any) => ({ ...shot, sceneNumber: s.scene_number })));
    }, [scenes]);

    // Derived lists
    const allLocations = useMemo(() => {
        const locs: Record<string, number> = {};
        scenes.forEach((s: any) => {
            if (s.location) {
                if (!locs[s.location]) locs[s.location] = 0;
                locs[s.location]!++;
            }
        });
        return Object.entries(locs).map(([name, count]) => ({ name, count }));
    }, [scenes]);

    const allCharacters = useMemo<string[]>(() => {
        const chars = new Set<string>();
        allShots.forEach((shot: any) => {
            if (shot.metadata?.characters) {
                shot.metadata.characters.forEach((c: any) => chars.add(String(c)));
            }
        });
        return Array.from(chars);
    }, [allShots]);

    const allProps = useMemo<string[]>(() => {
        const props = new Set<string>();
        allShots.forEach((shot: any) => {
            if (shot.metadata?.props) {
                shot.metadata.props.forEach((p: any) => props.add(String(p)));
            }
        });
        return Array.from(props);
    }, [allShots]);

    const allEquipment = useMemo<string[]>(() => {
        const equip = new Set<string>();
        allShots.forEach((shot: any) => {
            if (shot.camera_angle) equip.add(String(shot.camera_angle));
            if (shot.camera_movement) equip.add(String(shot.camera_movement));
        });
        return Array.from(equip).filter(e => e && e !== 'None');
    }, [allShots]);

    const scheduleByLocation = useMemo<Record<string, any[]>>(() => {
        const grouped: Record<string, any[]> = {};
        scenes.forEach((scene: any) => {
            const loc = String(scene.location || 'Unknown Location');
            if (!grouped[loc]) grouped[loc] = [];
            (scene.shots || []).forEach((shot: any) => {
                grouped[loc]!.push({
                    scene: scene.scene_number,
                    shot: shot.shot_number,
                    chars: shot.metadata?.characters || [],
                    equipment: [shot.camera_angle, shot.camera_movement].filter(Boolean),
                    duration: shot.duration_frames ? Math.round(shot.duration_frames / 24) : 0
                });
            });
        });
        return grouped;
    }, [scenes]);

    if (!isOpen) return null;

    return (
        <div className="pb-dialog-overlay">
            <div className="pb-dialog-modal">
                {/* Header */}
                <div className="pb-dialog-header">
                    <div className="pb-header-left">
                        <div className="pb-header-icon">
                            <ClipboardList size={18} />
                        </div>
                        <div>
                            <h2 className="pb-header-title">Production Breakdown</h2>
                            <p className="pb-header-desc">
                                Auto-generated production documents from storyboard data.
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="pb-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="pb-tabs">
                    <button
                        type="button"
                        onClick={() => setActiveTab('shotlist')}
                        className={`pb-tab-btn ${activeTab === 'shotlist' ? 'active' : ''}`}
                    >
                        <List size={14} />
                        <span>Shot List</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('production')}
                        className={`pb-tab-btn ${activeTab === 'production' ? 'active' : ''}`}
                    >
                        <Box size={14} />
                        <span>Production List</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('schedule')}
                        className={`pb-tab-btn ${activeTab === 'schedule' ? 'active' : ''}`}
                    >
                        <Calendar size={14} />
                        <span>Shooting Schedule</span>
                    </button>
                </div>

                {/* Content Body */}
                <div className="pb-dialog-body">
                    {activeTab === 'shotlist' && (
                        <table className="pb-table">
                            <thead>
                                <tr>
                                    <th>Shot #</th>
                                    <th>Scene</th>
                                    <th>Shot Type</th>
                                    <th>Camera</th>
                                    <th>Movement</th>
                                    <th>Duration</th>
                                    <th>Characters</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allShots.map((shot: any) => (
                                    <tr key={shot.id}>
                                        <td>{shot.shot_number}</td>
                                        <td>{shot.sceneNumber}</td>
                                        <td>{shot.shot_type || '-'}</td>
                                        <td>{shot.camera_angle || '-'}</td>
                                        <td>{shot.camera_movement || '-'}</td>
                                        <td>{shot.duration_frames ? Math.round(shot.duration_frames / 24) + 's' : '-'}</td>
                                        <td>{shot.metadata?.characters?.join(', ') || '-'}</td>
                                        <td>{shot.status || 'Draft'}</td>
                                    </tr>
                                ))}
                                {allShots.length === 0 && (
                                    <tr><td colSpan={8} style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>No shots available.</td></tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'production' && (
                        <div className="pb-list-grid">
                            <div className="pb-list-card">
                                <h4 className="pb-list-title">Locations ({allLocations.length})</h4>
                                <ul className="pb-list">
                                    {allLocations.map((loc, i) => (
                                        <li key={i}>{loc.name} <span className="pb-badge">{loc.count} scene(s)</span></li>
                                    ))}
                                </ul>
                            </div>
                            <div className="pb-list-card">
                                <h4 className="pb-list-title">Characters ({allCharacters.length})</h4>
                                <ul className="pb-list">
                                    {allCharacters.map((char, i) => <li key={i}>{char}</li>)}
                                </ul>
                            </div>
                            <div className="pb-list-card">
                                <h4 className="pb-list-title">Props ({allProps.length})</h4>
                                <ul className="pb-list">
                                    {allProps.map((prop, i) => <li key={i}>{prop}</li>)}
                                </ul>
                            </div>
                            <div className="pb-list-card">
                                <h4 className="pb-list-title">Equipment ({allEquipment.length})</h4>
                                <ul className="pb-list">
                                    {allEquipment.map((eq, i) => <li key={i}>{eq}</li>)}
                                </ul>
                            </div>
                        </div>
                    )}

                    {activeTab === 'schedule' && (
                        <div>
                            {Object.entries(scheduleByLocation).map(([location, shots]) => (
                                <div key={location} className="pb-schedule-group">
                                    <h4 className="pb-schedule-title">{location}</h4>
                                    <table className="pb-table">
                                        <thead>
                                            <tr>
                                                <th>Scene/Shot</th>
                                                <th>Characters</th>
                                                <th>Equipment</th>
                                                <th>Est. Time</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {shots.map((s: any, i: any) => (
                                                <tr key={i}>
                                                    <td>Sc {s.scene}, Sh {s.shot}</td>
                                                    <td>{s.chars.join(', ') || '-'}</td>
                                                    <td>{s.equipment.join(', ') || '-'}</td>
                                                    <td>{s.duration}m</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ))}
                            {Object.keys(scheduleByLocation).length === 0 && (
                                <p style={{ textAlign: 'center', padding: '16px', color: '#64748b' }}>No schedule data available.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="pb-dialog-footer">
                    <button
                        onClick={onClose}
                        className="pb-done-btn"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
