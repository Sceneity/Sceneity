import React, { useState, useEffect } from 'react';
import {
    X,
    BookOpen,
    Users,
    MapPin,
    Package,
    Shirt,
    Globe,
    Palette,
    GitFork,
    Search,
    Car,
    Sparkles
} from 'lucide-react';
import CharacterBible from './CharacterBible';
import LocationBible from './LocationBible';
import PropBible from './PropBible';
import CostumeBible from './CostumeBible';
import WorldBible from './WorldBible';
import StyleBible from './StyleBible';
import VehicleBible from './VehicleBible';
import CreatureBible from './CreatureBible';
import ContinuityGraph from './ContinuityGraph';
import AssetLibrarySearch from './AssetLibrarySearch';
import storyboardApi from '../../api/storyboardApi';
import { useStoryboardUIStore } from '../../state/useStoryboardUIStore';
import './ProductionBiblesDialog.css';

const BIBLE_METADATA = {
    characters: {
        title: 'Character Continuity Bible',
        desc: 'Locks facial geometry, signature hair, and wardrobes to avoid AI character drift across shots.',
        icon: Users,
    },
    locations: {
        title: 'Location & Sets Bible',
        desc: 'Defines architecture, environments, time of day, and lighting variants across scenes.',
        icon: MapPin,
    },
    props: {
        title: 'Props & Narrative Items Bible',
        desc: 'Tracks hero items, weapons, vehicles, and key narrative devices for continuity.',
        icon: Package,
    },
    vehicles: {
        title: 'Vehicles & Craft Continuity Bible',
        desc: 'Tracks land, aerial, aquatic, spacecraft, and battle rigs with damage states and speeds.',
        icon: Car,
    },
    creatures: {
        title: 'Creatures & VFX Assets Bible',
        desc: 'Catalog of CG monsters, aliens, synthetics, and complex simulation rigs for blockbuster VFX.',
        icon: Sparkles,
    },
    costumes: {
        title: 'Costume & Wardrobe States',
        desc: 'Manages wardrobe states and clothing progression for characters across scenes.',
        icon: Shirt,
    },
    world: {
        title: 'World Lore & Rules Bible',
        desc: 'Defines universe logic, visual tone, physics, and worldbuilding canon.',
        icon: Globe,
    },
    style: {
        title: 'Visual Style & Cinematography Bible',
        desc: 'Locks lighting styles, color grade, camera lenses, and rendering rules.',
        icon: Palette,
    },
    continuityGraph: {
        title: 'Scene Continuity Graph',
        desc: 'Visual entity dependencies and cross-shot timeline connections.',
        icon: GitFork,
    },
    library: {
        title: 'Production Asset Library & Search',
        desc: 'Global reusable assets, multi-bible search, and cross-scene reference packs.',
        icon: Search,
    }
};

export default function ProductionBiblesDialog({
    storyboardId,
    storyboard,
    scenes = [],
    isOpen,
    onClose,
    onUpdateStoryboard,
    onUpdateShot
}: any) {
    const { bibleTab } = useStoryboardUIStore();
    const activeTab = bibleTab || 'characters';
    const [characters, setCharacters] = useState<any[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [propsList, setPropsList] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const loadData = async () => {
        if (!storyboardId) return;
        setIsLoading(true);
        try {
            const [charsRes, locsRes, propsRes] = await Promise.all([
                storyboardApi.listCharacters(storyboardId).catch(() => ({ data: { data: [] } })),
                storyboardApi.listLocations(storyboardId).catch(() => ({ data: { data: [] } })),
                storyboardApi.listProps(storyboardId).catch(() => ({ data: { data: [] } }))
            ]);

            setCharacters(charsRes.data?.data || []);
            setLocations(locsRes.data?.data || []);
            setPropsList(propsRes.data?.data || []);
        } catch (err) {
            console.error('Failed to load bibles:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && storyboardId) {
            loadData();
        }
    }, [isOpen, storyboardId]);

    if (!isOpen) return null;

    const currentMeta = (BIBLE_METADATA as Record<string, any>)[activeTab || 'characters'] || BIBLE_METADATA.characters;
    const HeaderIcon = currentMeta.icon || BookOpen;

    return (
        <div className="bibles-dialog-overlay" onClick={onClose}>
            <div className="bibles-dialog-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="bibles-dialog-header">
                    <div className="bibles-header-left">
                        <div className="bibles-header-icon">
                            <HeaderIcon size={18} />
                        </div>
                        <div>
                            <h2 className="bibles-header-title">{currentMeta.title}</h2>
                            <p className="bibles-header-desc">
                                {currentMeta.desc}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="bibles-close-btn"
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Content Body — .bibles-tabs removed as requested; opened directly from .nav-sidebar-section */}
                <div className="bibles-dialog-body custom-scrollbar">
                    {isLoading ? (
                        <div className="bibles-loading">
                            Loading production assets...
                        </div>
                    ) : (
                        <>
                            {activeTab === 'characters' && (
                                <CharacterBible
                                    storyboardId={storyboardId}
                                    characters={characters}
                                    onRefresh={loadData}
                                />
                            )}
                            {activeTab === 'locations' && (
                                <LocationBible
                                    storyboardId={storyboardId}
                                    locations={locations}
                                    onRefresh={loadData}
                                />
                            )}
                            {activeTab === 'props' && (
                                <PropBible
                                    storyboardId={storyboardId}
                                    props={propsList}
                                    characters={characters}
                                    onRefresh={loadData}
                                />
                            )}
                            {activeTab === 'vehicles' && (
                                <VehicleBible
                                    storyboardId={storyboardId}
                                    characters={characters}
                                />
                            )}
                            {activeTab === 'creatures' && (
                                <CreatureBible
                                    storyboardId={storyboardId}
                                />
                            )}
                            {activeTab === 'costumes' && (
                                <CostumeBible
                                    storyboardId={storyboardId}
                                    characters={characters}
                                />
                            )}
                            {activeTab === 'world' && (
                                <WorldBible
                                    storyboard={storyboard}
                                    onUpdateStoryboard={onUpdateStoryboard}
                                />
                            )}
                            {activeTab === 'style' && (
                                <StyleBible
                                    storyboard={storyboard}
                                    onUpdateStoryboard={onUpdateStoryboard}
                                />
                            )}
                            {activeTab === 'continuityGraph' && (
                                <ContinuityGraph
                                    storyboard={storyboard}
                                    scenes={scenes}
                                    onUpdateShot={onUpdateShot}
                                />
                            )}
                            {activeTab === 'library' && (
                                <AssetLibrarySearch
                                    storyboard={storyboard}
                                    scenes={scenes}
                                    characters={characters}
                                    locations={locations}
                                    propsList={propsList}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
