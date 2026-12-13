import React from 'react';
import './CompositionAssistant.css';

export default function CompositionAssistant({ shot, onUpdateShot }: any) {
    const compGuide = shot?.metadata?.compositionGuide || {
        ruleOfThirds: false,
        leadingLines: false,
        symmetry: false,
        negativeSpace: 'balanced',
        headroom: 'normal',
        lookRoom: 'normal',
        foreground: '',
        midground: '',
        background: '',
        subjectPlacement: 'center'
    };

    const updateGuide = (key: any, value: any) => {
        onUpdateShot(shot.id, {
            metadata: {
                ...(shot.metadata || {}),
                compositionGuide: {
                    ...compGuide,
                    [key]: value
                }
            }
        });
    };

    return (
        <div className="composition-assistant rounded-xl">
            <h4 className="text-xs font-bold ca-title">Composition Assistant</h4>
            
            <div className="ca-toggles-grid">
                <label className="ca-toggle text-[11px]">
                    <input type="checkbox" checked={compGuide.ruleOfThirds} onChange={e => updateGuide('ruleOfThirds', e.target.checked)} />
                    Rule of Thirds Grid
                </label>
                <label className="ca-toggle text-[11px]">
                    <input type="checkbox" checked={compGuide.leadingLines} onChange={e => updateGuide('leadingLines', e.target.checked)} />
                    Leading Lines
                </label>
                <label className="ca-toggle text-[11px]">
                    <input type="checkbox" checked={compGuide.symmetry} onChange={e => updateGuide('symmetry', e.target.checked)} />
                    Symmetry
                </label>
            </div>

            <div className="ca-field-group">
                <label className="text-[11px] font-bold">Subject Placement</label>
                <select className="ca-select rounded-lg" value={compGuide.subjectPlacement} onChange={e => updateGuide('subjectPlacement', e.target.value)}>
                    <option value="center">Center</option>
                    <option value="left_third">Left Third</option>
                    <option value="right_third">Right Third</option>
                    <option value="golden_left">Golden Ratio Left</option>
                    <option value="golden_right">Golden Ratio Right</option>
                </select>
            </div>

            <div className="ca-row">
                <div className="ca-field-group flex-1">
                    <label className="text-[11px] font-bold">Headroom</label>
                    <select className="ca-select rounded-lg" value={compGuide.headroom} onChange={e => updateGuide('headroom', e.target.value)}>
                        <option value="tight">Tight</option>
                        <option value="normal">Normal</option>
                        <option value="loose">Loose</option>
                    </select>
                </div>
                <div className="ca-field-group flex-1">
                    <label className="text-[11px] font-bold">Look Room</label>
                    <select className="ca-select rounded-lg" value={compGuide.lookRoom} onChange={e => updateGuide('lookRoom', e.target.value)}>
                        <option value="tight">Tight</option>
                        <option value="normal">Normal</option>
                        <option value="loose">Loose</option>
                    </select>
                </div>
            </div>

            <div className="ca-depth-layers">
                <label className="text-[11px] font-bold">Depth Layers</label>
                <input className="ca-input rounded-lg text-[11px]" placeholder="Foreground..." value={compGuide.foreground} onChange={e => updateGuide('foreground', e.target.value)} />
                <input className="ca-input rounded-lg text-[11px]" placeholder="Midground..." value={compGuide.midground} onChange={e => updateGuide('midground', e.target.value)} />
                <input className="ca-input rounded-lg text-[11px]" placeholder="Background..." value={compGuide.background} onChange={e => updateGuide('background', e.target.value)} />
            </div>
        </div>
    );
}
