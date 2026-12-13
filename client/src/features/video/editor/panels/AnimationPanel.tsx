import { X, Sparkles, MoveRight, MoveLeft, ZoomIn, RefreshCw, Type } from 'lucide-react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';

const ANIMATIONS = {
  entry: ['Fade In', 'Slide In Left', 'Slide In Right', 'Slide In Up', 'Slide In Down', 'Zoom In', 'Bounce In', 'Rotate In', 'Flip In', 'Typewriter'],
  exit: ['Fade Out', 'Slide Out Left', 'Slide Out Right', 'Slide Out Up', 'Slide Out Down', 'Zoom Out', 'Bounce Out', 'Rotate Out', 'Flip Out'],
  emphasis: ['Pulse', 'Shake', 'Wiggle', 'Bounce', 'Glow', 'Flash', 'Heartbeat', 'Swing', 'Jello', 'Rubber Band'],
  continuous: ['Floating', 'Breathing', 'Rotating', 'Orbit', 'Wave', 'Hover', 'Bobbing', 'Pendulum'],
  text: ['Typewriter', 'Word Reveal', 'Character Reveal', 'Kinetic Typography', 'Subtitle Highlight', 'Scramble Text', 'Glitch Text']
};

const RECOMMENDED = [
  'Fade', 'Slide', 'Zoom', 'Rotate', 'Bounce', 'Shake', 'Typewriter', 'Word Reveal', 'Glow', 'Glitch'
];

