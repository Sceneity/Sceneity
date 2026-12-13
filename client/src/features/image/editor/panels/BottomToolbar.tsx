import React, { useEffect, useState } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';
import {
  Sparkles,
  Wand2,
  Settings2,
  Scaling,
  Sun,
  Wand,
  UserCheck,
  Palette,
  Expand,
  Sliders,
  ScanFace
} from 'lucide-react';
import { useEditorStore } from '../store/editorStore';
import FillIcon from '../../../../assets/icons/FillIcon';
import './BottomToolbar.css';

const ZOOM_BUTTON_STEP = 0.1;

const TOOLS = [
  { id: 'edit', label: 'AI Edit', icon: Sparkles },
  { id: 'upscale', label: 'Upscale', icon: Scaling },
  { id: 'relight', label: 'Relight', icon: Sun },
  { id: 'subject-mask', label: 'Subject Mask', icon: ScanFace },
  { id: 'fill', label: 'Fill & Erase', icon: FillIcon },
  { id: 'style', label: 'Style', icon: Wand2 },
  { id: 'face-enhance', label: 'Face Restore', icon: UserCheck },
  { id: 'colorize', label: 'Colorize', icon: Palette },
  { id: 'remove-bg', label: 'BG Studio', icon: Wand },
  { id: 'expand', label: 'Expand', icon: Expand },
  { id: 'adjust', label: 'Adjust', icon: Settings2 },
  { id: 'precision', label: 'Precision', icon: Sliders },
];

export default function BottomToolbar() {
  const selectedTool = useEditorStore((state) => state.selectedTool);
  const setSelectedTool = useEditorStore((state) => state.setSelectedTool);
  const zoom = useEditorStore((state) => state.zoom);
  const setZoom = useEditorStore((state) => state.setZoom);
  const [liveZoom, setLiveZoom] = useState(zoom);

  useEffect(() => {
    setLiveZoom(zoom);
  }, [zoom]);

  useEffect(() => {
    const handleLiveZoom = (event: any) => {
      if (typeof event.detail?.zoom === 'number') {
        setLiveZoom(event.detail.zoom);
      }
    };

    window.addEventListener('image-editor-live-zoom', handleLiveZoom);
    return () => window.removeEventListener('image-editor-live-zoom', handleLiveZoom);
  }, []);

  const zoomPercent = Math.round(liveZoom * 100);

  return (
    <>
      <nav className="image-editor-bottom-toolbar" aria-label="Image editor tools">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              className={`tool-button ${selectedTool === tool.id ? 'active' : ''}`}
              onClick={() => setSelectedTool(tool.id)}
              title={tool.label}
            >
              <div className="tool-icon-wrapper">
                <Icon size={19} strokeWidth={2} />
              </div>
              <span className="tool-label">{tool.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="image-editor-zoom-status" aria-label="Canvas zoom">
        <button type="button" className="zoom-icon-btn" onClick={() => setZoom(zoom - ZOOM_BUTTON_STEP)} aria-label="Zoom out">
          <FiMinus size={15} />
        </button>
        <button type="button" className="zoom-percent-btn" onClick={() => setZoom(1)} aria-label="Reset zoom to 100%">
          {zoomPercent}%
        </button>
        <button type="button" className="zoom-icon-btn" onClick={() => setZoom(zoom + ZOOM_BUTTON_STEP)} aria-label="Zoom in">
          <FiPlus size={15} />
        </button>
        {[
          ['Fit', null],
        ].map(([label, value]) => (
          <button
            key={label}
            type="button"
            className="zoom-chip"
            onClick={() => {
              if (value) setZoom(Number(value));
              else window.dispatchEvent(new CustomEvent('image-editor-fit-canvas'));
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </>
  );
}
