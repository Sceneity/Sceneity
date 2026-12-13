import { useEffect, useCallback, useState, useRef } from 'react';
import hotkeys from 'hotkeys-js';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

import { Download, Menu, ChevronDown, Check } from 'lucide-react';
import { FiCornerUpLeft, FiCornerUpRight } from 'react-icons/fi';

import PreviewCanvas from './canvas/PreviewCanvas';
import RightSidebar from './panels/EditorSidebar';
import { useVideoEditorStore } from './store/useVideoEditorStore';
import Timeline from './timeline/Timeline';
import Sidebar from '../../../components/Sidebar';
import ExportModal from './components/ExportModal';
import { useChatHistoryQuery } from '../../../hooks/useQueryHooks';
import './VideoEditor.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';

export default function VideoEditor() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const project = useVideoEditorStore((state) => state.project || {});
  const error = useVideoEditorStore((state) => state.error);
  const isExporting = useVideoEditorStore((state) => state.isExporting);
  const exportProgress = useVideoEditorStore((state) => state.exportProgress);
  const aspectRatio = useVideoEditorStore((state) => state.project?.aspectRatio || '16:9');
  const setAspectRatio = useVideoEditorStore((state) => state.setAspectRatio);

  const undo = useVideoEditorStore((state) => state.undo);
  const redo = useVideoEditorStore((state) => state.redo);
  const pastStatesLength = useVideoEditorStore((state) => state.pastStates?.length || 0);
  const futureStatesLength = useVideoEditorStore((state) => state.futureStates?.length || 0);

  const loadProjectAction = useVideoEditorStore((state) => state.loadProject);
  const deleteClip = useVideoEditorStore((state) => state.deleteClip);
  const setIsPlaying = useVideoEditorStore((state) => state.setIsPlaying);
  const isPlaying = useVideoEditorStore((state) => state.isPlaying);
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const saveProjectAction = useVideoEditorStore((state) => state.saveProject);
  const exportVideoAction = useVideoEditorStore((state) => state.exportVideo);
  const splitClip = useVideoEditorStore((state) => state.splitClip);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
  const [isAspectRatioOpen, setIsAspectRatioOpen] = useState(false);
  const aspectDropdownRef = useRef<any>(null);

  useEffect(() => {
    const handleClickOutside = (event: any) => {
      if (aspectDropdownRef.current && !aspectDropdownRef.current.contains(event.target)) {
        setIsAspectRatioOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  const { data: chatHistory = [] } = useChatHistoryQuery();

  useEffect(() => {
    // Keyboard Shortcuts
    hotkeys('space', (e) => {
      e.preventDefault();
      setIsPlaying(!isPlaying);
    });
    
    hotkeys('del, backspace', (e) => {
      // Prevent deleting if typing in an input
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '')) return;
      e.preventDefault();
      if (selectedClipId) deleteClip(selectedClipId);
    });
    
    hotkeys('ctrl+z, cmd+z', (e) => {
      e.preventDefault();
      undo();
    });
    
    hotkeys('ctrl+shift+z, cmd+shift+z, ctrl+y, cmd+y', (e) => {
      e.preventDefault();
      redo();
    });
    
    hotkeys('ctrl+k, cmd+k', (e) => {
      e.preventDefault();
      if (selectedClipId) splitClip(selectedClipId);
    });

    hotkeys('s', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '')) return;
      e.preventDefault();
      if (selectedClipId) splitClip(selectedClipId);
    });

    return () => {
      hotkeys.unbind('space');
      hotkeys.unbind('del, backspace');
      hotkeys.unbind('ctrl+z, cmd+z');
      hotkeys.unbind('ctrl+shift+z, cmd+shift+z');
      hotkeys.unbind('ctrl+k, cmd+k');
      hotkeys.unbind('s');
    };
  }, [isPlaying, selectedClipId, deleteClip, undo, redo, splitClip, setIsPlaying]);

  useEffect(() => {
    if (id === 'new') {
      const store = useVideoEditorStore.getState();
      if (typeof store.resetProject === 'function') {
        store.resetProject();
      }
      const newId = `project-${Date.now()}`;
      navigate(`/video-editor/${newId}`, { replace: true, state: location.state });
      return;
    }

    if (typeof loadProjectAction === 'function') {
      loadProjectAction(id || 'local-draft').then(() => {
        const store = useVideoEditorStore.getState();
        let stateChanged = false;

        // Capture current state to avoid race conditions with React Router
        const currentAspectRatio = location.state?.aspectRatio;
        const currentImportedVideo = location.state?.importedVideo;

        if (currentAspectRatio) {
          if (typeof store.setAspectRatio === 'function') {
            store.setAspectRatio(currentAspectRatio);
            stateChanged = true;
          }
        }
        
        if (currentImportedVideo) {
          store.addGeneratedVideoToTimeline({ url: currentImportedVideo });
          stateChanged = true;
        }
        
        if (stateChanged) {
          if (typeof store.saveProject === 'function') {
            store.saveProject();
          }
          // clear state so it doesn't get added again on refresh
          navigate(location.pathname, { replace: true, state: {} });
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    let animationFrameId: number | null = null;
    let lastTime = performance.now();

    const loop = (time: any) => {
      const state = useVideoEditorStore.getState();

      if (!state.isPlaying) return;

      const deltaTime = (time - lastTime) / 1000;
      lastTime = time;

      const clips = state.project?.clips || [];
      const totalDuration = clips.length
        ? Math.max(...clips.map((c: any) => (c.start || 0) + (c.duration || 0)))
        : 0;

      const newTime = (state.currentTime || 0) + deltaTime;

      if (totalDuration > 0 && newTime >= totalDuration) {
        state.setCurrentTime(0);
        state.setIsPlaying(false);
      } else {
        state.setCurrentTime(newTime);
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    if (isPlaying) {
      lastTime = performance.now();
      animationFrameId = requestAnimationFrame(loop);
    }

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isPlaying]);

  const handleKeyDown = useCallback(
    (e: any) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      }

      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedClipId) {
        e.preventDefault();
        deleteClip(selectedClipId);
      }

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }

      if (((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && e.shiftKey) || ((e.ctrlKey || e.metaKey) && e.code === 'KeyY')) {
        e.preventDefault();
        redo();
      }

      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault();
        saveProjectAction();
      }
    },
    [isPlaying, selectedClipId, setIsPlaying, deleteClip, saveProjectAction, undo, redo]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const clearActiveTab = () => {
    setIsAspectRatioOpen(false);
    const store = useVideoEditorStore.getState();
    if (typeof store.setActiveTab === 'function') {
      store.setActiveTab(null);
    }
  };

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  return (
    <div className="ve-page">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={() => navigate('/')}
        onVideoClick={() => navigate('/video')}
        onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
        isDesktopOpen={isDesktopSidebarOpen}
        history={chatHistory}
        onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
      />

      {isExportModalOpen && (
        <ExportModal 
          onClose={() => setIsExportModalOpen(false)} 
          isExporting={isExporting}
          onExport={(settings: any) => {
            setIsExportModalOpen(false);
            exportVideoAction(settings);
          }} 
        />
      )}

      <main className="ve-main-wrapper">
        <div className="ve-center-column" onClick={clearActiveTab}>
          <header className="ve-topbar" onClick={(e) => e.stopPropagation()}>
            <div className="ve-topbar-left">
              <button
                type="button"
                className="app-header-menu-btn"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                style={{ display: 'var(--ve-sidebar-toggle-display, none)' }}
              >
                <svg 
                  width={18} 
                  height={18} 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="#000000" 
                  strokeWidth="2.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <line x1="4" y1="9" x2="20" y2="9" />
                  <line x1="4" y1="15" x2="20" y2="15" />
                </svg>
              </button>

              <input
                className="ve-topbar-title-input"
                type="text"
                value={project?.name || ''}
                placeholder="Untitled video"
                onChange={(e) => {
                  useVideoEditorStore.setState((state) => ({
                    project: { ...state.project, name: e.target.value }
                  }));
                }}
                onBlur={() => {
                  useVideoEditorStore.getState().saveProject();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
              />
            </div>

            <div className="ve-topbar-center">
              <div className="ve-aspect-dropdown" ref={aspectDropdownRef}>
                <button
                  className="ve-topbar-project-name"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsAspectRatioOpen(!isAspectRatioOpen);
                  }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}
                >
                  <span>{aspectRatio}</span>
                  <ChevronDown size={14} style={{ color: '#a1a1aa' }} />
                </button>
                {isAspectRatioOpen && (
                  <div className="ve-aspect-dropdown-menu">
                    {['16:9', '9:16', '1:1', '4:3'].map(ratio => (
                      <button
                        key={ratio}
                        className={`ve-aspect-dropdown-item ${aspectRatio === ratio ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setAspectRatio(ratio);
                          useVideoEditorStore.getState().saveProject();
                          setIsAspectRatioOpen(false);
                        }}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="ve-topbar-actions">
              <div className="ve-history-actions">
                  <button
                    type="button"
                    onClick={undo}
                    disabled={pastStatesLength === 0}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: '8px',
                      cursor: pastStatesLength === 0 ? 'not-allowed' : 'pointer',
                      opacity: pastStatesLength === 0 ? 0.4 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '6px'
                    }}
                    onMouseOver={(e) => { if (pastStatesLength > 0) e.currentTarget.style.background = '#f3f4f6'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    aria-label="Undo (Ctrl+Z)"
                    title="Undo (Ctrl+Z)"
                  >
                    <FiCornerUpLeft size={16} color="#374151" />
                  </button>
                  <button
                    type="button"
                    onClick={redo}
                    disabled={futureStatesLength === 0}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: '8px',
                      cursor: futureStatesLength === 0 ? 'not-allowed' : 'pointer',
                      opacity: futureStatesLength === 0 ? 0.4 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '6px'
                    }}
                    onMouseOver={(e) => { if (futureStatesLength > 0) e.currentTarget.style.background = '#f3f4f6'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    aria-label="Redo (Ctrl+Y / Ctrl+Shift+Z)"
                    title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
                  >
                    <FiCornerUpRight size={16} color="#374151" />
                  </button>
              </div>

              <button
                type="button"
                className="ve-btn-primary"
                onClick={() => setIsExportModalOpen(true)}
                disabled={isExporting}
                aria-label="Export video"
                title="Export video"
                style={{ position: 'relative', overflow: 'hidden' }}
              >
                {isExporting && (
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${exportProgress || 0}%`, background: 'rgba(255,255,255,0.2)', transition: 'width 0.5s linear' }} />
                )}
                <Download size={16} style={{ position: 'relative', zIndex: 1 }} />
                <span style={{ position: 'relative', zIndex: 1 }}>
                  {isExporting ? `Exporting ${exportProgress || 0}%` : 'Export'}
                </span>
              </button>
            </div>
          </header>

          {error && <div className="ve-error">{error}</div>}

          <div className="ve-canvas-container" onClick={(e) => e.stopPropagation()}>
            <PreviewCanvas />
          </div>

          <div onClick={(e) => e.stopPropagation()}>
            <Timeline />
          </div>
        </div>

        <RightSidebar />
      </main>
    </div>
  );
}
