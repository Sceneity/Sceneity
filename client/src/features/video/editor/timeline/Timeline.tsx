import { useRef, useState, useEffect } from 'react';
import { Music, Shapes } from 'lucide-react';
import { TRACKS } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import Playhead from './Playhead';
import TimelineRuler from './TimelineRuler';
import TimelineTrack from './TimelineTrack';
import './Timeline.css';

export default function Timeline() {
  const timelineRef = useRef<any>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Mobile-specific state for center-playhead rolling timeline
  const [isMobile, setIsMobile] = useState(false);
  const [centerPadding, setCenterPadding] = useState(0);
  const expectedScrollLeft = useRef(0);

  const currentTime = useVideoEditorStore((s) => s.currentTime);
  const setCurrentTime = useVideoEditorStore((s) => s.setCurrentTime);
  const hoverTime = useVideoEditorStore((s) => s.hoverTime);
  const setHoverTime = useVideoEditorStore((s) => s.setHoverTime);

  const zoom = useVideoEditorStore((state) => state.zoom);

  const clips = useVideoEditorStore((state) => state.project?.clips || []);
  const isPlaying = useVideoEditorStore((s) => s.isPlaying);

  // Measure container for half-padding on mobile
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth <= 900;
      setIsMobile(mobile);
      if (mobile && timelineRef.current) {
        setCenterPadding(timelineRef.current.clientWidth / 2);
      } else {
        setCenterPadding(0);
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Auto-scroll timeline to keep playhead in view
  useEffect(() => {
    if (!timelineRef.current) return;
    
    if (isMobile) {
      const targetScroll = currentTime * zoom;
      if (Math.abs(timelineRef.current.scrollLeft - targetScroll) > 2) {
        expectedScrollLeft.current = targetScroll;
        timelineRef.current.scrollLeft = targetScroll;
      }
    } else {
      const el = timelineRef.current;
      const playheadX = currentTime * zoom;
      
      if (isPlaying) {
        // Auto-scroll while playing if playhead gets close to the right edge
        if (playheadX > el.scrollLeft + el.clientWidth - 50) {
          el.scrollLeft = playheadX - el.clientWidth + 50;
        } else if (playheadX < el.scrollLeft) {
          el.scrollLeft = playheadX - 50;
        }
      } else {
        // When paused (e.g. scrubbing or clicking), if playhead goes entirely out of view, center it
        if (playheadX > el.scrollLeft + el.clientWidth || playheadX < el.scrollLeft) {
          el.scrollLeft = Math.max(0, playheadX - el.clientWidth / 2);
        }
      }
    }
  }, [currentTime, zoom, isMobile, isPlaying]);

  // Sync currentTime from native scroll events on Mobile
  const handleScroll = () => {
    if (!isMobile || !timelineRef.current) return;
    
    // If the scroll position doesn't match our programmatic expectation,
    // it means the user natively scrolled/swiped the container.
    if (Math.abs(timelineRef.current.scrollLeft - expectedScrollLeft.current) > 2) {
      const time = timelineRef.current.scrollLeft / zoom;
      setCurrentTime(time);
      expectedScrollLeft.current = timelineRef.current.scrollLeft;
    }
  };

  const totalDuration = Math.max(
    30,
    clips.length ? Math.max(...clips.map((c: any) => c.start + c.duration)) + 10 : 30
  );

  const calculateTime = (clientX: any) => {
    const el = timelineRef.current;
    if (!el) return null;

    const rect = el.getBoundingClientRect();
    const padding = isMobile ? centerPadding : 16;
    
    const x = clientX - rect.left + el.scrollLeft - padding;
    return Math.max(0, Number((x / zoom).toFixed(2)));
  };

  const handlePointerDown = (e: any) => {
    if (e.target.closest('.ve-timeline-clip') || e.target.closest('.ve-timeline-action')) return;

    if (e.pointerType === 'touch' && !e.target.closest('.ve-timeline-ruler')) {
      return; // Allow native scrolling on touch devices
    }

    const time = calculateTime(e.clientX);
    if (time === null) return;

    setCurrentTime(time);
    setIsScrubbing(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: any) => {
    if (e.pointerType !== 'touch') {
      const time = calculateTime(e.clientX);
      if (time !== null) {
        setHoverTime(time);
      }
    }
    
    if (isScrubbing) {
      const time = calculateTime(e.clientX);
      if (time !== null) setCurrentTime(time);
    }
  };

  const handlePointerUp = (e: any) => {
    setIsScrubbing(false);

    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const clipTrackIds: string[] = [...new Set<string>(clips.map((c: any) => String(c.trackId || '')))];
  
  let visualTracks = [...TRACKS.filter((track) => track.id !== 'audio')];
  
  clipTrackIds.forEach(id => {
    if (id && !visualTracks.find(t => t.id === id) && !id.startsWith('audio')) {
      const baseId = id.split('-')[0];
      const baseTrack = TRACKS.find(t => t.id === baseId) || { label: 'Track', icon: 'Film', accepts: [] };
      const trackNumber = id.split('-')[1];
      visualTracks.push({
        id,
        label: `${baseTrack.label} ${trackNumber}`,
        icon: baseTrack.icon,
        accepts: baseTrack.accepts
      });
    }
  });
  
  // Sort tracks: text, then images, then videos. Higher numbers stay together.
  const getWeight = (id: any) => {
    if (id.startsWith('video')) return 10;
    if (id.startsWith('image')) return 20;
    if (id.startsWith('vfx')) return 30;
    if (id.startsWith('text')) return 40;
    return 100;
  };
  visualTracks.sort((a, b) => {
    const weightDiff = getWeight(a.id) - getWeight(b.id);
    if (weightDiff !== 0) return weightDiff;
    return a.id.localeCompare(b.id);
  });

  let audioTracks = [...TRACKS.filter((track) => track.id === 'audio')];
  clipTrackIds.forEach(id => {
    if (id && !audioTracks.find(t => t.id === id) && id.startsWith('audio-')) {
      const baseId = 'audio';
      const baseTrack = TRACKS.find(t => t.id === baseId) || { label: 'Audio', icon: 'Music', accepts: ['audio'] };
      const trackNumber = id.split('-')[1];
      audioTracks.push({
        id,
        label: `${baseTrack.label} ${trackNumber}`,
        icon: baseTrack.icon,
        accepts: baseTrack.accepts
      });
    }
  });
  audioTracks.sort((a, b) => a.id.localeCompare(b.id));

  return (
    <section className="ve-timeline-panel" style={{ position: 'relative' }}>
      <div
        className="ve-timeline-body"
        ref={timelineRef}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => setHoverTime(null)}
      >
        <div 
          className="ve-timeline-content" 
          style={{ 
            paddingLeft: isMobile ? `${centerPadding}px` : '16px',
            paddingRight: isMobile ? `${centerPadding}px` : '16px',
            minHeight: '100%', 
            minWidth: 'max-content' 
          }}
        >
          {/* Inner relative wrapper for absolute positioned elements to ignore padding */}
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <Playhead zoom={zoom} isMobile={isMobile} />
            
            <TimelineRuler zoom={zoom} duration={totalDuration} />

            {hoverTime !== null && !isMobile && (
              <div
                className="ve-hover-playhead"
                style={{ left: `${hoverTime * zoom}px` }}
              />
            )}

            <div className="ve-timeline-visual-group">
              {visualTracks.map((track) => (
                <TimelineTrack
                  key={track.id}
                  track={track}
                  zoom={zoom}
                />
              ))}
            </div>

            {audioTracks.length > 0 && (
              <div className="ve-timeline-audio-group">
                {audioTracks.map((track) => (
                  <TimelineTrack key={track.id} track={track} zoom={zoom} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
