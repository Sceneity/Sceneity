import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { togglePageSidebar } from '../../utils/togglePageSidebar';
import AudioHeader from './components/AudioHeader';
import AudioLibrary from './components/AudioLibrary';
import AudioPlayer from './components/AudioPlayer';
import EnhancePanel from './components/EnhancePanel';
import MusicPanel from './components/MusicPanel';
import SoundFXPanel from './components/SoundFXPanel';
import VoicePanel from './components/VoicePanel';
import DialoguePanel from './components/DialoguePanel';
import DubbingPanel from './components/DubbingPanel';
import AudioStudioPanel from './components/AudioStudioPanel';
import { AudioProvider } from './context/AudioContext';
import { useAudioContext } from './context/useAudioContext';
import './AudioPage.css';

function AudioPageContent() {
    const navigate = useNavigate();
    const location = useLocation();
    const { activeTab, activeTabConfig, selectedItem } = useAudioContext();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
    const [isMobileGenerator, setIsMobileGenerator] = useState(false);
    const [mobileGeneratorOpen, setMobileGeneratorOpen] = useState(false);
    const ActiveTabIcon = activeTabConfig.icon;

    useEffect(() => {
        const query = window.matchMedia('(max-width: 768px)');
        const updateMobileState = () => {
            setIsMobileGenerator(query.matches);
            if (!query.matches) setMobileGeneratorOpen(false);
        };
        updateMobileState();
        query.addEventListener('change', updateMobileState);
        return () => query.removeEventListener('change', updateMobileState);
    }, []);

    useEffect(() => {
        if (!isMobileGenerator || !mobileGeneratorOpen) return undefined;
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setMobileGeneratorOpen(false);
        };
        document.addEventListener('keydown', handleEscape);
        document.body.classList.add('audio-mobile-sheet-open');
        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.classList.remove('audio-mobile-sheet-open');
        };
    }, [isMobileGenerator, mobileGeneratorOpen]);

    return (
        <div className={`audio-layout ${!isDesktopSidebarOpen ? 'is-sidebar-collapsed' : 'is-sidebar-open'}`}>
            <Sidebar
                isOpen={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                onNewChat={() => navigate('/')}
                onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
                isDesktopOpen={isDesktopSidebarOpen}
                onToggleDesktop={() => setIsDesktopSidebarOpen((previous) => !previous)}
                onLoadSession={() => {}}
                currentSessionId={null}
                onDeleteChat={() => {}}
                onRenameChat={() => {}}
            />
            <div className={`audio-page ${selectedItem?.audio_url ? 'has-active-player' : ''}`}>
                <AudioHeader onMenuClick={() => togglePageSidebar(setSidebarOpen, setIsDesktopSidebarOpen)} onTabChange={() => setMobileGeneratorOpen(false)} />

                {isMobileGenerator && mobileGeneratorOpen && (
                    <button type="button" className="audio-mobile-generator-overlay" aria-label="Close audio generator" onClick={() => setMobileGeneratorOpen(false)} />
                )}

                <main className={`audio-workspace ${activeTab === 'music' ? 'audio-song-workspace' : ''}`}>
                    <h1 className="sr-only">AI Audio & Music Generator - Sceneity</h1>
                    <section
                        className={`audio-creator-panel audio-mobile-sheet audio-mobile-sheet-${activeTab} ${activeTab === 'soundfx' ? 'soundfx-transparent-panel' : ''} ${mobileGeneratorOpen ? 'audio-mobile-sheet-open' : ''}`}
                        inert={isMobileGenerator && !mobileGeneratorOpen ? true : undefined}
                    >
                        <div className="audio-mobile-sheet-header">
                            <h3 className="audio-mobile-sheet-title"><ActiveTabIcon size={18} /><span>{activeTabConfig.label}</span></h3>
                            <button type="button" className="audio-mobile-sheet-close" onClick={() => setMobileGeneratorOpen(false)} aria-label="Close audio generator">
                                <X size={18} />
                            </button>
                        </div>

                        {activeTab === 'music' && <MusicPanel />}
                        {activeTab === 'voiceover' && <VoicePanel />}
                        {activeTab === 'dialogue' && <DialoguePanel />}
                        {activeTab === 'dubbing' && <DubbingPanel />}
                        {activeTab === 'soundfx' && <SoundFXPanel />}
                        {activeTab === 'enhance' && <EnhancePanel />}
                        {activeTab === 'studio' && <AudioStudioPanel />}
                    </section>

                    <AudioLibrary />
                </main>

                {isMobileGenerator && (
                    <button
                        type="button"
                        className={`audio-mobile-generator-fab ${mobileGeneratorOpen ? 'is-open' : ''}`}
                        onClick={() => setMobileGeneratorOpen(true)}
                        aria-label={`Open ${activeTabConfig.label} generator`}
                        aria-expanded={mobileGeneratorOpen}
                    >
                        <ActiveTabIcon size={22} />
                    </button>
                )}

                <AudioPlayer isSidebarCollapsed={!isDesktopSidebarOpen} />
            </div>
        </div>
    );
}

export default function AudioPage() {
    return <AudioProvider><AudioPageContent /></AudioProvider>;
}
