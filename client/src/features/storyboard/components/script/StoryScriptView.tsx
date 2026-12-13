import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, Sparkles, BookOpen, Loader2, CheckCircle2, 
  Users, MapPin, Package, Film, ArrowRight, Plus, Trash2,
  Columns3, Upload, Download, Flame, Swords, Shield, ChevronDown
} from 'lucide-react';
import { toast } from 'react-toastify';
import storyboardApi from '../../api/storyboardApi';
import ShotCard from '../canvas/ShotCard';
import './StoryScriptView.css';

const STRUCTURE_TEMPLATES = {
    three_act: {
        label: 'Three-Act Structure',
        acts: [
            { id: 'act_1', name: 'Act I: Setup & Inciting Incident', description: 'Establish the status quo, ordinary world, and the catalyst that disrupts balance.' },
            { id: 'act_2', name: 'Act II: Confrontation & Midpoint', description: 'Rising stakes, escalating conflicts, unexpected allies, and the midpoint crisis.' },
            { id: 'act_3', name: 'Act III: Climax & Resolution', description: 'Highest stakes confrontation, sacrifice, transformation, and new equilibrium.' }
        ],
        beats: [
            { id: 'beat_1', name: 'Opening Image', description: 'Visual snapshot establishing the tone, world, and hero flaw.' },
            { id: 'beat_2', name: 'Inciting Incident', description: 'Disruptive crisis or call to action.' },
            { id: 'beat_3', name: 'Plot Point 1', description: 'Hero crosses into the unfamiliar world; no turning back.' },
            { id: 'beat_4', name: 'Midpoint Reversal', description: 'Victory shifts into extreme peril; stakes become personal.' },
            { id: 'beat_5', name: 'All Is Lost', description: 'Rock bottom; mentor or plan is lost.' },
            { id: 'beat_6', name: 'Climax & Final Battle', description: 'Ultimate test of strength, values, and willpower.' },
            { id: 'beat_7', name: 'Resolution', description: 'Aftermath, new status quo, and hero transformed.' }
        ]
    },
    hero_journey: {
        label: "Hero's Journey (Monomyth)",
        acts: [
            { id: 'act_1', name: 'Departure', description: 'Ordinary World, Call to Adventure, and Crossing the First Threshold.' },
            { id: 'act_2', name: 'Initiation', description: 'Tests, Allies, Enemies, Inmost Cave, and Supreme Ordeal.' },
            { id: 'act_3', name: 'Return', description: 'The Road Back, Resurrection, and Return with the Elixir.' }
        ],
        beats: [
            { id: 'beat_1', name: 'Ordinary World', description: 'The hero living under normal or restricted conditions.' },
            { id: 'beat_2', name: 'Call to Adventure', description: 'An urgent mission or crisis emerges.' },
            { id: 'beat_3', name: 'Refusal of the Call', description: 'Doubts, reluctance, or fear of sacrifice.' },
            { id: 'beat_4', name: 'Meeting the Mentor', description: 'Gaining guidance, secret lore, or iconic gear.' },
            { id: 'beat_5', name: 'Crossing First Threshold', description: 'Leaving home and entering the perilous unknown.' },
            { id: 'beat_6', name: 'Tests, Allies & Enemies', description: 'Assembling the strike team and meeting adversaries.' },
            { id: 'beat_7', name: 'Approach to Inmost Cave', description: 'Reaching the core of the villain citadel.' },
            { id: 'beat_8', name: 'The Supreme Ordeal', description: 'Confronting death and darkest personal truth.' },
            { id: 'beat_9', name: 'Seizing the Reward', description: 'Securing the relic, weapon, or critical insight.' },
            { id: 'beat_10', name: 'The Road Back', description: 'Desperate race against the clock as forces retaliate.' },
            { id: 'beat_11', name: 'Resurrection / Climax', description: 'Near-death transformation leading to final victory.' },
            { id: 'beat_12', name: 'Return with Elixir', description: 'Returning home with power to heal or protect the world.' }
        ]
    },
    save_the_cat: {
        label: 'Save The Cat! (15 Beats)',
        acts: [
            { id: 'act_1', name: 'Act I (0% - 20%)', description: 'Opening Image, Theme Stated, Set-up, Catalyst, Debate, Break into Two.' },
            { id: 'act_2', name: 'Act II (20% - 80%)', description: 'B Story, Fun & Games, Midpoint, Bad Guys Close In, All Is Lost, Dark Night of the Soul.' },
            { id: 'act_3', name: 'Act III (80% - 100%)', description: 'Break into Three, Climax Finale, and Final Image.' }
        ],
        beats: [
            { id: 'beat_1', name: 'Opening Image', description: 'Visual proof of the starting point before change.' },
            { id: 'beat_2', name: 'Theme Stated', description: 'Conversational mention of the thematic argument.' },
            { id: 'beat_3', name: 'Set-up', description: 'Characters, ordinary world, and stakes laid out.' },
            { id: 'beat_4', name: 'Catalyst', description: 'The knock on the door that upends everything.' },
            { id: 'beat_5', name: 'Debate', description: 'Can the hero survive this? Weighing the risk.' },
            { id: 'beat_6', name: 'Break into Two', description: 'Active leap into the upside-down world.' },
            { id: 'beat_7', name: 'B Story', description: 'Relationship or subplot embodying the theme.' },
            { id: 'beat_8', name: 'Fun and Games', description: 'The core trailer promise of the cinematic premise.' },
            { id: 'beat_9', name: 'Midpoint', description: 'False victory or defeat; countdown initiated.' },
            { id: 'beat_10', name: 'Bad Guys Close In', description: 'Internal team division and mounting enemy pressure.' },
            { id: 'beat_11', name: 'All Is Lost', description: 'Whiff of death; the darkest hour.' },
            { id: 'beat_12', name: 'Dark Night of the Soul', description: 'Epiphany through sorrow; discovering the key lesson.' },
            { id: 'beat_13', name: 'Break into Three', description: 'Combining action with newly learned wisdom.' },
            { id: 'beat_14', name: 'Finale', description: 'High-voltage multi-stage climax.' },
            { id: 'beat_15', name: 'Final Image', description: 'Visual mirror to opening image proving transformation.' }
        ]
    },
    action_setpiece: {
        label: 'Blockbuster Action Set-Piece',
        acts: [
            { id: 'act_1', name: 'Incursion & Breach', description: 'Tactical infiltration and surprise attack.' },
            { id: 'act_2', name: 'Escalation & Pursuit', description: 'Superhuman power clashes and environmental chaos.' },
            { id: 'act_3', name: 'Collapse & Aftermath', description: 'Catastrophic escape and extraction.' }
        ],
        beats: [
            { id: 'beat_1', name: 'The Tactical Breach', description: 'Stealth entry into enemy perimeter.' },
            { id: 'beat_2', name: 'Alarm & Counter-Force', description: 'Heavy reinforcements engage; weapons free.' },
            { id: 'beat_3', name: 'Kinetic Pursuit', description: 'High-speed vehicular or aerial dogfight.' },
            { id: 'beat_4', name: 'Superhuman Showdown', description: 'Core clash of signature abilities.' },
            { id: 'beat_5', name: 'Environmental Cataclysm', description: 'Bridge/skyscraper/vessel collapses around them.' },
            { id: 'beat_6', name: 'The Last-Second Escape', description: 'Narrow extraction as dust settles over the wreckage.' }
        ]
    }
};