export default function AnimationPanel({ onClose }: any) {
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  
  const selectedClip = clips.find( (c: any) => c.id === selectedClipId);
  
  // Provide fallback structure if the clip doesn't have it (e.g. older project states)
  const animations = selectedClip?.animations || { entry: null, exit: null, emphasis: null, continuous: null, text: null, duration: 1 };

  const setAnimation = (category: any, effectName: any) => {
    if (!selectedClip) return;
    const newAnimations = { ...animations };
    // Toggle off if already active
    newAnimations[category] = newAnimations[category] === effectName ? null : effectName;
    updateClip(selectedClip.id, { animations: newAnimations });
  };

  const setDuration = (duration: any) => {
    if (!selectedClip) return;
    const newAnimations = { ...animations, duration };
    updateClip(selectedClip.id, { animations: newAnimations });
  };

  const handleRecommended = (rec: any) => {
    if (!selectedClip) return;
    const newAnimations = { ...animations };
    
    switch (rec) {
      case 'Fade':
        newAnimations.entry = newAnimations.entry === 'Fade In' ? null : 'Fade In';
        newAnimations.exit = newAnimations.exit === 'Fade Out' ? null : 'Fade Out';
        break;
      case 'Slide':
        newAnimations.entry = newAnimations.entry === 'Slide In Left' ? null : 'Slide In Left';
        newAnimations.exit = newAnimations.exit === 'Slide Out Right' ? null : 'Slide Out Right';
        break;
      case 'Zoom':
        newAnimations.entry = newAnimations.entry === 'Zoom In' ? null : 'Zoom In';
        newAnimations.exit = newAnimations.exit === 'Zoom Out' ? null : 'Zoom Out';
        break;
      case 'Rotate':
        newAnimations.entry = newAnimations.entry === 'Rotate In' ? null : 'Rotate In';
        newAnimations.exit = newAnimations.exit === 'Rotate Out' ? null : 'Rotate Out';
        break;
      case 'Bounce':
        newAnimations.emphasis = newAnimations.emphasis === 'Bounce' ? null : 'Bounce';
        break;
      case 'Shake':
        newAnimations.emphasis = newAnimations.emphasis === 'Shake' ? null : 'Shake';
        break;
      case 'Typewriter':
        if (selectedClip.kind === 'text') newAnimations.text = newAnimations.text === 'Typewriter' ? null : 'Typewriter';
        break;
      case 'Word Reveal':
        if (selectedClip.kind === 'text') newAnimations.text = newAnimations.text === 'Word Reveal' ? null : 'Word Reveal';
        break;
      case 'Glow':
        newAnimations.emphasis = newAnimations.emphasis === 'Glow' ? null : 'Glow';
        break;
      case 'Glitch':
        if (selectedClip.kind === 'text') newAnimations.text = newAnimations.text === 'Glitch Text' ? null : 'Glitch Text';
        break;
      default:
        break;
    }
    updateClip(selectedClip.id, { animations: newAnimations });
  };

  const renderGrid = (category: any, title: any, effects: any) => (
    <section className="ve-filter-section" style={{ marginBottom: '24px' }}>
      <div className="ve-filter-heading" style={{ textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6b7280' }}>
        <span>{title}</span>
      </div>
      <div className="ve-filter-presets">
        {effects.map((effect: any) => {
          const isActive = animations[category] === effect;
          return (
            <button
              key={effect}
              onClick={() => setAnimation(category, effect)}
              className={isActive ? 'active' : ''}
              type="button"
            >
              {effect}
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Animations</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {!selectedClip || (selectedClip.kind !== 'video' && selectedClip.kind !== 'image' && selectedClip.kind !== 'text' && selectedClip.kind !== 'vfx') ? (
        <div className="ve-generate-form ve-filter-panel">
          <div className="ve-generate-empty">
            <Sparkles size={34} strokeWidth={1.5} />
            <span>Select a visual clip to apply animations.</span>
          </div>
        </div>
      ) : (
        <div className="ve-generate-form ve-filter-panel" style={{ paddingBottom: '40px' }}>
          
          <label>
            <span className="ve-vfx-range-label" style={{ cursor: 'pointer' }} onDoubleClick={() => setDuration(1)} title="Double-click to reset">
              <span>Duration</span>
              <strong>{(animations.duration || 1).toFixed(1)}s</strong>
            </span>
            <input
              className="ve-custom-slider"
              type="range"
              min="0.1"
              max="5"
              step="0.1"
              value={animations.duration || 1}
              onChange={(e) => setDuration(parseFloat(e.target.value))}
              onDoubleClick={() => setDuration(1)}
              title="Double-click to reset"
            />
          </label>

          <section className="ve-filter-section" style={{ marginTop: '12px' }}>
            <div className="ve-filter-heading">
              <Sparkles size={15} />
              <span>Recommended</span>
            </div>
            <div className="ve-filter-presets">
              {RECOMMENDED.map((rec) => {
                let isActive = false;
                if (rec === 'Fade') isActive = animations.entry === 'Fade In' || animations.exit === 'Fade Out';
                if (rec === 'Slide') isActive = animations.entry === 'Slide In Left' || animations.exit === 'Slide Out Right';
                if (rec === 'Zoom') isActive = animations.entry === 'Zoom In' || animations.exit === 'Zoom Out';
                if (rec === 'Rotate') isActive = animations.entry === 'Rotate In' || animations.exit === 'Rotate Out';
                if (rec === 'Bounce') isActive = animations.emphasis === 'Bounce';
                if (rec === 'Shake') isActive = animations.emphasis === 'Shake';
                if (rec === 'Typewriter') isActive = animations.text === 'Typewriter';
                if (rec === 'Word Reveal') isActive = animations.text === 'Word Reveal';
                if (rec === 'Glow') isActive = animations.emphasis === 'Glow';
                if (rec === 'Glitch') isActive = animations.text === 'Glitch Text';

                if (selectedClip.kind !== 'text' && (rec === 'Typewriter' || rec === 'Word Reveal' || rec === 'Glitch')) return null;

                return (
                  <button
                    key={rec}
                    onClick={() => handleRecommended(rec)}
                    className={isActive ? 'active' : ''}
                    type="button"
                  >
                    {rec}
                  </button>
                );
              })}
            </div>
          </section>

          <hr style={{ border: 'none', borderTop: '1px solid #f3f4f6', margin: '20px 0' }} />

          {renderGrid('entry', 'Entry Animations', ANIMATIONS.entry)}
          {renderGrid('exit', 'Exit Animations', ANIMATIONS.exit)}
          {renderGrid('emphasis', 'Emphasis Animations', ANIMATIONS.emphasis)}
          {renderGrid('continuous', 'Continuous Animations', ANIMATIONS.continuous)}
          
          {selectedClip.kind === 'text' && (
            renderGrid('text', 'Text-Specific', ANIMATIONS.text)
          )}

        </div>
      )}
    </aside>
  );
}
