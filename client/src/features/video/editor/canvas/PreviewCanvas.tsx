import { useRef, useEffect, useState } from 'react';
import { Monitor, Pause, Play, Palette, Type, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { formatTime, toApiAssetUrl } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';

function AudioPlayer({ clip, currentTime, isPlaying }: any) {
  const audioRef = useRef<any>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    // Clamp volume to 0-1 for HTMLMediaElement to prevent IndexSizeError (FFmpeg handles up to 2.0+ during export)
    el.volume = Math.max(0, Math.min(1, clip.volume ?? 1));
    el.muted = !!clip.muted;
    const isActive = currentTime >= clip.start && currentTime <= clip.start + clip.duration;

    if (isActive) {
      const offset = currentTime - clip.start;
      if (isPlaying) {
        if (el.paused) el.play().catch(() => {});
        if (Math.abs(el.currentTime - offset) > 0.3) {
          el.currentTime = Math.max(0, offset);
        }
      } else {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - offset) > 0.05) {
          el.currentTime = Math.max(0, offset);
        }
      }
    } else {
      if (!el.paused) el.pause();
    }
  }, [currentTime, isPlaying, clip]);

  if (!clip.url) return null;
  return <audio ref={audioRef} src={toApiAssetUrl(clip.url)} preload="auto" style={{ display: 'none' }} />;
}

import { Rnd } from 'react-rnd';
import { motion } from 'framer-motion';

import './PreviewCanvas.css';


function getAnimationProps(animation: any) {
  switch (animation) {
    case 'fade':
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.5 } };
    case 'slideUp':
      return { initial: { y: 50, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { duration: 0.5 } };
    case 'bounce':
      return {
        initial: { scale: 0.8, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { type: 'spring', bounce: 0.6, duration: 0.8 },
      };
    case 'Fade In / Out':
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 1, ease: 'easeInOut' },
      };
    case 'Zoom In / Out':
      return {
        initial: { scale: 0, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { duration: 1, ease: 'easeOut' },
      };
    case 'Slide Left / Right':
      return {
        initial: { x: '-100%', opacity: 0 },
        animate: { x: 0, opacity: 1 },
        transition: { duration: 1, ease: 'easeOut' },
      };
    case 'Bounce':
      return {
        initial: { y: -200, opacity: 0 },
        animate: { y: 0, opacity: 1 },
        transition: { type: 'spring', bounce: 0.6, duration: 1 },
      };
    case 'Rotate':
      return {
        initial: { rotate: -180, scale: 0, opacity: 0 },
        animate: { rotate: 0, scale: 1, opacity: 1 },
        transition: { duration: 1, type: 'spring', bounce: 0.4 },
      };
    case 'Typewriter Effect':
      return {
        initial: { clipPath: 'inset(0 100% 0 0)' },
        animate: { clipPath: 'inset(0 0% 0 0)' },
        transition: { duration: 1.5, ease: 'linear' },
      };
    case 'Pop Up':
      return {
        initial: { scale: 0.5, opacity: 0, y: 50 },
        animate: { scale: 1, opacity: 1, y: 0 },
        transition: { type: 'spring', bounce: 0.5, duration: 0.8 },
      };
    case 'Shake':
      return {
        initial: { x: 0 },
        animate: { x: [-10, 10, -10, 10, -5, 5, 0] },
        transition: { duration: 0.5 },
      };
    case 'Swing':
      return {
        initial: { rotate: -20 },
        animate: { rotate: [20, -10, 10, -5, 5, 0] },
        transition: { duration: 1 },
      };
    case 'Spin':
      return {
        initial: { rotate: 0 },
        animate: { rotate: 360 },
        transition: { duration: 1, ease: 'easeInOut' },
      };
    case 'Text Animation':
    case 'Caption Animation':
    case 'Subtitle Animation':
    case 'Kinetic Typography':
      return {
        initial: { y: 20, opacity: 0, scale: 0.9 },
        animate: { y: 0, opacity: 1, scale: 1 },
        transition: { duration: 0.5, type: 'spring' },
      };
    case 'Logo Reveal':
      return {
        initial: { scale: 1.5, opacity: 0, filter: 'blur(10px)' },
        animate: { scale: 1, opacity: 1, filter: 'blur(0px)' },
        transition: { duration: 1.2, ease: 'easeOut' },
      };
    // Legacy support
    case 'karaoke':
      return {
        initial: { backgroundPosition: '100% 0' },
        animate: { backgroundPosition: '0% 0' },
        transition: { duration: 2, ease: 'linear' },
      };
    default:
      return { initial: {}, animate: {} };
  }
}