export default function StoryScriptView({
    storyboard,
    scenes = [],
    onUpdateStoryboard,
    onPlayShot,
    onUpdateShot,
    onQuickGenerateShot
}: any) {
    const fileInputRef = useRef<any>(null);
    const [activeTab, setActiveTab] = useState('screenplay'); // 'screenplay' | 'split' | 'structure'
    const [screenplayText, setScreenplayText] = useState(storyboard?.screenplay_raw || '');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisData, setAnalysisData] = useState<any>(null);
    const [isApplying, setIsApplying] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    // Structure state - dynamic from storyboard entity
    const [logline, setLogline] = useState(storyboard?.logline || '');
    const [synopsis, setSynopsis] = useState(storyboard?.synopsis || '');
    const [acts, setActs] = useState(storyboard?.act_structure || []);
    const [beats, setBeats] = useState(storyboard?.story_beats || []);

    useEffect(() => {
        if (storyboard) {
            setScreenplayText(storyboard.screenplay_raw || '');
            setLogline(storyboard.logline || '');
            setSynopsis(storyboard.synopsis || '');
            setActs(storyboard.act_structure || []);
            setBeats(storyboard.story_beats || []);
        }
    }, [storyboard]);

    const handleSaveScriptText = () => {
        if (onUpdateStoryboard) {
            onUpdateStoryboard({ screenplay_raw: screenplayText });
        }
    };

    const handleFileUpload = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            const content = evt.target?.result;
            if (typeof content !== 'string') return;

            try {
                toast.info(`Parsing ${file.name}...`);
                const isFdx = file.name.endsWith('.fdx');
                const res = await storyboardApi.importScreenplay({
                    format: isFdx ? 'fdx' : 'fountain',
                    content
                });

                if (res.data?.fountainText) {
                    setScreenplayText(res.data.fountainText);
                    if (onUpdateStoryboard) {
                        onUpdateStoryboard({ screenplay_raw: res.data.fountainText });
                    }
                    toast.success(`Imported ${res.data.blockCount} screenplay blocks!`);
                } else {
                    setScreenplayText(content);
                    toast.success('Script imported successfully!');
                }
            } catch (err) {
                console.error('Import failed:', err);
                setScreenplayText(content);
                toast.success('File loaded as text.');
            }
        };
        reader.readAsText(file);
    };

    const handleAnalyzeScript = async () => {
        if (!screenplayText.trim()) {
            toast.error('Please enter a screenplay to analyze.');
            return;
        }
        
        setIsAnalyzing(true);
        try {
            const response = await storyboardApi.analyzeScript({ screenplay: screenplayText });
            const data = response.data?.data || response.data;
            setAnalysisData(data);
            
            if (data?.acts && (!acts || acts.length === 0)) {
                setActs(data.acts);
            }
            if (data?.beats && (!beats || beats.length === 0)) {
                setBeats(data.beats);
            }
            if (data?.logline && !logline) {
                setLogline(data.logline);
            }
            if (data?.synopsis && !synopsis) {
                setSynopsis(data.synopsis);
            }

            toast.success('Script analyzed successfully!');
        } catch (error) {
            console.error('Failed to analyze script', error);
            toast.error('Failed to analyze script. Please try again.');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleApplyAnalysis = async () => {
        if (!storyboard?.id || !analysisData) return;
        
        setIsApplying(true);
        try {
            await storyboardApi.applyScriptAnalysis(storyboard.id, analysisData);
            toast.success('Analysis applied to production!');
            setAnalysisData(null);
        } catch (error) {
            console.error('Failed to apply analysis', error);
            toast.error('Failed to apply analysis to production.');
        } finally {
            setIsApplying(false);
        }
    };

    const handleExportPdf = async () => {
        if (!storyboard?.id) return;
        setIsExporting(true);
        try {
            const res = await storyboardApi.exportScreenplayPdf(storyboard.id);
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${(storyboard.title || 'Screenplay').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast.success('Hollywood Standard Screenplay PDF downloaded!');
        } catch (err) {
            console.error('PDF export failed:', err);
            toast.error('Failed to export Screenplay PDF');
        } finally {
            setIsExporting(false);
        }
    };

    const handleExportFountain = async () => {
        if (!storyboard?.id) return;
        try {
            const res = await storyboardApi.exportScreenplayFountain(storyboard.id);
            const blob = new Blob([res.data], { type: 'text/plain' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${(storyboard.title || 'Screenplay').replace(/[^a-zA-Z0-9_-]/g, '_')}.fountain`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast.success('Fountain Screenplay file downloaded!');
        } catch (err) {
            console.error('Fountain export failed:', err);
            toast.error('Failed to export Fountain file');
        }
    };

    const handleApplyTemplate = (templateKey: any) => {
        const tpl = (STRUCTURE_TEMPLATES as Record<string, any>)[templateKey];
        if (!tpl) return;
        setActs(tpl.acts);
        setBeats(tpl.beats);
        saveStructureUpdates({
            act_structure: tpl.acts,
            story_beats: tpl.beats
        });
        toast.success(`Applied ${tpl.label} template!`);
    };

    const saveStructureUpdates = (updates = {}) => {
        if (onUpdateStoryboard) {
            onUpdateStoryboard({
                logline,
                synopsis,
                act_structure: acts,
                story_beats: beats,
                screenplay_raw: screenplayText,
                ...updates
            });
        }
    };

    const handleAddAct = () => {
        const newActNum = acts.length + 1;
        const newActs = [...acts, { id: `act_${Date.now()}`, name: `Act ${newActNum}`, description: '' }];
        setActs(newActs);
        saveStructureUpdates({ act_structure: newActs });
    };

    const handleRemoveAct = (index: any) => {
        const newActs = acts.filter((_: any, i: any) => i !== index);
        setActs(newActs);
        saveStructureUpdates({ act_structure: newActs });
    };

    const handleActChange = (index: any, value: any) => {
        const newActs = [...acts];
        newActs[index] = { ...newActs[index], description: value };
        setActs(newActs);
    };

    const handleAddBeat = () => {
        const newBeatNum = beats.length + 1;
        const newBeats = [...beats, { id: `beat_${Date.now()}`, name: `Beat ${newBeatNum}`, description: '' }];
        setBeats(newBeats);
        saveStructureUpdates({ story_beats: newBeats });
    };

    const handleRemoveBeat = (index: any) => {
        const newBeats = beats.filter((_: any, i: any) => i !== index);
        setBeats(newBeats);
        saveStructureUpdates({ story_beats: newBeats });
    };

    const handleBeatChange = (index: any, value: any) => {
        const newBeats = [...beats];
        newBeats[index] = { ...newBeats[index], description: value };
        setBeats(newBeats);
    };

    return (
        <div className="story-script-view">
            {/* Hidden file input for .fountain, .fdx, .txt import */}
            <input
                ref={fileInputRef}
                type="file"
                accept=".fountain,.fdx,.txt"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
            />

            <div className="script-view-header">
                <div className="script-header-title-block">
                    <h2>Screenplay & Narrative Studio</h2>
                    <p>Standard Hollywood screenplay formatting, automatic AI breakdown, and beat structure templates.</p>
                </div>

                {/* Import / Export & Tab Bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="script-io-actions-bar" style={{ display: 'flex', gap: 6 }}>
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="script-action-btn"
                            title="Import .fountain, .fdx, or text file"
                        >
                            <Upload size={13} />
                            <span>Import Script</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleExportPdf}
                            disabled={isExporting}
                            className="script-action-btn"
                            title="Export Industry Standard PDF (Courier 12pt)"
                        >
                            {isExporting ? <Loader2 size={13} className="spin" /> : <Download size={13} />}
                            <span>Screenplay PDF</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleExportFountain}
                            className="script-action-btn"
                            title="Export .fountain format"
                        >
                            <FileText size={13} />
                            <span>Fountain</span>
                        </button>
                    </div>

                    <div className="script-tabs-bar">
                        <button 
                            className={`script-tab-btn ${activeTab === 'screenplay' ? 'active' : ''}`}
                            onClick={() => setActiveTab('screenplay')}
                        >
                            <FileText size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} />
                            Screenplay
                        </button>
                        <button 
                            className={`script-tab-btn ${activeTab === 'split' ? 'active' : ''}`}
                            onClick={() => setActiveTab('split')}
                        >
                            <Columns3 size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} />
                            Script + Storyboard
                        </button>
                        <button 
                            className={`script-tab-btn ${activeTab === 'structure' ? 'active' : ''}`}
                            onClick={() => setActiveTab('structure')}
                        >
                            <BookOpen size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} />
                            Story Structure
                        </button>
                    </div>
                </div>
            </div>

            {activeTab === 'screenplay' ? (
                <div className="screenplay-grid-layout">
                    {/* Left Panel: Screenplay Editor */}
                    <div className="script-editor-card">
                        <div className="editor-card-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <h3 className="editor-card-title">Screenplay Draft</h3>
                                <span className="screenplay-format-tag" title="Industry standard Courier screenplay format">
                                    Courier 12pt Standard
                                </span>
                            </div>
                            <button 
                                className="btn-parse-script"
                                onClick={handleAnalyzeScript}
                                disabled={isAnalyzing || !screenplayText.trim()}
                            >
                                {isAnalyzing ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                                {isAnalyzing ? 'Analyzing Script...' : 'AI Breakdown Script'}
                            </button>
                        </div>
                        <textarea
                            className="screenplay-textarea"
                            placeholder="Write or paste your screenplay here...

INT. CRYPTIC ARCHIVE - NIGHT

Rain lashes against reinforced obsidian glass. MARCUS (30s, tactical suit) examines the glowing alien glyph on the terminal.

MARCUS
(whispering)
The seal has been breached.

A low sonic resonance shakes the foundation.

CUT TO:"
                            value={screenplayText}
                            onChange={(e) => setScreenplayText(e.target.value)}
                            onBlur={handleSaveScriptText}
                        />
                    </div>

                    {/* Right Panel: Analysis Results */}
                    <div className="analysis-results-card">
                        <div className="editor-card-header">
                            <h3 className="editor-card-title">Script Breakdown & Bibles</h3>
                        </div>
                        
                        {!analysisData ? (
                            <div className="analysis-empty-box">
                                <Sparkles size={32} />
                                <p>Write or import your screenplay, then click <strong>"AI Breakdown Script"</strong> to automatically extract characters, locations, props, scenes, and action moments.</p>
                            </div>
                        ) : (
                            <>
                                <div className="analysis-content-scroller">
                                    {/* Stats */}
                                    <div className="analysis-stat-pills">
                                        <div className="analysis-pill"><Users size={12} style={{ display: 'inline', marginRight: 4 }} />{analysisData.characters?.length || 0} Characters</div>
                                        <div className="analysis-pill"><MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />{analysisData.locations?.length || 0} Locations</div>
                                        <div className="analysis-pill"><Package size={12} style={{ display: 'inline', marginRight: 4 }} />{analysisData.props?.length || 0} Props</div>
                                        <div className="analysis-pill"><Film size={12} style={{ display: 'inline', marginRight: 4 }} />{analysisData.scenes?.length || 0} Scenes</div>
                                    </div>

                                    {/* Characters */}
                                    {analysisData.characters?.length > 0 && (
                                        <div className="analysis-section">
                                            <h4 className="analysis-section-title">Characters Detected</h4>
                                            {analysisData.characters.map((char: any, i: any) => (
                                                <div key={i} className="analysis-item-row">
                                                    <div className="analysis-item-header">
                                                        <span className="analysis-item-name">{char.name}</span>
                                                        {char.role && <span className="analysis-item-tag">{char.role}</span>}
                                                    </div>
                                                    <p className="analysis-item-desc">{char.description || char.personality}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Locations */}
                                    {analysisData.locations?.length > 0 && (
                                        <div className="analysis-section">
                                            <h4 className="analysis-section-title">Locations & Architecture</h4>
                                            {analysisData.locations.map((loc: any, i: any) => (
                                                <div key={i} className="analysis-item-row">
                                                    <div className="analysis-item-header">
                                                        <span className="analysis-item-name">{loc.name}</span>
                                                        {loc.int_ext && <span className="analysis-item-tag">{loc.int_ext} • {loc.time_of_day || 'DAY'}</span>}
                                                    </div>
                                                    <p className="analysis-item-desc">{loc.description}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    
                                    {/* Props */}
                                    {analysisData.props?.length > 0 && (
                                        <div className="analysis-section">
                                            <h4 className="analysis-section-title">Props & Signature Tech</h4>
                                            {analysisData.props.map((prop: any, i: any) => (
                                                <div key={i} className="analysis-item-row">
                                                    <div className="analysis-item-header">
                                                        <span className="analysis-item-name">{prop.name}</span>
                                                    </div>
                                                    <p className="analysis-item-desc">{prop.description}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                
                                <button 
                                    className="btn-apply-analysis"
                                    onClick={handleApplyAnalysis}
                                    disabled={isApplying}
                                >
                                    {isApplying ? <Loader2 size={16} className="spin" /> : <CheckCircle2 size={16} />}
                                    {isApplying ? 'Applying to Storyboard...' : 'Apply Breakdown to Storyboard'}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            ) : activeTab === 'structure' ? (
                <div className="story-structure-dashboard">
                    {/* Structure Template Quick-Picker Bar */}
                    <div className="structure-template-picker-card" style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: 12,
                        padding: '14px 18px',
                        marginBottom: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10
                    }}>
                        <div>
                            <h3 style={{ fontSize: 13, fontWeight: 700, margin: '0 0 2px 0', color: '#0f172a' }}>
                                Heroic Narrative Structure Templates
                            </h3>
                            <p style={{ fontSize: 11, color: '#64748b', margin: 0 }}>
                                Load pre-configured blockbuster act and beat milestones.
                            </p>
                        </div>

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {Object.entries(STRUCTURE_TEMPLATES).map(([key, tpl]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleApplyTemplate(key)}
                                    style={{
                                        fontSize: 11,
                                        fontWeight: 600,
                                        padding: '5px 10px',
                                        borderRadius: 8,
                                        background: '#f1f5f9',
                                        border: '1px solid #e2e8f0',
                                        color: '#334155',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease'
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.background = '#e6f6f7'; e.currentTarget.style.borderColor = '#106876'; e.currentTarget.style.color = '#106876'; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#334155'; }}
                                >
                                    ⚡ {tpl.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="story-metadata-grid">
                        <div className="story-field-card">
                            <h3 className="story-field-label">Logline</h3>
                            <textarea 
                                className="story-field-textarea"
                                value={logline}
                                onChange={(e) => setLogline(e.target.value)}
                                rows={3}
                                placeholder="A one-sentence summary of your film's protagonist, goal, conflict, and stakes..."
                                onBlur={() => saveStructureUpdates({ logline })}
                            />
                        </div>
                        <div className="story-field-card">
                            <h3 className="story-field-label">Synopsis & Treatment</h3>
                            <textarea 
                                className="story-field-textarea"
                                value={synopsis}
                                onChange={(e) => setSynopsis(e.target.value)}
                                rows={3}
                                placeholder="Comprehensive multi-paragraph plot treatment..."
                                onBlur={() => saveStructureUpdates({ synopsis })}
                            />
                        </div>
                    </div>

                    <div className="story-field-card">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                            <h3 className="story-field-label" style={{ margin: 0 }}>Act Structure</h3>
                            <button
                                type="button"
                                onClick={handleAddAct}
                                style={{
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    backgroundColor: '#106876',
                                    color: '#ffffff',
                                    border: 'none',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                }}
                            >
                                <Plus size={12} />
                                <span>Add Act</span>
                            </button>
                        </div>

                        {acts.length > 0 ? (
                            <div className="acts-cards-grid">
                                {acts.map((act: any, i: any) => (
                                    <div key={act.id || i} className="act-card">
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span className="act-card-badge">Act {i + 1}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveAct(i)}
                                                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                                                title="Remove Act"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                        <h4 className="act-card-title">{act.name}</h4>
                                        <textarea 
                                            className="story-field-textarea"
                                            value={act.description || ''}
                                            onChange={(e) => handleActChange(i, e.target.value)}
                                            rows={4}
                                            placeholder="Describe this act..."
                                            onBlur={() => saveStructureUpdates()}
                                        />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, fontStyle: 'italic' }}>
                                No acts defined yet. Click "Add Act" or choose a template above to generate act milestones.
                            </p>
                        )}
                    </div>

                    <div className="story-field-card">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                            <h3 className="story-field-label" style={{ margin: 0 }}>Story Beats Sheet</h3>
                            <button
                                type="button"
                                onClick={handleAddBeat}
                                style={{
                                    padding: '4px 10px',
                                    borderRadius: 6,
                                    backgroundColor: '#106876',
                                    color: '#ffffff',
                                    border: 'none',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4
                                }}
                            >
                                <Plus size={12} />
                                <span>Add Beat</span>
                            </button>
                        </div>

                        {beats.length > 0 ? (
                            <div className="beats-list">
                                {beats.map((beat: any, i: any) => (
                                    <div key={beat.id || i} className="beat-item-row">
                                        <div className="beat-num-badge">{i + 1}</div>
                                        <div className="beat-info">
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <h4 className="beat-name">{beat.name}</h4>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveBeat(i)}
                                                    style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                                                    title="Remove Beat"
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                            <textarea
                                                className="story-field-textarea"
                                                value={beat.description || ''}
                                                onChange={(e) => handleBeatChange(i, e.target.value)}
                                                rows={2}
                                                placeholder="Describe this beat..."
                                                onBlur={() => saveStructureUpdates()}
                                                style={{ marginTop: '4px' }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p style={{ fontSize: 11, color: '#94a3b8', margin: 0, fontStyle: 'italic' }}>
                                No story beats defined yet. Click "Add Beat" or select a structure template above.
                            </p>
                        )}
                    </div>
                </div>
            ) : (
                /* Script + Storyboard Split Layout (Screenplay on Left, Cards on Right) */
                <div className="script-storyboard-split-layout">
                    {/* Left: Screenplay Editor */}
                    <div className="split-script-panel">
                        <div className="split-panel-header">
                            <h3 className="split-panel-title">Screenplay Draft</h3>
                            <button 
                                className="btn-parse-script"
                                onClick={handleAnalyzeScript}
                                disabled={isAnalyzing || !screenplayText.trim()}
                                style={{ padding: '3px 8px', fontSize: '11px' }}
                            >
                                {isAnalyzing ? <Loader2 size={12} className="spin" /> : <Sparkles size={12} />}
                                <span>{isAnalyzing ? 'Analyzing...' : 'Parse Script'}</span>
                            </button>
                        </div>
                        <textarea
                            className="split-screenplay-textarea"
                            placeholder="Screenplay text (e.g. INT. DETECTIVE OFFICE - NIGHT)..."
                            value={screenplayText}
                            onChange={(e) => setScreenplayText(e.target.value)}
                            onBlur={handleSaveScriptText}
                        />
                    </div>

                    {/* Right: Storyboard Visual Cards */}
                    <div className="split-storyboard-panel">
                        <div className="split-panel-header">
                            <h3 className="split-panel-title">Storyboard Cards</h3>
                            <span className="split-panel-meta">
                                {scenes.reduce((sum: any, sc: any) => sum + (sc.shots?.length || 0), 0)} Shots • {scenes.length} Scenes
                            </span>
                        </div>

                        <div className="split-storyboard-scroller custom-scrollbar">
                            {scenes.map((scene: any, scIdx: any) => (
                                <div key={scene.id} className="split-scene-block">
                                    <div className="split-scene-header">
                                        <span className="split-scene-badge">
                                            SCENE {String(scene.scene_number || scIdx + 1).padStart(2, '0')}
                                        </span>
                                        <span className="split-scene-slugline">
                                            {scene.int_ext || 'INT.'} {(scene.location || 'STAGE').toUpperCase()} — {(scene.time_of_day || 'NIGHT').toUpperCase()}
                                        </span>
                                    </div>

                                    <div className="split-shots-grid">
                                        {(scene.shots || []).map((shot: any, shotIdx: any) => (
                                            <ShotCard
                                                key={shot.id}
                                                shot={shot}
                                                sceneId={scene.id}
                                                scene={scene}
                                                shotIndex={shotIdx}
                                                totalShots={(scene.shots || []).length}
                                                onPlayShot={() => onPlayShot?.(shot, scene)}
                                                onUpdateShot={onUpdateShot}
                                                onQuickGenerate={onQuickGenerateShot}
                                            />
                                        ))}
                                        {(scene.shots || []).length === 0 && (
                                            <p style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic', margin: '4px 0' }}>
                                                No shots in this scene yet.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
