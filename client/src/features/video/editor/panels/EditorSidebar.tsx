import React, { useEffect, useRef } from 'react';
import { Video, Image as ImageIcon, Music, Mic, Settings2, Folder, Sparkles, X, Camera, Type, Subtitles, Wand2, PlayCircle, AudioLines, Target, UserCheck, Film, Eraser, Scissors, Zap, ArrowRightLeft, Move, Key, Gauge, LayoutTemplate } from 'lucide-react';
import MediaPanel from './MediaPanel';
import PropertiesPanel from './PropertiesPanel';
import AiBrollPanel from './AiBrollPanel';
import GenerateImagePanel from './GenerateImagePanel';
import GenerateVoiceoverPanel from './GenerateVoiceoverPanel';
import GenerateSongPanel from './GenerateSongPanel';
import GenerateTextPanel from './GenerateTextPanel';
import GenerateSoundEffectPanel from './GenerateSoundEffectPanel';
import GenerateVFXPanel from './GenerateVFXPanel';
import MotionTrackingPanel from './MotionTrackingPanel';
import FiltersPanel from './FiltersPanel';
import VideoFXPanel from './VideoFXPanel';
import AnimationPanel from './AnimationPanel';
import AiDirectorPanel from './AiDirectorPanel';
import AutoCaptionsPanel from './AutoCaptionsPanel';
import TalkingHeadPanel from './TalkingHeadPanel';
import ScriptToVideoPanel from './ScriptToVideoPanel';
import InpaintingPanel from './InpaintingPanel';
import BackgroundRemovalPanel from './BackgroundRemovalPanel';
import VideoEnhancePanel from './VideoEnhancePanel';
import TransitionsPanel from './TransitionsPanel';
import CameraMovementPanel from './CameraMovementPanel';
import KeyframePanel from './KeyframePanel';
import SpeedCurvePanel from './SpeedCurvePanel';
import TitleTemplatesPanel from './TitleTemplatesPanel';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const TABS = [
  { id: 'media', label: 'Media', icon: Folder },
  { id: 'transitions', label: 'Transitions', icon: ArrowRightLeft },
  { id: 'templates', label: 'Titles', icon: LayoutTemplate },
  { id: 'captions', label: 'Captions', icon: Subtitles },
  { id: 'talkinghead', label: 'Lip-Sync', icon: UserCheck },
  { id: 'script2video', label: 'Script2Vid', icon: Film },
  { id: 'inpaint', label: 'Inpaint', icon: Eraser },
  { id: 'greenscreen', label: 'Matting', icon: Scissors },
  { id: 'enhance', label: 'Enhance', icon: Zap },
  { id: 'director', label: 'Director', icon: Sparkles },
  { id: 'video', label: 'Video', icon: Video },
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'voiceover', label: 'Voiceover', icon: Mic },
  { id: 'song', label: 'Song', icon: Music },
  { id: 'sfx', label: 'SFX', icon: AudioLines },
  { id: 'vfx', label: 'VFX', icon: Wand2 },
  { id: 'tracking', label: 'Tracking', icon: Target },
  { id: 'speed', label: 'Speed', icon: Gauge },
  { id: 'videofx', label: 'Effects', icon: Sparkles },
  { id: 'keyframes', label: 'Keyframes', icon: Key },
  { id: 'filters', label: 'Filters', icon: Settings2 },
  { id: 'camera-move', label: 'Camera', icon: Move },
  { id: 'animation', label: 'Animation', icon: PlayCircle },
  { id: 'record', label: 'Record', icon: Camera },
  { id: 'text', label: 'Text', icon: Type },
];

/**
 * RightSidebar — Full height right rail with expandable side sheet.
 */
export default function RightSidebar() {
  const activeTab = useVideoEditorStore((state) => state.activeTab);
  const setActiveTab = useVideoEditorStore((state) => state.setActiveTab);

  // Auto-open property tab when item is selected
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);

  const prevSelectedClipIdRef = useRef(selectedClipId);

  useEffect(() => {
    if (selectedClipId !== prevSelectedClipIdRef.current) {
      if (selectedClipId) {
        const clip = clips.find((c: any) => c.id === selectedClipId);
        if (clip && activeTab !== 'properties' && activeTab !== 'videofx' && activeTab !== 'filters' && activeTab !== 'animation') {
          setActiveTab('properties');
        }
      } else if (activeTab === 'properties' || activeTab === 'videofx' || activeTab === 'filters' || activeTab === 'animation') {
        setActiveTab('media');
      }
      prevSelectedClipIdRef.current = selectedClipId;
    }
  }, [selectedClipId, setActiveTab, clips, activeTab]);

  const toggleTab = (tabId: any) => {
    if (activeTab === tabId) {
      // Toggle off if clicking the active tab
      setActiveTab(null);
    } else {
      setActiveTab(tabId);
    }
  };

  return (
    <div className="ve-right-sidebar-container">
      {/* Expanded Sheet */}
      {activeTab && (
        <div className="ve-right-sheet">
          {activeTab === 'media' && <MediaPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'transitions' && <TransitionsPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'properties' && <PropertiesPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'captions' && <AutoCaptionsPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'talkinghead' && <TalkingHeadPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'script2video' && <ScriptToVideoPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'inpaint' && <InpaintingPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'greenscreen' && <BackgroundRemovalPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'enhance' && <VideoEnhancePanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'video' && <AiBrollPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'image' && <GenerateImagePanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'vfx' && <GenerateVFXPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'tracking' && <MotionTrackingPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'videofx' && <VideoFXPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'filters' && <FiltersPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'camera-move' && <CameraMovementPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'keyframes' && <KeyframePanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'speed' && <SpeedCurvePanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'templates' && <TitleTemplatesPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'animation' && <AnimationPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'voiceover' && <GenerateVoiceoverPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'song' && <GenerateSongPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'sfx' && <GenerateSoundEffectPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'record' && (
            <div className="ve-placeholder-panel">
              <div className="ve-panel-header">
                <h2>Record</h2>
                <button className="ve-panel-close" onClick={() => setActiveTab(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="ve-empty-state">Camera and screen recording coming soon.</div>
            </div>
          )}
          {activeTab === 'text' && <GenerateTextPanel onClose={() => setActiveTab(null)} />}
          {activeTab === 'director' && <AiDirectorPanel onClose={() => setActiveTab(null)} />}
        </div>
      )}


      {/* Right Rail */}
      <div className="ve-right-rail">
        <div className="ve-rail-group">
          {TABS.slice(0, 6).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`ve-rail-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => toggleTab(tab.id)}
                title={tab.label}
                type="button"
              >
                <Icon size={20} strokeWidth={1.5} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
        
        <div className="ve-rail-group">
          {TABS.slice(6, 13).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`ve-rail-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => toggleTab(tab.id)}
                title={tab.label}
                type="button"
              >
                <Icon size={20} strokeWidth={1.5} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ve-rail-group">
          {TABS.slice(13).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`ve-rail-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => toggleTab(tab.id)}
                title={tab.label}
                type="button"
              >
                <Icon size={20} strokeWidth={1.5} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PlaceholderPanel({ title, onClose }: any) {
  return (
    <aside className="ve-placeholder-panel">
      <div className="ve-panel-header">
        <div>
          <h2>{title}</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>
      <div className="ve-empty-state">
        <Sparkles size={32} strokeWidth={1.5} />
        <span>Coming soon in Phase 2</span>
      </div>
    </aside>
  );
}
