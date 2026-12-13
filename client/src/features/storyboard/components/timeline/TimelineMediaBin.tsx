import React, { useState } from 'react';
import {
    Film,
    Camera,
    Sparkles,
    Music,
    Volume2,
    Mic,
    Plus,
    Play,
    Check,
    Layers,
    Search
} from 'lucide-react';

export default function TimelineMediaBin({
    scenes = [],
    allShots = [],
    onAddClipToTrack,
    onPreviewMedia
}: any) {
    const [activeTab, setActiveTab] = useState('shots');
    const [searchQuery, setSearchQuery] = useState('');

    const TABS = [
        { id: 'shots', label: 'Shots', icon: Camera },
        { id: 'takes', label: 'Takes', icon: Sparkles },
        { id: 'dialogue', label: 'Dialogue', icon: Mic },
        { id: 'music', label: 'Music', icon: Music },
        { id: 'sfx', label: 'SFX', icon: Volume2 }
    ];

    // Filter shots
    const filteredShots = allShots.filter((s: any) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
            (s.title && s.title.toLowerCase().includes(q)) ||
            (s.action && s.action.toLowerCase().includes(q)) ||
            (s.dialogue && s.dialogue.toLowerCase().includes(q))
        );
    });

    // Extract takes from shots
    const allTakes: any[] = [];
    allShots.forEach((s: any) => {
        (s.takes || []).forEach((t: any, idx: any) => {
            allTakes.push({
                ...t,
                shotId: s.id,
                shotNum: s.shot_number,
                shotTitle: s.title,
                takeNum: t.take_number || idx + 1,
                mediaUrl: t.url || t.image_url || t.preview_url || s.image_url
            });
        });
        if (!s.takes || s.takes.length === 0) {
            if (s.image_url || s.video_url) {
                allTakes.push({
                    id: `take_orig_${s.id}`,
                    shotId: s.id,
                    shotNum: s.shot_number,
                    shotTitle: s.title,
                    takeNum: 1,
                    mediaUrl: s.image_url || s.video_url,
                    model: 'Flux 1.1 Pro'
                });
            }
        }
    });

    return (
        <aside className="timeline-media-bin">
            <div className="media-bin-header">
                <span className="media-bin-title">PROJECT MEDIA BIN</span>
                <span className="media-bin-count">{allShots.length} Items</span>
            </div>

            {/* Sub-Tabs */}
            <div className="media-bin-tabs">
                {TABS.map((t) => {
                    const Icon = t.icon;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setActiveTab(t.id)}
                            className={`media-bin-tab ${activeTab === t.id ? 'active' : ''}`}
                            title={t.label}
                        >
                            <Icon size={12} />
                            <span>{t.label}</span>
                        </button>
                    );
                })}
            </div>

            {/* Search filter */}
            <div className="media-bin-search-wrap">
                <Search size={11} className="media-bin-search-icon" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search media assets..."
                    className="media-bin-search-input"
                />
            </div>

            {/* Bin Content List */}
            <div className="media-bin-content custom-scrollbar">
                {/* 1. SHOTS TAB */}
                {activeTab === 'shots' && (
                    <div className="media-bin-grid">
                        {filteredShots.map((shot: any, idx: any) => {
                            const mediaUrl = shot.video_url || shot.image_url || shot.media_url;
                            return (
                                <div
                                    key={shot.id}
                                    className="media-bin-card"
                                    onClick={() => onPreviewMedia?.(shot)}
                                >
                                    <div className="media-card-thumb">
                                        {mediaUrl ? (
                                            <img src={mediaUrl} alt={shot.title || 'Shot'} />
                                        ) : (
                                            <div className="media-card-empty">
                                                <Film size={14} />
                                            </div>
                                        )}
                                        <span className="media-card-num">
                                            {String(shot.shot_number || idx + 1).padStart(2, '0')}
                                        </span>
                                        <span className="media-card-dur">{shot.duration || 4}s</span>
                                    </div>
                                    <div className="media-card-info">
                                        <span className="media-card-title">{shot.title || `Shot ${shot.shot_number}`}</span>
                                        <span className="media-card-tag">{shot.shot_type || 'CU'} • {shot.lens || '50mm'}</span>
                                    </div>
                                    <button
                                        type="button"
                                        className="media-card-add-btn"
                                        title="Add to V1 Main Film Track"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onAddClipToTrack?.('V1', shot);
                                        }}
                                    >
                                        <Plus size={11} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* 2. TAKES TAB */}
                {activeTab === 'takes' && (
                    <div className="media-bin-grid">
                        {allTakes.map((take) => (
                            <div
                                key={take.id}
                                className="media-bin-card"
                                onClick={() => onPreviewMedia?.(take)}
                            >
                                <div className="media-card-thumb">
                                    {take.mediaUrl ? (
                                        <img src={take.mediaUrl} alt={`Take ${take.takeNum}`} />
                                    ) : (
                                        <div className="media-card-empty"><Sparkles size={14} /></div>
                                    )}
                                    <span className="media-card-num">T{take.takeNum}</span>
                                </div>
                                <div className="media-card-info">
                                    <span className="media-card-title">Shot {take.shotNum} - Take {take.takeNum}</span>
                                    <span className="media-card-tag">{take.model || 'Flux 1.1 Pro'}</span>
                                </div>
                                <button
                                    type="button"
                                    className="media-card-add-btn"
                                    title="Add Take to V1"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onAddClipToTrack?.('V1', { ...take, title: `Shot ${take.shotNum} (T${take.takeNum})` });
                                    }}
                                >
                                    <Plus size={11} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* 3. DIALOGUE TAB */}
                {activeTab === 'dialogue' && (
                    <div className="media-bin-list">
                        {allShots.filter((s: any) => s.dialogue).map((shot: any) => (
                            <div key={shot.id} className="media-list-row">
                                <Mic size={13} style={{ color: '#0284c7' }} />
                                <div className="media-list-meta">
                                    <span className="media-list-speaker">{shot.character || 'Detective'}:</span>
                                    <span className="media-list-quote">"{shot.dialogue}"</span>
                                </div>
                                <button
                                    type="button"
                                    className="media-list-add-btn"
                                    title="Add to A1 Dialogue Track"
                                    onClick={() => onAddClipToTrack?.('A1', {
                                        id: `dlg_${shot.id}`,
                                        name: `Dialogue: ${shot.character || 'Voice'}`,
                                        duration: shot.duration || 4,
                                        dialogueText: shot.dialogue
                                    })}
                                >
                                    <Plus size={11} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* 4. MUSIC TAB */}
                {activeTab === 'music' && (
                    <div className="media-bin-list">
                        {([] as any[]).map((mus: any) => (
                            <div key={mus.id} className="media-list-row">
                                <Music size={13} style={{ color: '#8b5cf6' }} />
                                <div className="media-list-meta">
                                    <span className="media-list-speaker">{mus.name}</span>
                                    <span className="media-list-sub">{mus.key} • {mus.bpm} BPM • {mus.duration}s</span>
                                </div>
                                <button
                                    type="button"
                                    className="media-list-add-btn"
                                    title="Add to A2 Music Track"
                                    onClick={() => onAddClipToTrack?.('A2', mus)}
                                >
                                    <Plus size={11} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* 5. SFX TAB */}
                {activeTab === 'sfx' && (
                    <div className="media-bin-list">
                        {([] as any[]).map((sfx: any) => (
                            <div key={sfx.id} className="media-list-row">
                                <Volume2 size={13} style={{ color: '#f59e0b' }} />
                                <div className="media-list-meta">
                                    <span className="media-list-speaker">{sfx.name}</span>
                                    <span className="media-list-sub">{sfx.category} • {sfx.duration}s</span>
                                </div>
                                <button
                                    type="button"
                                    className="media-list-add-btn"
                                    title="Add to A3 SFX Track"
                                    onClick={() => onAddClipToTrack?.('A3', sfx)}
                                >
                                    <Plus size={11} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </aside>
    );
}
