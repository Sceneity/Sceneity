import React, { useEffect } from 'react';
import { FiCornerUpLeft, FiCornerUpRight } from 'react-icons/fi';
import Header from '../../../../components/Header';
import { togglePageSidebar } from '../../../../utils/togglePageSidebar';
import { useEditorStore } from '../store/editorStore';
import ImageTabs from '../../components/ImageTabs';
import './TopBar.css';

export default function TopBar({ setSidebarOpen, setIsDesktopSidebarOpen }: any) {
  const history = useEditorStore((state) => state.history);
  const future = useEditorStore((state) => state.future);
  const loading = useEditorStore((state) => state.loading);
  const undo = useEditorStore((state) => state.undo);
  const redo = useEditorStore((state) => state.redo);

  const canUndo = (history?.length || 0) > 1 && !loading;
  const canRedo = (future?.length || 0) > 0 && !loading;

  useEffect(() => {
    const handleHistoryShortcut = (event: any) => {
      const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
      const modifier = isMac ? event.metaKey : (event.ctrlKey || event.metaKey);
      if (!modifier || event.altKey) return;

      const target = event.target;
      const isTextEntry = target instanceof HTMLElement && (
        target.isContentEditable ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT'
      );
      if (isTextEntry) return;

      const key = event.key.toLowerCase();
      const wantsUndo = key === 'z' && !event.shiftKey;
      const wantsRedo = key === 'y' || (key === 'z' && event.shiftKey);

      if (wantsUndo && canUndo) {
        event.preventDefault();
        event.stopPropagation();
        undo();
      } else if (wantsRedo && canRedo) {
        event.preventDefault();
        event.stopPropagation();
        redo();
      }
    };

    window.addEventListener('keydown', handleHistoryShortcut, true);
    return () => window.removeEventListener('keydown', handleHistoryShortcut, true);
  }, [canRedo, canUndo, redo, undo]);

  return (
    <Header
      className="image-editor-topbar"
      logoTo="/image"
      onMenuClick={() => togglePageSidebar(setSidebarOpen, setIsDesktopSidebarOpen)}
      center={(
        <div className="image-editor-header-history" aria-label="Edit history controls">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            aria-label="Undo last image edit"
            title="Undo (Ctrl+Z / Cmd+Z)"
          >
            <FiCornerUpLeft size={16} color="currentColor" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            aria-label="Redo last image edit"
            title="Redo (Ctrl+Y / Cmd+Shift+Z)"
          >
            <FiCornerUpRight size={16} color="currentColor" />
          </button>
        </div>
      )}
      right={(
        <div>
          <ImageTabs />
        </div>
      )}
    />
  );
}
