import { useVideoEditorStore } from '../store/useVideoEditorStore';

export default function Playhead({ zoom, isMobile }: any) {
  const currentTime = useVideoEditorStore((s) => s.currentTime);
  
  return (
    <div
      className="ve-playhead"
      style={{ left: isMobile ? undefined : `${currentTime * zoom}px` }}
    />
  );
}