function getKeyframeValue(clip: any, property: any, currentTime: any, defaultValue: any) {
  if (!clip.keyframes || !clip.keyframes.length) return defaultValue;
  const propKfs = clip.keyframes
    .filter((k: any) => k.property === property)
    .sort((a: any, b: any) => a.time - b.time);
  if (!propKfs.length) return defaultValue;

  const relTime = Math.max(0, currentTime - (clip.start || 0));

  if (relTime <= propKfs[0].time) return propKfs[0].value;
  if (relTime >= propKfs[propKfs.length - 1].time) return propKfs[propKfs.length - 1].value;

  for (let i = 0; i < propKfs.length - 1; i++) {
    const k1 = propKfs[i];
    const k2 = propKfs[i + 1];
    if (relTime >= k1.time && relTime <= k2.time) {
      const segDur = k2.time - k1.time;
      if (segDur <= 0) return k1.value;
      let progress = (relTime - k1.time) / segDur;

      if (k1.easing === 'ease-in') progress = progress * progress;
      else if (k1.easing === 'ease-out') progress = progress * (2 - progress);
      else if (k1.easing === 'ease-in-out') progress = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;

      return k1.value + (k2.value - k1.value) * progress;
    }
  }
  return defaultValue;
}

function VisualClipRenderer({ clip, currentTime, isPlaying, scale = 1 }: any) {
  const videoRef = useRef<any>(null);
  const updateClip = useVideoEditorStore((state) => state.updateClip);
  const selectedClipId = useVideoEditorStore((state) => state.selectedClipId);
  const selectClip = useVideoEditorStore((state) => state.selectClip);
  const isSelected = selectedClipId === clip.id;

  const isActive = currentTime >= clip.start && currentTime < clip.start + clip.duration;

  useEffect(() => {
    const el = videoRef.current;
    if (!el || (clip.kind !== 'video' && clip.kind !== 'vfx')) return;

    const offset = currentTime - clip.start;
    // Clamp volume to 0-1 for HTMLMediaElement to prevent IndexSizeError
    el.volume = Math.max(0, Math.min(1, clip.volume ?? 1));
    el.muted = !!clip.muted;
    
    if (isActive && isPlaying) {
      if (el.paused) el.play().catch(() => {});
      if (Math.abs(el.currentTime - offset) > 0.3) {
        el.currentTime = Math.max(0, offset);
      }
    } else {
      if (!el.paused) el.pause();
      // If preloading (offset < 0), seek to frame 0 so it's ready. Otherwise sync normally.
      if (!isActive && offset < 0) {
        if (el.currentTime !== 0) el.currentTime = 0;
      } else {
        if (Math.abs(el.currentTime - offset) > 0.05) {
          el.currentTime = Math.max(0, offset);
        }
      }
    }
  }, [currentTime, isPlaying, clip, isActive]);

  if (clip.hidden || (!isActive && clip.kind !== 'video' && clip.kind !== 'vfx')) return null;

  const getCssFilter = (filters: any, fx: string[] = []) => {
    let b = 100, c = 100, s = 100, sepiaAmt = 0, hue = 0;
    
    if (filters) {
      b = 100
        + (filters.brightness || 0)
        + (filters.exposure || 0) * 0.5
        + (filters.highlights || 0) * 0.12
        + (filters.shadows || 0) * 0.1
        + (filters.curve || 0) * 0.08
        - (filters.fade || 0) * 0.04;
      c = 100 + (filters.contrast || 0) + (filters.curve || 0) * 0.3 - (filters.fade || 0) * 0.25;
      s = 100 + (filters.saturation || 0) + (filters.vibrance || 0) * 0.6;
      sepiaAmt = Math.min(100, Math.abs(filters.temperature || 0) * 0.5);
      hue = (filters.tint || 0) + (filters.temperature < 0 ? -20 : (filters.temperature > 0 ? 20 : 0));
    }
    
    let str = `brightness(${Math.max(0, b)}%) contrast(${Math.max(0, c)}%) saturate(${Math.max(0, s)}%)`;
    if (sepiaAmt > 0 || hue !== 0) {
      str += ` sepia(${sepiaAmt}%) hue-rotate(${hue}deg)`;
    }

    if (fx && fx.length > 0) {
      if (fx.includes('Blur')) str += ' blur(4px)';
      if (fx.includes('Glow')) str += ' drop-shadow(0 0 10px rgba(255,255,255,0.8)) brightness(120%)';
      if (fx.includes('Vignette')) str += ' contrast(110%) brightness(90%)'; // Rough approx
      if (fx.includes('VHS')) str += ' contrast(120%) saturate(80%) sepia(30%) hue-rotate(-10deg)';
      if (fx.includes('CRT TV')) str += ' contrast(150%) saturate(120%) blur(0.5px)';
    }

    return str;
  };

  const cssFilter = getCssFilter(clip.filters, clip.fx);
  const vignetteOpacity = Math.max(0, Math.min(0.65, (clip.filters?.vignette || 0) / 140));
  const gradientMap: Record<string, string> = {
    teal_orange: 'linear-gradient(135deg, rgba(20,184,166,0.18), rgba(249,115,22,0.16))',
    warm: 'linear-gradient(135deg, rgba(251,146,60,0.18), rgba(250,204,21,0.12))',
    cool: 'linear-gradient(135deg, rgba(37,99,235,0.20), rgba(20,184,166,0.10))',
    gold: 'linear-gradient(135deg, rgba(17,24,39,0.18), rgba(234,179,8,0.18))',
    neon: 'linear-gradient(135deg, rgba(6,182,212,0.16), rgba(217,70,239,0.20))',
    soft: 'linear-gradient(135deg, rgba(255,255,255,0.12), rgba(244,114,182,0.10))',
  };
  const gradientOverlay = clip.filters?.gradientTone && clip.filters.gradientTone !== 'none' && gradientMap[clip.filters.gradientTone] && (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: gradientMap[clip.filters.gradientTone],
        mixBlendMode: 'soft-light',
        zIndex: clip.kind === 'vfx' ? 22 : 3,
      }}
    />
  );
  const kfX = getKeyframeValue(clip, 'x', currentTime, 0);
  const kfY = getKeyframeValue(clip, 'y', currentTime, 0);
  const kfScale = getKeyframeValue(clip, 'scale', currentTime, 100) / 100;
  const kfRot = getKeyframeValue(clip, 'rotation', currentTime, 0);
  const kfOpacity = getKeyframeValue(clip, 'opacity', currentTime, (clip.opacity ?? 1) * 100) / 100;

  const mediaStyle = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    filter: cssFilter,
    transform: `translate(${kfX}px, ${kfY}px) scale(${kfScale}) rotate(${kfRot}deg)`,
    opacity: kfOpacity,
  };
  const vignetteOverlay = vignetteOpacity > 0 && (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: `radial-gradient(circle at center, rgba(0,0,0,0) 46%, rgba(0,0,0,${vignetteOpacity}) 100%)`,
        zIndex: clip.kind === 'vfx' ? 21 : 2,
      }}
    />
  );

  if (clip.kind === 'video' || clip.kind === 'vfx') {
    return (
      <>
        <motion.video 
          ref={videoRef}
          src={toApiAssetUrl(clip.url)} 
          controls={false} 
          className="ve-preview-media" 
          key={clip.animation}
          {...(getAnimationProps(clip.animation) as any)}
          style={{ 
            ...(mediaStyle as any),
            mixBlendMode: clip.blendMode || 'normal',
            opacity: isActive ? kfOpacity : 0, // Hide if preloading
            pointerEvents: clip.kind === 'vfx' || !isActive ? 'none' : 'auto',
            zIndex: clip.kind === 'vfx' ? 20 : undefined,
          }}
        />
        {isActive && gradientOverlay}
        {isActive && vignetteOverlay}
      </>
    );
  }
  if (clip.kind === 'image') {
    return (
      <>
        <motion.img 
          src={toApiAssetUrl(clip.url)} 
          alt={clip.name} 
          className="ve-preview-media" 
          key={clip.animation}
          {...(getAnimationProps(clip.animation) as any)}
          style={mediaStyle as any} 
        />
        {vignetteOverlay}
      </>
    );
  }
  if (clip.kind === 'text') {
    const textShadowValue = [];
    if (clip.shadow) textShadowValue.push('2px 2px 8px rgba(0,0,0,0.8)');
    if (clip.glow) textShadowValue.push(`0 0 12px ${clip.color || '#fff'}`);
    
    const isKaraoke = clip.animation === 'karaoke';

    let trackX = 0;
    let trackY = 0;
    if (clip.trackingData && clip.trackingData.frames) {
      const frames = clip.trackingData.frames;
      const localTime = currentTime - clip.start;
      const frame = frames.find( (f: any) => f.time >= localTime) || frames[frames.length - 1];
      if (frame) {
        trackX = frame.x - (frames[0]?.x || 0);
        trackY = frame.y - (frames[0]?.y || 0);
      }
    }

    return (
      <Rnd
        scale={scale}
        bounds="parent"
        size={{ width: clip.width ?? 420, height: clip.height ?? 80 }}
        position={{ x: (clip.x ?? 50) + trackX, y: (clip.y ?? 50) + trackY }}
        disableDragging={clip.locked}
        enableResizing={!clip.locked}
        onDragStop={(e, d) => {
          updateClip(clip.id, { x: d.x - trackX, y: d.y - trackY });
        }}
        onResizeStop={(e, direction, ref, delta, position) => {
          updateClip(clip.id, {
            width: parseInt(ref.style.width, 10),
            height: parseInt(ref.style.height, 10),
            x: position.x - trackX,
            y: position.y - trackY,
          });
        }}
        onClick={(e: any) => {
          e.stopPropagation();
          selectClip(clip.id);
        }}
        cancel=".cancel-drag"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: isSelected ? '2px dashed rgba(255, 255, 255, 0.8)' : '2px dashed transparent',
          background: clip.backgroundColor || 'transparent',
          color: isKaraoke ? 'rgba(255,255,255,0.2)' : (clip.color || '#ffffff'),
          fontSize: `${clip.fontSize || 32}px`,
          fontFamily: clip.fontFamily || 'Arial',
          fontWeight: clip.fontWeight || 'bold',
          fontStyle: clip.fontStyle || 'normal',
          textDecoration: clip.textDecoration || 'none',
          letterSpacing: `${clip.letterSpacing || 0}px`,
          lineHeight: clip.lineHeight || 1.2,
          textShadow: textShadowValue.length > 0 ? textShadowValue.join(', ') : 'none',
          WebkitTextStroke: clip.strokeWidth > 0 ? `${clip.strokeWidth}px ${clip.strokeColor || '#000'}` : undefined,
          cursor: clip.locked ? 'default' : 'move',
          zIndex: isSelected ? 50 : 1,
        }}
      >
        <motion.span 
          style={{ opacity: clip.opacity ?? 1, ...isKaraoke ? {
            backgroundImage: `linear-gradient(to right, ${clip.color || '#fff'} 50%, rgba(255,255,255,0.2) 50%)`,
            backgroundSize: '200% 100%',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'inline-block'
          } : {} }}
          key={clip.animation}
          {...(getAnimationProps(clip.animation) as any)}
        >
          {clip.text}
        </motion.span>
      </Rnd>
    );
  }
  return null;
}

