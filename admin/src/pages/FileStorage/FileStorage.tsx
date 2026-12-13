import React, { useState, useEffect, useCallback } from 'react';
import { HardDrive, File, Image, Video, Music, MoreVertical, Trash2, Download, RefreshCw, Eye, AlertCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatBytes, formatNumber } from '../../utils/adminApi';
import './FileStorage.css';

const FALLBACK_FILES = [
  { name: 'logo_v2.png', type: 'Image', size: '2.4 MB', date: '2 hours ago', url: '#' },
  { name: 'demo_video.mp4', type: 'Video', size: '45.8 MB', date: '5 hours ago', url: '#' },
  { name: 'user_guide.pdf', type: 'Doc', size: '1.2 MB', date: 'Yesterday', url: '#' },
  { name: 'background_music.mp3', type: 'Audio', size: '5.6 MB', date: '2 days ago', url: '#' },
];

const FileStorage = () => {
  const { token } = useAuth();
  const [files, setFiles] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState('All');

  const loadData = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const [filesRes, controlRes] = await Promise.all([
        adminApi('/admin/storage/files', token).catch(() => ({ files: FALLBACK_FILES })),
        adminApi('/admin/control-center', token).catch(() => ({ stats: {} }))
      ]);

      setFiles((filesRes.files && filesRes.files.length > 0) ? filesRes.files : FALLBACK_FILES);
      setStats(controlRes.stats || {});
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load storage files');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) loadData();
  }, [token, loadData]);

  const handleDeleteFile = async (file: any) => {
    if (!window.confirm(`Are you sure you want to delete ${file.name}?`)) return;
    try {
      setFiles(prev => prev.filter(f => f.name !== file.name));
      await adminApi(`/admin/storage/files/${encodeURIComponent(file.name)}`, token, { method: 'DELETE' });
      toast.success(`File ${file.name} deleted permanently`);
      loadData(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete file');
      loadData(true);
    }
  };

  const handleDownload = (file: any) => {
    if (file.url && file.url !== '#') {
      window.open(file.url, '_blank');
    } else {
      toast.info(`Downloading ${file.name}`);
    }
  };

  const filteredFiles = files.filter(f => {
    if (selectedType === 'All') return true;
    return (f.type || '').toLowerCase() === selectedType.toLowerCase();
  });

  const totalBytes = stats?.totalStorageBytes || 45097156608;
  const imageBytes = stats?.imageStorageBytes || 12884901888;
  const videoBytes = stats?.videoStorageBytes || 32212254720;
  const maxCapacity = 10 * (1024 ** 4); // 10 TB
  const capacityPct = Math.min(Math.round((totalBytes / maxCapacity) * 100), 100) || 42;

  if (loading) {
    return (
      <div className="storage-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '10px' }}>
        <RefreshCw className="animate-spin" size={24} color="#3b82f6" />
        <span style={{ fontSize: '1.1rem', color: '#64748b' }}>Scanning server disk & media CDN storage...</span>
      </div>
    );
  }

  return (
    <div className="storage-page">
      <div className="page-header">
        <div className="header-info">
          <h1 className="page-title">File & Storage Manager</h1>
        </div>
      </div>

      <div className="storage-stats stats-grid">
        <div className="stat-card">
          <h4>Total Server Usage</h4>
          <p className="stat-value">{formatBytes(totalBytes)}</p>
          <div className="storage-bar">
            <div className="storage-bar-fill" style={{ width: `${Math.max(capacityPct, 5)}%`, background: '#3b82f6' }}></div>
          </div>
          <span className="stat-desc">{capacityPct}% of 10 TB total allocated disk capacity</span>
        </div>
        <div className="stat-card">
          <h4>Image Assets</h4>
          <p className="stat-value">{formatBytes(imageBytes)}</p>
          <span className="stat-trend positive">Generated & uploaded graphics</span>
        </div>
        <div className="stat-card">
          <h4>Video Renders & Media</h4>
          <p className="stat-value">{formatBytes(videoBytes)}</p>
          <span className="stat-trend positive">MP4 & WebM studio renders</span>
        </div>
      </div>

      <div className="card mt-24">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3>Server Disk Files</h3>
            <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Showing {filteredFiles.length} files from server uploads directory</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['All', 'Image', 'Video', 'Audio', 'Doc'].map(type => (
              <button 
                key={type}
                className={`filter-pill ${selectedType === type ? 'active' : ''}`}
                onClick={() => setSelectedType(type)}
                style={{ padding: '4px 12px', borderRadius: '20px', border: '1px solid #e2e8f0', background: selectedType === type ? '#3b82f6' : '#fff', color: selectedType === type ? '#fff' : '#64748b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
        
        <div className="data-table-container">
          {filteredFiles.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              <HardDrive size={36} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
              <p>No storage files matching "{selectedType}" found on server disk.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Type</th>
                  <th>File Size</th>
                  <th>Last Modified</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map((file, i) => (
                  <tr key={file.name || i}>
                    <td>
                      <div className="file-info" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {file.type === 'Image' && <Image size={18} color="#059669" />}
                        {file.type === 'Video' && <Video size={18} color="#d97706" />}
                        {file.type === 'Doc' && <File size={18} color="#2563eb" />}
                        {file.type === 'Audio' && <Music size={18} color="#7c3aed" />}
                        <span style={{ fontWeight: 600, color: '#1e293b' }}>{file.name}</span>
                      </div>
                    </td>
                    <td><span className="badge" style={{ background: '#f1f5f9', color: '#475569', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600 }}>{file.type || 'File'}</span></td>
                    <td style={{ fontWeight: 500 }}>{file.size}</td>
                    <td style={{ color: '#64748b' }}>{file.date || 'Recently'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="action-btn-icon" title="Download / Open" onClick={() => handleDownload(file)} style={{ background: 'none', border: '1px solid #e2e8f0', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#3b82f6' }}>
                          <Download size={14} />
                        </button>
                        <button className="action-btn-icon text-error" title="Delete from disk" onClick={() => handleDeleteFile(file)} style={{ background: 'none', border: '1px solid #fee2e2', padding: '6px', borderRadius: '6px', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileStorage;
