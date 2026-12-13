import { Type, Plus, X } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

export default function TextPanel({ onClose }: any) {
  const addTextClip = useVideoEditorStore((state) => state.addTextClip);

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Text Layers</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
          <button
            className="ve-generate-action"
            type="button"
            onClick={() => {
              addTextClip();
            }}
          >
            <Plus size={16} />
            Add Basic Text
          </button>
          <div style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #f3f4f6' }}>
            <p style={{ fontSize: '13px', color: '#6b7280', textAlign: 'center', margin: 0, lineHeight: 1.5 }}>
              Click to drop a new text clip onto your timeline. You can edit the text and style in the Properties panel.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
