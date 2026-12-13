import React from 'react';
import { Wand } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';

export default function RemoveBgTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);

  return (
    <aside className="image-editor-side-panel" aria-label="Remove background tools">
      <div className="panel-heading">
        <span><Wand size={16} strokeWidth={2.5} /> Remove Background</span>
        <small>Automatically detect and remove the background from this image.</small>
      </div>


      <button type="button" className="editor-primary-btn" onClick={onApply} disabled={loading}>
        {loading ? 'Removing...' : 'Apply remove background'}
      </button>
    </aside>
  );
}
