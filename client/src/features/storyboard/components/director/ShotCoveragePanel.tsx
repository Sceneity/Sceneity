import React from 'react';
import { Check, X } from 'lucide-react';
import './ShotCoveragePanel.css';

const RECOMMENDED_COVERAGE = [
    { id: 'establishing', label: 'Establishing Shot' },
    { id: 'master', label: 'Master Wide' },
    { id: 'medium', label: 'Medium Shot' },
    { id: 'close_up', label: 'Close-Up' },
    { id: 'ots', label: 'OTS' },
    { id: 'reverse_ots', label: 'Reverse OTS' },
    { id: 'reaction', label: 'Reaction Shot' },
    { id: 'insert', label: 'Insert Shot' }
];

export default function ShotCoveragePanel({ scenes, onCreateShot }: any) {
    if (!scenes || scenes.length === 0) return null;

    const analyzeCoverage = (scene: any) => {
        const shots = scene.shots || [];
        const existingTypes = new Set(shots.map( (s: any) => {
            const st = (s.shot_type || '').toLowerCase();
            if (st.includes('establishing') || st.includes('extreme_wide')) return 'establishing';
            if (st.includes('wide') || st.includes('master')) return 'master';
            if (st.includes('medium')) return 'medium';
            if (st.includes('close_up') || st.includes('choker')) return 'close_up';
            if (st.includes('ots')) return 'ots';
            if (st.includes('reverse')) return 'reverse_ots';
            if (st.includes('reaction')) return 'reaction';
            if (st.includes('insert')) return 'insert';
            return st;
        }));

        const results = RECOMMENDED_COVERAGE.map(cov => ({
            ...cov,
            exists: existingTypes.has(cov.id)
        }));

        const completed = results.filter(r => r.exists).length;
        const percentage = Math.round((completed / RECOMMENDED_COVERAGE.length) * 100);

        return { results, percentage, completed, total: RECOMMENDED_COVERAGE.length };
    };

    const handleCompleteCoverage = async (scene: any, coverage: any) => {
        const missing = coverage.results.find( (r: any) => !r.exists);
        if (!missing || !onCreateShot) return;
        try {
            await onCreateShot(scene.id, {
                shot_type: missing.id,
                title: `${missing.label} - Scene ${scene.scene_number || ''}`,
                visual_prompt: `Cinematic ${missing.label.toLowerCase()} in ${scene.heading || scene.location || 'environment'}, cinematic lighting, 8k film still`,
                duration: missing.id === 'establishing' ? 4.0 : 3.0
            });
        } catch (e) {
            console.error('Error creating coverage shot:', e);
        }
    };

    return (
        <div className="shot-coverage-container">
            <h3 className="text-xs font-bold mb-3">Missing Coverage</h3>
            <div className="coverage-scenes-list">
                {scenes.map( (scene: any) => {
                    const coverage = analyzeCoverage(scene);
                    return (
                        <div key={scene.id} className="coverage-card rounded-xl">
                            <div className="coverage-header">
                                <h4 className="text-[11px] font-bold m-0">Scene {scene.scene_number}: {scene.heading}</h4>
                                <span className="coverage-pct text-[11px] font-bold">{coverage.percentage}% Complete</span>
                            </div>
                            <div className="coverage-bar-container">
                                <div className="coverage-bar" style={{ width: `${coverage.percentage}%` }}></div>
                            </div>
                            <div className="coverage-items-grid">
                                {coverage.results.map(item => (
                                    <div key={item.id} className={`coverage-item text-[11px] ${item.exists ? 'exists' : 'missing'}`}>
                                        {item.exists ? <Check size={12} className="check-icon" /> : <X size={12} className="x-icon" />}
                                        <span>{item.label}</span>
                                    </div>
                                ))}
                            </div>
                            {coverage.percentage < 100 && (
                                <button
                                    className="complete-coverage-btn text-[11px]"
                                    onClick={() => handleCompleteCoverage(scene, coverage)}
                                >
                                    Complete Coverage
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
