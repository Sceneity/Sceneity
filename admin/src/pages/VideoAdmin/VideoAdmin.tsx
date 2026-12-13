import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Download,
  Pause,
  RefreshCw,
  Search,
  Video
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './VideoAdmin.css';

const parseMetadata = (metadata: unknown): Record<string, any> => {
  if (!metadata) return {};
  if (typeof metadata === 'object') return metadata as Record<string, any>;
  try {
    return JSON.parse(String(metadata));
  } catch {
    return {};
  }
};

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const normalizeStatus = (status: unknown) => String(status || 'pending').toLowerCase();

const VideoAdmin = () => {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchJobs = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError('');

      const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/jobs/video`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to fetch video jobs');
      setJobs(data.jobs || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load video jobs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (token) fetchJobs();
  }, [token]);

  const enrichedJobs = useMemo(() => jobs.map((job) => {
    const metadata = parseMetadata(job.metadata);
    const status = normalizeStatus(job.status || metadata.status);
    return {
      ...job,
      metadata,
      status,
      prompt: job.prompt || metadata.prompt || metadata.input || 'No prompt stored',
      progress: Number(job.progress ?? metadata.progress ?? (status === 'completed' || status === 'done' ? 100 : 0)),
      outputUrl: job.output_url || metadata.outputUrl || metadata.output_url || metadata.url
    };
  }), [jobs]);

  const filteredJobs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enrichedJobs.filter((job) => {
      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
      const matchesQuery = !query
        || job.email?.toLowerCase().includes(query)
        || job.prompt?.toLowerCase().includes(query)
        || job.id?.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [enrichedJobs, searchQuery, statusFilter]);

  const stats = useMemo(() => ({
    total: enrichedJobs.length,
    running: enrichedJobs.filter((job) => ['running', 'rendering', 'processing'].includes(job.status)).length,
    pending: enrichedJobs.filter((job) => job.status === 'pending').length,
    failed: enrichedJobs.filter((job) => job.status === 'failed').length
  }), [enrichedJobs]);

  if (loading) {
    return (
      <div className="video-admin-state">
        <RefreshCw className="animate-spin" size={24} />
        <span>Loading video jobs...</span>
      </div>
    );
  }

  return (
    <div className="video-admin-page">
      <div className="page-header video-admin-header">
        <div>
          <h1 className="page-title">Video Generation</h1>
        </div>
      </div>

      {error && (
        <div className="video-admin-error">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      <div className="video-stats-grid">
        <div className="video-stat"><span>Total jobs</span><strong>{stats.total.toLocaleString()}</strong></div>
        <div className="video-stat"><span>Running</span><strong>{stats.running.toLocaleString()}</strong></div>
        <div className="video-stat"><span>Pending</span><strong>{stats.pending.toLocaleString()}</strong></div>
        <div className="video-stat"><span>Failed</span><strong className="text-error">{stats.failed.toLocaleString()}</strong></div>
      </div>

      <div className="video-toolbar">
        <div className="video-search">
          <Search size={15} />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search job, prompt, or user"
          />
        </div>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All status</option>
          <option value="pending">Pending</option>
          <option value="running">Running</option>
          <option value="rendering">Rendering</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <div className="video-table-card">
        <table className="video-table">
          <thead>
            <tr>
              <th>Job</th>
              <th>User</th>
              <th>Prompt</th>
              <th>Progress</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredJobs.map((job) => (
              <tr key={job.id}>
                <td>
                  <div className="job-id">
                    <Video size={15} />
                    <span>{String(job.id).slice(0, 10)}</span>
                  </div>
                </td>
                <td>{job.email || 'Unknown user'}</td>
                <td className="truncate-cell">{job.prompt}</td>
                <td>
                  <div className="progress-wrap">
                    <div className="progress-track">
                      <span style={{ width: `${Math.min(100, Math.max(0, job.progress))}%` }} />
                    </div>
                    <small>{Math.min(100, Math.max(0, job.progress))}%</small>
                  </div>
                </td>
                <td>
                  <span className={`video-badge ${job.status}`}>{job.status}</span>
                </td>
                <td>{formatDate(job.created_at)}</td>
                <td>
                  <div className="video-actions">
                    <button className="action-btn" title="Pause job"><Pause size={14} /></button>
                    <button className="action-btn" title="Download output" disabled={!job.outputUrl}>
                      <Download size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredJobs.length === 0 && (
              <tr>
                <td className="empty-cell" colSpan={7}>
                  <Clock size={22} />
                  No video jobs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default VideoAdmin;
