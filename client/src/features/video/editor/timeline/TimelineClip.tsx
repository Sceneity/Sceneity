import { useEffect, useMemo, useRef, useState } from 'react';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import { Lock, EyeOff, Copy, Scissors, Trash2, Eye, Unlock, Volume2, VolumeX, ArrowRightLeft } from 'lucide-react';
import WaveSurfer from 'wavesurfer.js';
import './TimelineClip.css';

export default function TimelineClip({ clip, isSelected }: any) {
  const dragRef = useRef<any>(null);
  const waveformRef = useRef<any>(null);
  const waveSurferRef = useRef<any>(null);
  const [frames, setFrames] = useState<any[]>([]);
  const [contextMenu, setContextMenu] = useState<any>(null);
  const [dragDeltaY, setDragDeltaY] = useState(0);

  const selectClip = useVideoEditorStore((s) => s.selectClip);
  const updateClip = useVideoEditorStore((s) => s.updateClip);
  const setCurrentTime = useVideoEditorStore((s) => s.setCurrentTime);
  const zoom = useVideoEditorStore((s) => s.zoom);
  const safeZoom = Math.max(Number(zoom) || 1, 1);
  const media = useVideoEditorStore((s) =>
    s.project?.media?.find((item: any) => item.id === clip.mediaId)
  );

  const clipWidth = Math.max(48, (Number(clip.duration) || 1) * safeZoom);
  const frameCount = useMemo(() => {
    if (clip.kind !== 'video' && clip.kind !== 'image') return 0;
    return Math.max(1, Math.min(12, Math.floor(clipWidth / 88)));
  }, [clip.kind, clipWidth]);

  const sourceUrl = clip.url || media?.url || media?.serverUrl || '';

  const hasAudio = clip.kind === 'audio' || (clip.kind === 'video' && media?.metadata?.hasAudio !== false);

  useEffect(() => {
    let cancelled = false;

    if (clip.kind === 'audio' && sourceUrl && waveformRef.current) {
      waveSurferRef.current = WaveSurfer.create({
        container: waveformRef.current,
        waveColor: clip.kind === 'audio' ? '#b45309' : 'rgba(255, 255, 255, 0.8)',
        progressColor: 'transparent', // We don't want the timeline clip to look "played", just the static waveform
        height: 54, // Fixed height to prevent 0-height bug with absolute positioning
        normalize: true,
        interact: false,
        cursorWidth: 0,
      });
      
      // Handle relative URLs if necessary
      let fetchUrl = sourceUrl;
      if (sourceUrl.startsWith('/uploads/')) {
        fetchUrl = `http://localhost:8000${sourceUrl}`;
      }
      
      waveSurferRef.current.load(fetchUrl).catch((err: any) => {
        if (err.name !== 'AbortError') {
          console.error('WaveSurfer load error:', err);
        }
      });

      return () => {
        if (waveSurferRef.current) {
          waveSurferRef.current.destroy();
          waveSurferRef.current = null;
        }
      };
    }

    if (clip.kind === 'image') {
      setFrames(sourceUrl ? Array.from({ length: frameCount }, () => sourceUrl) : []);
      return () => {
        cancelled = true;
      };
    }

    if (clip.kind !== 'video' || !sourceUrl || frameCount === 0) {
      setFrames([]);
      return () => {
        cancelled = true;
      };
    }

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';
    video.src = sourceUrl;

    const cleanup = () => {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore cleanup errors from already-detached media elements.
      }
    };

    const waitForEvent = (eventName: any) => new Promise<void>((resolve, reject) => {
      const onSuccess = () => {
        video.removeEventListener(eventName, onSuccess);
        video.removeEventListener('error', onError);
        resolve();
      };
      const onError = () => {
        video.removeEventListener(eventName, onSuccess);
        video.removeEventListener('error', onError);
        reject(new Error('Unable to read video frame.'));
      };

      video.addEventListener(eventName, onSuccess, { once: true });
      video.addEventListener('error', onError, { once: true });
    });

    const captureFrames = async () => {
      try {
        if (video.readyState < 1) {
          await waitForEvent('loadedmetadata');
        }
        if (cancelled) return;

        const canvas = document.createElement('canvas');
        canvas.width = 160;
        canvas.height = 90;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const duration = Number.isFinite(video.duration) && video.duration > 0
          ? video.duration
          : clip.duration || 1;
        const maxTime = Math.max(0.1, Math.min(duration, clip.duration || duration));
        const nextFrames = [];

        for (let index = 0; index < frameCount; index += 1) {
          try {
            const ratio = frameCount === 1 ? 0.5 : index / (frameCount - 1);
            video.currentTime = Math.min(maxTime - 0.1, Math.max(0.1, ratio * maxTime));
            
            if (video.seeking) {
              await waitForEvent('seeked');
            } else if (video.readyState < 2) {
               // Sometimes readyState is not enough to draw, but usually seeked handles it.
               await waitForEvent('seeked').catch(() => {});
            }
            
            if (cancelled) return;

            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            nextFrames.push(canvas.toDataURL('image/jpeg', 0.72));
          } catch (frameErr) {
            console.warn('Failed to generate a thumbnail frame:', frameErr);
            if (nextFrames.length > 0) {
              nextFrames.push(nextFrames[nextFrames.length - 1]);
            }
          }
        }

        if (!cancelled) setFrames(nextFrames);
      } catch (err) {
        console.warn('Failed to generate thumbnails:', err);
        if (!cancelled) setFrames([]);
      } finally {
        cleanup();
      }
    };

    captureFrames();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [clip.duration, clip.kind, frameCount, sourceUrl, hasAudio]);

  const beginDrag = (event: any, mode: any) => {
    event.preventDefault();
    event.stopPropagation();
    
    if (clip.locked) {
      selectClip(clip.id);
      return;
    }

    selectClip(clip.id);

    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      mode,
      originalStart: clip.start,
      originalDuration: clip.duration,
    };

    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch (e) {
      void e;
    }
  };

  const onPointerMove = (event: any) => {
    if (!dragRef.current) return;

    const deltaX = event.clientX - dragRef.current.startX;
    const deltaSeconds = deltaX / safeZoom;

    let maxDuration = Infinity;
    const allClips = useVideoEditorStore.getState().project?.clips || [];
    const latestClip = allClips.find( (c: any) => c.id === clip.id) || clip;
    
    if (latestClip.kind === 'video' || latestClip.kind === 'audio') {
      const media = useVideoEditorStore.getState().project?.media?.find(
        (m: any) => m.id === latestClip.mediaId
      );
      const mediaDuration = Number(media?.metadata?.duration);
      if (Number.isFinite(mediaDuration) && mediaDuration > 0) {
        maxDuration = mediaDuration;
      }
    }

    // Get snapping points from other clips and playhead
    const playheadTime = useVideoEditorStore.getState().currentTime;
    const snapPoints = new Set([0, playheadTime]); // Always snap to 0 and playhead
    allClips.forEach( (c: any) => {
      if (c.id !== clip.id) {
        snapPoints.add(c.start);
        snapPoints.add(c.start + c.duration);
      }
    });

    const SNAP_THRESHOLD_SEC = 12 / safeZoom; // ~12 pixels snap distance

    const applySnapping = (time: any) => {
      let closestSnap = time;
      let minDiff = SNAP_THRESHOLD_SEC;
      snapPoints.forEach(snap => {
        const diff = Math.abs(time - snap);
        if (diff < minDiff) {
          minDiff = diff;
          closestSnap = snap;
        }
      });
      return closestSnap;
    };

    const sameTrackClips = allClips.filter( (c: any) => c.trackId === clip.trackId && c.id !== clip.id);

    if (dragRef.current.mode === 'resize-right') {
      let targetDuration = Math.max(0.5, Math.min(dragRef.current.originalDuration + deltaSeconds, maxDuration));
      let targetEndTime = dragRef.current.originalStart + targetDuration;
      
      const rightClips = sameTrackClips.filter( (c: any) => c.start >= dragRef.current.originalStart + dragRef.current.originalDuration - 0.01);
      if (rightClips.length > 0) {
        const minRightStart = Math.min(...rightClips.map( (c: any) => c.start));
        if (targetEndTime > minRightStart) {
          targetEndTime = minRightStart;
        }
      }

      const snappedEndTime = applySnapping(targetEndTime);
      const finalEndTime = (rightClips.length > 0 && snappedEndTime > Math.min(...rightClips.map( (c: any) => c.start))) 
        ? Math.min(...rightClips.map( (c: any) => c.start)) 
        : snappedEndTime;
      
      const newDuration = Math.max(0.5, finalEndTime - dragRef.current.originalStart);
      const finalDuration = Number(newDuration.toFixed(2));
      
      updateClip(latestClip.id, { duration: finalDuration });
      return;
    }

    if (dragRef.current.mode === 'resize-left') {
      let targetStart = dragRef.current.originalStart + deltaSeconds;
      
      const leftClips = sameTrackClips.filter( (c: any) => c.start + c.duration <= dragRef.current.originalStart + 0.01);
      if (leftClips.length > 0) {
        const maxLeftEnd = Math.max(...leftClips.map( (c: any) => c.start + c.duration));
        if (targetStart < maxLeftEnd) {
          targetStart = maxLeftEnd;
        }
      }

      const snappedStart = Math.max(0, applySnapping(targetStart));
      const finalStart = (leftClips.length > 0 && snappedStart < Math.max(...leftClips.map( (c: any) => c.start + c.duration)))
        ? Math.max(...leftClips.map( (c: any) => c.start + c.duration))
        : snappedStart;
      
      const startDiff = finalStart - dragRef.current.originalStart;
      const newDuration = Math.max(0.5, Math.min(dragRef.current.originalDuration - startDiff, maxDuration));
      
      const calculatedStart = dragRef.current.originalStart + (dragRef.current.originalDuration - newDuration);
      
      updateClip(clip.id, {
        start: Number(calculatedStart.toFixed(2)),
        duration: Number(newDuration.toFixed(2)),
      });
      return;
    }

    // Moving clip
    const targetStart = dragRef.current.originalStart + deltaSeconds;
    const targetEnd = targetStart + dragRef.current.originalDuration;
    
    setDragDeltaY(event.clientY - dragRef.current.startY);
    
    // Check snapping for both edges
    let snappedStart = targetStart;
    let minDiff = SNAP_THRESHOLD_SEC;
    
    snapPoints.forEach(snap => {
      // Check left edge
      const leftDiff = Math.abs(targetStart - snap);
      if (leftDiff < minDiff) {
        minDiff = leftDiff;
        snappedStart = snap;
      }
      
      // Check right edge
      const rightDiff = Math.abs(targetEnd - snap);
      if (rightDiff < minDiff) {
        minDiff = rightDiff;
        snappedStart = snap - dragRef.current.originalDuration;
      }
    });
    
    snappedStart = Math.max(0, snappedStart);
    
    updateClip(clip.id, { start: Number(snappedStart.toFixed(2)) });
  };

  const endDrag = (event: any) => {
    if (!dragRef.current) return;
    const mode = dragRef.current.mode;
    dragRef.current = null;

    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch (e) {
      void e;
    }

    let trackToCheck = clip.trackId;

    if (dragDeltaY !== 0) {
      const clipElem = event.currentTarget;
      clipElem.style.visibility = 'hidden';
      const dropTarget = document.elementFromPoint(event.clientX, event.clientY);
      clipElem.style.visibility = '';
      
      if (dropTarget) {
        const trackElem = dropTarget instanceof Element ? dropTarget.closest('.ve-track-lane') : null;
        if (trackElem) {
          const newTrackId = trackElem.getAttribute('data-track-id');
          if (newTrackId) {
            trackToCheck = newTrackId;
          }
        }
      }
    }

    const allClips = useVideoEditorStore.getState().project?.clips || [];
    const latestClip = allClips.find( (c: any) => c.id === clip.id) || clip;
    const margin = 0.01;
    
    if (mode === 'move') {
      const hasOverlap = (tId: any) => allClips.some( (c: any) => c.id !== clip.id && c.trackId === tId && (
        latestClip.start + margin < c.start + c.duration && latestClip.start + latestClip.duration - margin > c.start
      ));

      let finalTrackId = trackToCheck;
      if (hasOverlap(finalTrackId)) {
        const baseId = finalTrackId.split('-')[0];
        let suffix = 2;
        while (hasOverlap(`${baseId}-${suffix}`)) {
          suffix++;
        }
        finalTrackId = `${baseId}-${suffix}`;
      }

      if (finalTrackId !== clip.trackId) {
        updateClip(clip.id, { trackId: finalTrackId });
      }
    }

    setDragDeltaY(0);
  };

  const handleContextMenu = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    selectClip(clip.id);
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleAction = (e: any, action: any) => {
    e.stopPropagation();
    setContextMenu(null);
    const store = useVideoEditorStore.getState();
    if (action === 'duplicate') store.duplicateClip?.(clip.id);
    if (action === 'split') store.splitClip?.(clip.id);
    if (action === 'lock') store.toggleLock?.(clip.id);
    if (action === 'hide') store.toggleHide?.(clip.id);
    if (action === 'delete') store.deleteClip?.(clip.id);
    if (action === 'rippleDelete') store.rippleDeleteClip?.(clip.id);
    if (action === 'transition') store.setActiveTab?.('transitions');
  };

  // Close context menu if clicked outside
  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    if (contextMenu) window.addEventListener('pointerdown', closeMenu);
    return () => window.removeEventListener('pointerdown', closeMenu);
  }, [contextMenu]);

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        className={`ve-timeline-clip ${isSelected ? 'selected' : ''} ${clip.kind}`}
        style={{
          left: `${(Number(clip.start) || 0) * safeZoom}px`,
          width: `${clipWidth}px`,
          opacity: clip.hidden ? 0.4 : 1,
          border: clip.locked ? '1px dashed #666' : undefined,
          transform: dragDeltaY ? `translateY(${dragDeltaY}px)` : 'none',
          zIndex: dragDeltaY ? 9999 : (isSelected ? 10 : 1),
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const clickXWithinClip = e.clientX - rect.left;
          const clickTime = (Number(clip.start) || 0) + (clickXWithinClip / safeZoom);
          setCurrentTime(Math.max(0, Number(clickTime.toFixed(2))));
        }}
        onClick={(e) => {
          e.stopPropagation();
          selectClip(clip.id);
        }}
        onPointerDown={(e) => beginDrag(e, 'move')}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={handleContextMenu}
      >
        <span
          className="ve-clip-resize-left"
          onPointerDown={(e) => beginDrag(e, 'resize-left')}
          aria-hidden="true"
        />

        {(clip.kind === 'video' || clip.kind === 'image') && (
          <span className="ve-clip-filmstrip" aria-hidden="true">
            {frames.length > 0
              ? frames.map((frame, index) => (
                  <img key={`${clip.id}-${index}`} src={frame} alt="" />
                ))
              : Array.from({ length: frameCount || 1 }, (_item, index) => (
                  <span key={`${clip.id}-placeholder-${index}`} className="ve-clip-frame-placeholder" />
                ))}
          </span>
        )}

        {clip.kind === 'audio' && (
          <div 
            ref={waveformRef} 
            className="ve-clip-waveform"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: clip.kind === 'audio' ? 0.6 : 0.4, zIndex: 1, pointerEvents: 'none' }} 
            aria-hidden="true"
          />
        )}

        <div style={{ position: 'absolute', top: '2px', left: '6px', display: 'flex', alignItems: 'center', gap: '4px', zIndex: 2, pointerEvents: 'none' }}>
          {clip.locked && <Lock size={12} />}
          {clip.hidden && <EyeOff size={12} />}
          <span className="ve-clip-title" style={{ position: 'relative', left: 0, paddingLeft: 0, textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>{clip.name}</span>
        </div>

        {(clip.kind === 'audio' || (clip.kind === 'video' && media?.metadata?.hasAudio !== false)) && (
          <button
            type="button"
            className={`ve-clip-mute-btn ${clip.muted ? 'muted' : ''}`}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              updateClip(clip.id, { muted: !clip.muted });
            }}
            title={clip.muted ? "Unmute" : "Mute"}
          >
            {clip.muted ? <VolumeX size={12} strokeWidth={2.5} /> : <Volume2 size={12} strokeWidth={2.5} />}
          </button>
        )}

        {/* Transition indicator */}
        {clip.transition && (
          <div
            className="ve-clip-transition-badge"
            title={`Transition: ${clip.transition.type} (${clip.transition.duration || 0.5}s)`}
            style={{
              position: 'absolute',
              left: '-6px',
              top: '50%',
              transform: 'translateY(-50%) rotate(45deg)',
              width: '12px',
              height: '12px',
              background: '#6366f1',
              border: '2px solid #1c1c1e',
              borderRadius: '2px',
              zIndex: 20,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Keyframe diamond markers */}
        {clip.keyframes && clip.keyframes.length > 0 && (() => {
          const uniqueTimes = [...new Set(clip.keyframes.map( (k: any) => k.time))];
          const pxPerSec = safeZoom;
          return uniqueTimes.map((t: any) => (
            <div
              key={`kf-${t}`}
              title={`Keyframe at ${t.toFixed(2)}s`}
              style={{
                position: 'absolute',
                left: `${t * pxPerSec - 4}px`,
                bottom: '2px',
                width: '8px',
                height: '8px',
                background: '#f59e0b',
                transform: 'rotate(45deg)',
                borderRadius: '1px',
                zIndex: 15,
                pointerEvents: 'none',
                opacity: 0.9,
              }}
            />
          ));
        })()}

        {/* Speed badge */}
        {clip.speedCurve && clip.speedCurve.speed !== 1 && clip.speedCurve.mode === 'constant' && (
          <div
            style={{
              position: 'absolute',
              top: '2px',
              right: '28px',
              background: '#8b5cf6',
              color: '#fff',
              fontSize: '9px',
              fontWeight: 700,
              padding: '1px 4px',
              borderRadius: '3px',
              zIndex: 15,
              pointerEvents: 'none',
            }}
          >
            {clip.speedCurve.speed}x
          </div>
        )}

        <span
          className="ve-clip-resize"
          onPointerDown={(e) => beginDrag(e, 'resize-right')}
          aria-hidden="true"
        />
      </div>

      {contextMenu && (
        <div 
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: '#1c1c1e',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            zIndex: 9999,
            padding: '4px',
            display: 'flex',
            flexDirection: 'column',
            minWidth: '160px'
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button className="ve-ctx-btn" type="button" onClick={(e) => handleAction(e, 'split')}>
            <Scissors size={14} /> Split at Playhead
          </button>
          <button className="ve-ctx-btn" type="button" onClick={(e) => handleAction(e, 'duplicate')}>
            <Copy size={14} /> Duplicate
          </button>
          <button className="ve-ctx-btn" type="button" onClick={(e) => handleAction(e, 'lock')}>
            {clip.locked ? <Unlock size={14} /> : <Lock size={14} />} {clip.locked ? 'Unlock' : 'Lock'}
          </button>
          <button className="ve-ctx-btn" type="button" onClick={(e) => handleAction(e, 'hide')}>
            {clip.hidden ? <Eye size={14} /> : <EyeOff size={14} />} {clip.hidden ? 'Show' : 'Hide'}
          </button>
          {(clip.kind === 'video' || clip.kind === 'image') && (
            <button className="ve-ctx-btn" type="button" onClick={(e) => handleAction(e, 'transition')}>
              <ArrowRightLeft size={14} /> Add Transition
            </button>
          )}
          <div style={{ height: '1px', background: 'rgba(255,255,255,0.1)', margin: '4px 0' }} />
          <button className="ve-ctx-btn ve-danger" type="button" onClick={(e) => handleAction(e, 'delete')}>
            <Trash2 size={14} /> Delete
          </button>
          <button className="ve-ctx-btn ve-danger" type="button" onClick={(e) => handleAction(e, 'rippleDelete')} title="Delete clip and shift all subsequent clips left">
            <Trash2 size={14} /> Ripple Delete
          </button>
        </div>
      )}
    </>
  );
}
