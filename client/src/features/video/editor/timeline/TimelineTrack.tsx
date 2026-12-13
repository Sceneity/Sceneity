import { Plus } from 'lucide-react';
import TimelineClip from './TimelineClip';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Timeline.css';

const CONNECT_EPSILON = 0.001;

export default function TimelineTrack({ track, zoom }: any) {
  const clips = useVideoEditorStore((s) => s.project.clips);
  const media = useVideoEditorStore((s) => s.project.media);
  const selectedClipId = useVideoEditorStore((s) => s.selectedClipId);
  const addMediaToTimeline = useVideoEditorStore((s) => s.addMediaToTimeline);
  const selectClip = useVideoEditorStore((s) => s.selectClip);
  const setActiveTab = useVideoEditorStore((s) => s.setActiveTab);
  const setCurrentTime = useVideoEditorStore((s) => s.setCurrentTime);

  const trackClips = clips.filter((clip: any) => clip.trackId === track.id);
  const connectedClipPairs = [...trackClips]
    .sort((a, b) => a.start - b.start)
    .flatMap((clip, index, sorted) => {
      const nextClip = sorted[index + 1];
      if (!nextClip) return [];

      const clipEnd = clip.start + clip.duration;
      const isConnected = Math.abs(clipEnd - nextClip.start) <= CONNECT_EPSILON;
      const canAnimate = ['video', 'image'].includes(clip.kind) && ['video', 'image'].includes(nextClip.kind);

      return isConnected && canAnimate ? [{ leftClip: clip, rightClip: nextClip, time: nextClip.start }] : [];
    });

  const onDrop = (event: any) => {
    event.preventDefault();

    const mediaId = event.dataTransfer.getData('application/x-video-media-id');
    const item = media.find((asset: any) => asset.id === mediaId);

    if (item) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const dropTime = Math.max(0, Number((x / zoom).toFixed(2)));

      addMediaToTimeline(item, track.id, dropTime);
    }
  };

  if (trackClips.length === 0 && (track.id === 'image' || track.id === 'text')) {
    return null;
  }

  return (
    <div className={`ve-timeline-track ${track.id.split('-')[0]} ${track.id}`}>
      <div
        className="ve-track-lane"
        data-track-id={track.id}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        {trackClips.length === 0 && track.id === 'video' && (
          <div className="ve-track-empty-media">
            <Plus size={14} style={{ opacity: 0.7 }} />
            <span>Drag and drop media here</span>
          </div>
        )}

        {trackClips.length === 0 && track.id === 'audio' && (
          <span className="ve-track-empty ve-track-empty-audio">
            Drop audio here
          </span>
        )}

        {trackClips.map((clip: any) => (
          <TimelineClip
            key={clip.id}
            clip={clip}
            isSelected={selectedClipId === clip.id}
          />
        ))}

        {connectedClipPairs.map(({ leftClip, rightClip, time }) => (
          <button
            key={`${leftClip.id}-${rightClip.id}`}
            type="button"
            className="ve-timeline-transition-box"
            style={{ left: `${Math.round(time * zoom)}px` }}
            title="Add animation between clips"
            onClick={(event) => {
              event.stopPropagation();
              selectClip(rightClip.id);
              setCurrentTime(time);
              setActiveTab('animation');
            }}
          >
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}