/**
 * PreviewCanvas â€” Renders the selected clip (video, image, text, or audio).
 * Includes play/pause controls, skip buttons, and current/total time display.
 */
export default function PreviewCanvas() {
  const clips = useVideoEditorStore((state) => state.project?.clips || []);

  const currentTime = useVideoEditorStore((state) => state.currentTime);
  const hoverTime = useVideoEditorStore((state) => state.hoverTime);
  const isPlaying = useVideoEditorStore((state) => state.isPlaying);
  const setIsPlaying = useVideoEditorStore((s) => s.setIsPlaying);
  const zoom = useVideoEditorStore((s) => s.zoom);
  const setZoom = useVideoEditorStore((s) => s.setZoom);

  const aspectRatio = useVideoEditorStore((state) => state.project?.aspectRatio || '16:9');

  const displayTime = (hoverTime !== null && !isPlaying) ? hoverTime : currentTime;
  const isHovering = hoverTime !== null && !isPlaying;

  const trackOrder: Record<string, number> = { 'video': 0, 'image': 1, 'vfx': 2, 'text': 3 };

  const getBaseTrack = (id: any) => id ? id.split('-')[0] : '';

  // Preload video clips up to 2 seconds before they start.
  // Use strictly `<` for end duration to prevent exactly 1-frame overlaps when clips are joined back-to-back.
  const PRELOAD_SECONDS = 2.0;

  const activeClips = clips
    .filter((clip: any) => {
      if (clip.kind === 'audio') return false;
      const isVideo = clip.kind === 'video' || clip.kind === 'vfx';
      const startThreshold = isVideo ? clip.start - PRELOAD_SECONDS : clip.start;
      return displayTime >= startThreshold && displayTime < clip.start + clip.duration;
    })
    .sort((a: any, b: any) => (trackOrder[getBaseTrack(a.trackId)] ?? 0) - (trackOrder[getBaseTrack(b.trackId)] ?? 0));

  // Calculate total project duration from clips
  const totalDuration = clips.length
    ? Math.max(...clips.map((c: any) => c.start + c.duration))
    : 0;

  const parseAspectRatio = (ratioStr = '16:9') => {
    if (ratioStr === '9:16') return { w: 720, h: 1280 };
    if (ratioStr === '1:1') return { w: 1080, h: 1080 };
    if (ratioStr === '4:3') return { w: 1280, h: 960 };
    return { w: 1280, h: 720 };
  };

  const baseDim = parseAspectRatio(aspectRatio);
  const w = baseDim.w;
  const h = baseDim.h;

  const wrapperRef = useRef<any>(null);
  const [scale, setScale] = useState(1);

  // Use a ResizeObserver to perfectly scale the canvas to fit the available space
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) continue;

        const parentRatio = width / height;
        const targetRatio = w / h;

        if (parentRatio > targetRatio) {
          // Parent is wider, height is the constraint
          setScale(height / h);
        } else {
          // Parent is taller, width is the constraint
          setScale(width / w);
        }
      }
    });

    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [w, h]);

  return (
    <section className="ve-preview-section">
      <div 
        ref={wrapperRef} 
        className="ve-preview-wrapper-inner"
      >
        <div style={{ width: w * scale, height: h * scale, position: 'relative' }}>
          <div 
            className="ve-preview-canvas"
            style={{
              margin: 0,
              width: `${w}px`,
              height: `${h}px`,
              position: 'absolute',
              top: 0,
              left: 0,
              overflow: 'hidden',
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              flexShrink: 0
            }}
          >
            <div style={{ position: 'absolute', inset: 0 }}>
              {activeClips.length === 0 && (
                <div className="ve-preview-empty" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <Monitor size={40} strokeWidth={1.5} />
                  <strong>Preview</strong>
                  <span>Select or add a clip to preview it here</span>
                </div>
              )}

              {activeClips.map((clip: any) => (
                <VisualClipRenderer 
                  key={clip.id} 
                  clip={clip} 
                  currentTime={displayTime} 
                  isPlaying={isPlaying && !isHovering}
                  scale={scale}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {clips.filter( (c: any) => c.kind === 'audio').map( (clip: any) => (
        <AudioPlayer 
          key={clip.id} 
          clip={clip} 
          currentTime={currentTime} 
          isPlaying={isPlaying} 
        />
      ))}

      <div className="ve-preview-controls" style={{ position: 'relative' }}>
        <span className="ve-preview-time ve-preview-time-current" style={{ color: isHovering ? '#3b82f6' : '#000000', fontWeight: 'bold' }}>{formatTime(displayTime)}</span>
        <button type="button" onClick={() => setIsPlaying(!isPlaying)} aria-label={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
        </button>
        <span className="ve-preview-time ve-preview-time-total">{formatTime(totalDuration)}</span>

        <div className="ve-zoom-controls">
          <button 
            type="button"
            onClick={() => setZoom(zoom - 10)} 
            style={{ width: '32px', height: '32px', padding: 0 }}
          >
            <ZoomOut size={16}/>
          </button>
          <button 
            type="button"
            onClick={() => setZoom(zoom + 10)} 
            style={{ width: '32px', height: '32px', padding: 0 }}
          >
            <ZoomIn size={16}/>
          </button>
        </div>
      </div>
    </section>
  );
}



