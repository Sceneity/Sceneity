import React, { useState, useRef, useEffect } from 'react';
import { Paintbrush, Eraser, Sparkles, Trash2 } from 'lucide-react';
import FillIcon from '../../../../assets/icons/FillIcon';
import { useEditorStore } from '../store/editorStore';
import './ToolsLayout.css';
import './PromptTool.css';

export default function FillTool({ onApply }: any) {
  const instruction = useEditorStore((state) => state.instruction);
  const loading = useEditorStore((state) => state.loading);
  const setInstruction = useEditorStore((state) => state.setInstruction);
  const brushSize = useEditorStore((state) => state.brushSize);
  const setBrushSize = useEditorStore((state) => state.setBrushSize);
  const fillMode = useEditorStore((state) => state.fillMode);
  const setFillMode = useEditorStore((state) => state.setFillMode);
  const fillSubMode = useEditorStore((state) => state.fillSubMode || 'prompt');
  const setFillSubMode = useEditorStore((state) => state.setFillSubMode);

  const [showSizePopup, setShowSizePopup] = useState(false);
  const popupRef = useRef<any>(null);

  useEffect(() => {
    function handleClickOutside(event: any) {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        setShowSizePopup(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleApplyErase = () => {
    // Content-aware removal prompt
    setInstruction("cleanly remove the selected object and seamlessly blend the background");
    setTimeout(() => {
      onApply("cleanly remove the selected object and seamlessly blend the background");
    }, 50);
  };

  return (
    <section className="prompt-tool" aria-label="Prompt fill tool">
      {/* Submode Switcher: Inpaint Prompt vs Magic Object Eraser */}
      <div style={{
        display: 'flex',
        gap: '4px',
        background: '#e2e8f0',
        padding: '2px',
        borderRadius: '8px',
        marginBottom: '8px'
      }}>
        <button
          type="button"
          onClick={() => setFillSubMode('prompt')}
          style={{
            flex: 1,
            padding: '5px 8px',
            border: 'none',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            background: fillSubMode === 'prompt' ? '#ffffff' : 'transparent',
            color: fillSubMode === 'prompt' ? '#0f172a' : '#64748b',
            boxShadow: fillSubMode === 'prompt' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            transition: 'all 0.15s ease'
          }}
        >
          <Paintbrush size={12} /> Prompt Fill
        </button>
        <button
          type="button"
          onClick={() => setFillSubMode('erase')}
          style={{
            flex: 1,
            padding: '5px 8px',
            border: 'none',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            background: fillSubMode === 'erase' ? '#ffffff' : 'transparent',
            color: fillSubMode === 'erase' ? '#ef4444' : '#64748b',
            boxShadow: fillSubMode === 'erase' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            transition: 'all 0.15s ease'
          }}
        >
          <Trash2 size={12} /> Magic Eraser
        </button>
      </div>

      {fillSubMode === 'prompt' ? (
        <textarea
          value={instruction}
          onChange={(event) => setInstruction(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              if (instruction.trim() && !loading) {
                onApply();
              }
            }
          }}
          placeholder="Brush over region, then describe replacement..."
          rows={2}
          disabled={loading}
        />
      ) : (
        <div style={{
          padding: '8px 10px',
          background: 'rgba(239, 68, 68, 0.05)',
          border: '1px dashed #fca5a5',
          borderRadius: '8px',
          fontSize: '12px',
          color: '#991b1b',
          lineHeight: '1.4'
        }}>
          Brush over unwanted people, text, power lines, or blemishes to erase them seamlessly.
        </div>
      )}

      <div className="prompt-tool-footer" style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center', width: '100%', marginTop: '6px' }}>
        <div style={{ display: 'flex', gap: '8px', position: 'relative' }} ref={popupRef}>
          <button 
            type="button" 
            onClick={() => setFillMode('brush')}
            title="Brush (Paint Mask)"
            style={{ 
              padding: '8px', 
              borderRadius: '8px', 
              background: fillMode === 'brush' ? '#1e293b' : '#f1f5f9',
              color: fillMode === 'brush' ? 'white' : '#64748b',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Paintbrush size={16} />
          </button>
          <button 
            type="button" 
            onClick={() => setFillMode('eraser')}
            title="Eraser (Clear Mask)"
            style={{ 
              padding: '8px', 
              borderRadius: '8px', 
              background: fillMode === 'eraser' ? '#1e293b' : '#f1f5f9',
              color: fillMode === 'eraser' ? 'white' : '#64748b',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Eraser size={16} />
          </button>
          
          <button 
            type="button" 
            onClick={() => setShowSizePopup(!showSizePopup)}
            title="Adjust Brush Size"
            style={{ 
              padding: '6px 10px', 
              borderRadius: '8px', 
              background: showSizePopup ? '#e2e8f0' : '#f1f5f9',
              color: '#475569',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 600
            }}
          >
            {brushSize} px
          </button>

          {showSizePopup && (
            <div style={{
              position: 'absolute',
              bottom: '100%',
              left: 0,
              marginBottom: '8px',
              background: '#f9fafb',
              padding: '12px 14px',
              borderRadius: '8px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              width: '180px',
              zIndex: 50
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#1d4ed8', fontWeight: 600 }}>Brush size</span>
                <span style={{ fontSize: '12px', color: '#0f172a', fontWeight: 700 }}>{brushSize} px</span>
              </div>
              <input 
                className="brush-size-slider"
                type="range" 
                min="10" 
                max="200" 
                value={brushSize} 
                onChange={(e) => setBrushSize(e.target.value)}
              />
            </div>
          )}
        </div>

        {fillSubMode === 'prompt' ? (
          <button
            type="button"
            className="prompt-submit-btn"
            disabled={!instruction.trim() || loading}
            onClick={onApply}
            aria-label="Apply fill"
          >
            <FillIcon size={18} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleApplyErase}
            disabled={loading}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              color: 'white',
              border: 'none',
              fontSize: '12px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(239, 68, 68, 0.25)'
            }}
          >
            {loading ? 'Erasing...' : <><Sparkles size={14} /> Erase Object</>}
          </button>
        )}
      </div>
    </section>
  );
}
