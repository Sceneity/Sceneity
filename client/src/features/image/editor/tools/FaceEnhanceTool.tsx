import React from 'react';
import { UserCheck, Sparkles, ShieldCheck } from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';

export default function FaceEnhanceTool({ onApply }: any) {
  const loading = useEditorStore((state) => state.loading);

  return (
    <aside className="image-editor-side-panel" aria-label="Face restoration tool">
      <div className="panel-heading">
        <span>
          <UserCheck size={17} strokeWidth={2.5} /> Face Enhance
        </span>
        <small>Neural portrait restoration to repair blurry faces, refine eyes, skin textures, and micro-details.</small>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Engine</span>
            <span style={{ 
              fontSize: '11px', 
              fontWeight: 700, 
              color: '#0284c7', 
              background: '#e0f2fe', 
              padding: '2px 8px', 
              borderRadius: '6px' 
            }}>
              CodeFormer HD
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Cost</span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={13} color="#f59e0b" /> 8 Credits
            </span>
          </div>
        </div>

        <div style={{
          fontSize: '12px',
          color: '#64748b',
          lineHeight: '1.5',
          background: 'rgba(2, 132, 199, 0.05)',
          borderLeft: '3px solid #0284c7',
          padding: '8px 12px',
          borderRadius: '0 8px 8px 0'
        }}>
          Automatically detects all portrait faces in your canvas and restores crisp facial clarity without altering identity.
        </div>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
        <button
          type="button"
          className="editor-primary-btn"
          onClick={onApply}
          disabled={loading}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            color: 'white',
            fontWeight: 600,
            fontSize: '14px',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)',
            transition: 'all 0.2s ease'
          }}
        >
          {loading ? (
            'Restoring Faces...'
          ) : (
            <>
              <Sparkles size={16} /> Enhance Portrait Faces
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
