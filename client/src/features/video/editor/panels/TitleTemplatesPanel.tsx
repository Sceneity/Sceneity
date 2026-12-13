import React, { useState } from 'react';
import { X, LayoutTemplate, Type, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { v4 as createId } from 'uuid';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const TEMPLATE_CATEGORIES = [
  {
    name: 'Lower Thirds',
    templates: [
      {
        id: 'lower_third_simple',
        label: 'Simple',
        preview: 'Name — Title',
        config: {
          text: 'John Smith — Director',
          x: 60, y: 580, width: 500, height: 60,
          fontSize: 24, fontFamily: 'Inter', fontWeight: 'normal', color: '#ffffff',
          backgroundColor: 'rgba(0,0,0,0.6)', strokeWidth: 0, letterSpacing: 1,
          animations: { entry: 'Slide In Left', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 0.8 },
        }
      },
      {
        id: 'lower_third_bold',
        label: 'Bold Bar',
        preview: 'SPEAKER NAME',
        config: {
          text: 'SPEAKER NAME',
          x: 60, y: 570, width: 400, height: 70,
          fontSize: 28, fontFamily: 'Inter', fontWeight: 'bold', color: '#ffffff',
          backgroundColor: '#4f46e5', strokeWidth: 0, letterSpacing: 2,
          animations: { entry: 'Slide In Left', exit: 'Slide Out Left', emphasis: null, continuous: null, text: null, duration: 0.6 },
        }
      },
      {
        id: 'lower_third_minimal',
        label: 'Minimal',
        preview: 'name',
        config: {
          text: 'Jane Doe',
          x: 60, y: 600, width: 300, height: 40,
          fontSize: 18, fontFamily: 'Inter', fontWeight: '300', color: '#e5e7eb',
          backgroundColor: 'transparent', strokeWidth: 0, letterSpacing: 3,
          animations: { entry: 'Fade In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 1 },
        }
      },
    ]
  },
  {
    name: 'Full Screen Titles',
    templates: [
      {
        id: 'title_cinematic',
        label: 'Cinematic',
        preview: 'MOVIE TITLE',
        config: {
          text: 'MOVIE TITLE',
          x: 200, y: 300, width: 880, height: 120,
          fontSize: 72, fontFamily: 'Georgia', fontWeight: 'normal', color: '#f5e8c7',
          backgroundColor: 'transparent', strokeWidth: 0, letterSpacing: 12,
          shadow: true,
          animations: { entry: 'Fade In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 1.5 },
        }
      },
      {
        id: 'title_bold_impact',
        label: 'Bold Impact',
        preview: 'BIG TITLE',
        config: {
          text: 'BIG TITLE',
          x: 150, y: 280, width: 980, height: 160,
          fontSize: 96, fontFamily: 'Impact', fontWeight: 'bold', color: '#ffffff',
          backgroundColor: 'transparent', strokeColor: '#000000', strokeWidth: 4,
          animations: { entry: 'Zoom In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 0.8 },
        }
      },
      {
        id: 'title_minimal_center',
        label: 'Minimal Center',
        preview: 'chapter one',
        config: {
          text: 'chapter one',
          x: 380, y: 330, width: 520, height: 60,
          fontSize: 28, fontFamily: 'Inter', fontWeight: '300', color: '#ffffff',
          backgroundColor: 'transparent', strokeWidth: 0, letterSpacing: 8,
          animations: { entry: 'Fade In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 1.2 },
        }
      },
    ]
  },
  {
    name: 'End Cards',
    templates: [
      {
        id: 'end_subscribe',
        label: 'Subscribe CTA',
        preview: 'Subscribe & Like!',
        config: {
          text: 'SUBSCRIBE & LIKE!',
          x: 300, y: 320, width: 680, height: 80,
          fontSize: 42, fontFamily: 'Inter', fontWeight: 'bold', color: '#ffffff',
          backgroundColor: '#ef4444', strokeWidth: 0, letterSpacing: 2,
          animations: { entry: 'Bounce In', exit: 'Fade Out', emphasis: 'Shake', continuous: null, text: null, duration: 0.8 },
        }
      },
      {
        id: 'end_thanks',
        label: 'Thank You',
        preview: 'Thanks for watching',
        config: {
          text: 'Thanks for watching',
          x: 300, y: 300, width: 680, height: 120,
          fontSize: 48, fontFamily: 'Georgia', fontWeight: 'normal', color: '#f5e8c7',
          backgroundColor: 'transparent', strokeWidth: 0, letterSpacing: 4,
          shadow: true,
          animations: { entry: 'Fade In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 1.5 },
        }
      },
    ]
  },
  {
    name: 'Social',
    templates: [
      {
        id: 'social_handle',
        label: 'Social Handle',
        preview: '@username',
        config: {
          text: '@username',
          x: 60, y: 620, width: 300, height: 40,
          fontSize: 22, fontFamily: 'Inter', fontWeight: '600', color: '#ffffff',
          backgroundColor: 'rgba(0,0,0,0.5)', strokeWidth: 0, letterSpacing: 0,
          glow: true,
          animations: { entry: 'Slide In Left', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 0.5 },
        }
      },
      {
        id: 'social_popup',
        label: 'Pop-up Caption',
        preview: '🔥 Amazing!',
        config: {
          text: '🔥 Amazing!',
          x: 380, y: 500, width: 520, height: 70,
          fontSize: 36, fontFamily: 'Inter', fontWeight: 'bold', color: '#fbbf24',
          backgroundColor: 'transparent', strokeColor: '#000000', strokeWidth: 2,
          animations: { entry: 'Zoom In', exit: 'Fade Out', emphasis: null, continuous: null, text: null, duration: 0.4 },
        }
      },
      {
        id: 'social_news_banner',
        label: 'News Banner',
        preview: 'BREAKING NEWS',
        config: {
          text: 'BREAKING NEWS — Latest updates here',
          x: 0, y: 640, width: 1280, height: 50,
          fontSize: 22, fontFamily: 'Arial', fontWeight: 'bold', color: '#ffffff',
          backgroundColor: '#dc2626', strokeWidth: 0, letterSpacing: 1,
          animations: { entry: 'Slide In Left', exit: 'Slide Out Left', emphasis: null, continuous: null, text: null, duration: 0.6 },
        }
      },
    ]
  },
];

export default function TitleTemplatesPanel({ onClose }: any) {
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(
    TEMPLATE_CATEGORIES.reduce((acc, cat) => ({ ...acc, [cat.name]: true }), {} as Record<string, boolean>)
  );

  const toggleCategory = (name: any) => {
    setOpenCategories(prev => ({ ...prev, [name]: !prev[name] }));
  };

  const handleApplyTemplate = (template: any) => {
    const state = useVideoEditorStore.getState();
    if (state._saveHistory) state._saveHistory();
    
    const start = state.currentTime || 0;
    const duration = 5;
    
    // Handle track overlap
    let finalTrackId = 'text';
    const clips = state.project?.clips || [];
    const hasOverlap = (trackId: any) => clips.some( (c: any) => c.trackId === trackId && (
      (start >= c.start && start < c.start + c.duration) ||
      (start + duration > c.start && start + duration <= c.start + c.duration) ||
      (start <= c.start && start + duration >= c.start + c.duration)
    ));
    if (hasOverlap(finalTrackId)) {
      let suffix = 2;
      while (hasOverlap(`text-${suffix}`)) suffix++;
      finalTrackId = `text-${suffix}`;
    }

    const clip = {
      id: createId(),
      mediaId: null,
      kind: 'text',
      trackId: finalTrackId,
      name: template.label,
      text: template.config.text || 'Template text',
      start,
      duration,
      opacity: 1,
      volume: 0,
      locked: false,
      hidden: false,
      lineHeight: 1.2,
      textDecoration: 'none',
      fontStyle: 'normal',
      ...template.config,
    };

    useVideoEditorStore.setState((s) => ({
      selectedClipId: clip.id,
      currentTime: clip.start,
      project: { ...s.project, clips: [...(s.project?.clips || []), clip] },
    }));
    
    if (state.showToast) state.showToast(`Added: ${template.label}`);
  };

  return (
    <aside className="ve-generate-panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="ve-panel-header">
        <div>
          <h2>Title Templates</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      <div className="ve-generate-form" style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
        <p style={{ fontSize: '13px', color: '#9ca3af', marginBottom: '20px' }}>
          Add pre-designed text animations and titles to your timeline.
        </p>
        
        {TEMPLATE_CATEGORIES.map(category => {
          const isOpen = openCategories[category.name];
          
          return (
            <section key={category.name} className="ve-filter-section" style={{ marginBottom: '16px' }}>
              <div 
                className="ve-filter-heading" 
                style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                onClick={() => toggleCategory(category.name)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <LayoutTemplate size={16} />
                  <span>{category.name}</span>
                </div>
                {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
              
              {isOpen && (
                <div className="ve-filter-presets" style={{ marginTop: '12px' }}>
                  {category.templates.map(template => (
                    <button
                      key={template.id}
                      onClick={() => handleApplyTemplate(template)}
                      type="button"
                      style={{ 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '16px 8px',
                        height: 'auto',
                        minHeight: '80px',
                        background: '#1f2937',
                        border: '1px solid #374151',
                        borderRadius: '6px'
                      }}
                    >
                      <div style={{ 
                        fontFamily: template.config.fontFamily, 
                        fontWeight: template.config.fontWeight,
                        color: template.config.color,
                        backgroundColor: template.config.backgroundColor === 'transparent' ? 'transparent' : '#4b5563',
                        padding: template.config.backgroundColor === 'transparent' ? '0' : '2px 6px',
                        borderRadius: '2px',
                        fontSize: '14px',
                        textAlign: 'center',
                        lineHeight: 1.2,
                        wordBreak: 'break-word',
                        maxWidth: '100%'
                      }}>
                        {template.preview}
                      </div>
                      <span style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>{template.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
