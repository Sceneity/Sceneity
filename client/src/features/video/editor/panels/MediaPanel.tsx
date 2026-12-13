import { useState } from 'react';
import { FileAudio, FileImage, FileVideo, Loader2, Plus, Upload, Inbox, X, Trash2 } from 'lucide-react';
import { ACCEPTED_MEDIA_TYPES } from '../constants';
import { useVideoEditorStore } from '../store/useVideoEditorStore';
import './Panels.css';
import './MediaPanel.css';

const iconByKind = {
  video: FileVideo,
  image: FileImage,
  audio: FileAudio,
};

/**
 * Format file size to human-readable string.
 */
function formatSize(bytes: any) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * MediaPanel — Upload & browse media, drag cards to the timeline.
 */
export default function MediaPanel({ onClose }: any) {
  const media = useVideoEditorStore((state) => state.project.media);
  const isUploading = useVideoEditorStore((state) => state.isUploading);
  const uploadFiles = useVideoEditorStore((state) => state.uploadFiles);
  const addMediaToTimeline = useVideoEditorStore((state) => state.addMediaToTimeline);
  const deleteMedia = useVideoEditorStore((state) => state.deleteMedia);

  const [filter, setFilter] = useState('all');

  const onDrop = (event: any) => {
    event.preventDefault();
    uploadFiles(event.dataTransfer.files);
  };

  const filteredMedia = media.filter((item: any) => {
    if (filter === 'all') return true;
    return item.kind === filter;
  });

  return (
    <aside className="ve-generate-panel">
      <div className="ve-panel-header">
        <div>
          <h2>Media</h2>
        </div>
        {onClose && (
          <button className="ve-panel-close" onClick={onClose} aria-label="Close panel" type="button">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e4e4e7', marginBottom: '16px' }}>
        {['all', 'image', 'video', 'audio'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              flex: 1, padding: '12px 0', fontSize: '13px', fontWeight: 500,
              color: filter === f ? '#000' : '#71717a',
              borderBottom: filter === f ? '2px solid #000' : '2px solid transparent',
              background: 'none', borderTop: 'none', borderLeft: 'none', borderRight: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
            }}
          >
            {f === 'image' ? 'Images' : f === 'video' ? 'Videos' : f === 'audio' ? 'Audio' : 'All'}
          </button>
        ))}
      </div>

      {/* Media library list */}
      <div className="ve-media-list">
        {/* Upload box as first item */}
        <label 
          className="ve-upload-zone" 
          onDragOver={(event) => event.preventDefault()} 
          onDrop={onDrop}
        >
          {isUploading ? <Loader2 className="ve-spin" size={24} color="#9ca3af" /> : <Upload size={24} color="#9ca3af" />}
          <span style={{ fontSize: '11px', fontWeight: '500', color: '#6b7280', marginTop: '8px', textAlign: 'center' }}>
            {isUploading ? 'Uploading...' : 'Upload Media'}
          </span>
          <input
            type="file"
            multiple
            accept={ACCEPTED_MEDIA_TYPES.join(',')}
            onChange={(event) => {
              uploadFiles(event.target.files);
              event.target.value = ''; // Reset so the same file can be selected again
            }}
            style={{ display: 'none' }}
          />
        </label>

        {filteredMedia.length === 0 && (
          <div className="ve-empty-state" style={{ paddingTop: '20px', gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Inbox size={32} strokeWidth={1.5} color="#9ca3af" style={{ marginBottom: '8px' }} />
            <span style={{ color: '#6b7280' }}>No media uploaded yet</span>
          </div>
        )}
        {filteredMedia.map((item: any) => {
          const Icon = (iconByKind as Record<string, any>)[item.kind] || FileVideo;
          return (
            <div
              key={item.id}
              className="ve-media-card"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData('application/x-video-media-id', item.id);
              }}
              onClick={() => addMediaToTimeline(item)}
              title={`Click to add to timeline, or drag to a track`}
            >
              {/* Thumbnail */}
              <div className="ve-media-thumb">
                {item.kind === 'image' ? (
                  <img src={item.url} alt={item.name || 'Uploaded media asset'} loading="lazy" />
                ) : item.kind === 'video' ? (
                  <video src={item.url} preload="metadata" muted />
                ) : (
                  <Icon size={32} color="#818cf8" strokeWidth={1.5} />
                )}
                
                {/* Badge */}
                <div className="ve-media-badge">
                  {item.kind === 'video' && item.metadata?.duration ? `${item.metadata.duration.toFixed(1)}s` : item.kind}
                </div>
              </div>

              {/* Text Info */}
              <div className="ve-media-info">
                <strong>{item.originalName}</strong>
                <small>{item.size ? formatSize(item.size) : 'Unknown size'}</small>
              </div>

              {/* Actions */}
              <button
                type="button"
                className="ve-media-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMedia(item.id);
                }}
                title="Delete media"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
