import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Star, Trash2, TrendingUp } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatNumber } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const formatDateTime = (value?: string | number | Date | null) => {
  if (!value) return 'Unknown';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const normalizeType = (value?: string) => value || 'general';

const typeClass = (type?: string) => {
  const normalized = normalizeType(type).toLowerCase();
  if (['positive'].includes(normalized)) return 'good';
  if (['negative', 'bug'].includes(normalized)) return 'bad';
  if (['suggestion', 'feature', 'ui_ux'].includes(normalized)) return 'warn';
  return '';
};

const userLabel = (item: any) => item.email || item.name || 'Anonymous';

const RatingStars = ({ value = 0, label }: { value?: number; label?: string }) => {
  const rating = Number(value) || 0;
  const filledStars = Math.round(rating);

  return (
    <div className="admin-rating-stars" aria-label={label || `${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={15}
          className={star <= filledStars ? 'filled' : ''}
          aria-hidden="true"
        />
      ))}
    </div>
  );
};

const FeedbackPage = () => {
  const { token } = useAuth();
  const [feedback, setFeedback] = useState<any[]>([]);
  const [stats, setStats] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [typeFilter, setTypeFilter] = useState('all');

  const fetchReports = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const [fData, eData] = await Promise.all([
        adminApi('/feedback/all?limit=100', {
          method: 'GET',
          token,
        }),
        adminApi('/feedback/errors', {
          method: 'GET',
          token,
        }),
      ]);

      setFeedback(Array.isArray(fData?.feedback) ? fData.feedback : []);
      setStats(Array.isArray(fData?.stats) ? fData.stats : []);
      setErrors(Array.isArray(eData?.logs) ? eData.logs : []);
    } catch (err: unknown) {
      console.error('Feedback load error:', err);
      const anyErr = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      toast.error(
        anyErr?.response?.data?.message ||
        anyErr?.response?.data?.error ||
        anyErr?.message ||
        'Failed to load feedback'
      );

      setFeedback([]);
      setStats([]);
      setErrors([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchReports();
    }
  }, [token, fetchReports]);

  const availableTypes = useMemo(() => {
    const types = new Set(feedback.map((item) => normalizeType(item.feedback_type)));
    stats.forEach((item) => types.add(normalizeType(item.feedback_type)));
    return Array.from(types).sort();
  }, [feedback, stats]);

  const filteredFeedback = useMemo(() => {
    if (typeFilter === 'all') return feedback;
    return feedback.filter((item) => normalizeType(item.feedback_type) === typeFilter);
  }, [feedback, typeFilter]);

  const overall = useMemo(() => {
    const rated = feedback.filter((item) => Number(item.rating) > 0);
    const averageRating = rated.length
      ? rated.reduce((sum, item) => sum + Number(item.rating || 0), 0) / rated.length
      : 0;
    const suggestions = feedback.filter((item) => ['suggestion', 'feature', 'feature_request'].includes(normalizeType(item.feedback_type).toLowerCase())).length;
    const positive = feedback.filter((item) => normalizeType(item.feedback_type).toLowerCase() === 'positive').length;

    return { averageRating, suggestions, positive };
  }, [feedback]);

  const clearLogs = async () => {
    if (!token) return;

    try {
      await adminApi('/feedback/errors/clear', {
        method: 'DELETE',
        token,
      });

      setErrors([]);
      toast.success('Error logs cleared');
    } catch (err: unknown) {
      console.error('Clear logs error:', err);
      const anyErr = err as { response?: { data?: { message?: string; error?: string } }; message?: string };
      toast.error(
        anyErr?.response?.data?.message ||
        anyErr?.response?.data?.error ||
        anyErr?.message ||
        'Failed to clear error logs'
      );
    }
  };

  if (loading) {
    return <div className="admin-state"><RefreshCw className="animate-spin" /> Loading feedback...</div>;
  }

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Overall Feedback</h1>
          <p className="page-subtitle">User ratings, suggestions, comments, and platform error reports.</p>
        </div>
        <button className="admin-action-btn" type="button" onClick={fetchReports}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="admin-grid">
        <div className="admin-card admin-metric"><span>Total feedback</span><strong>{formatNumber(feedback.length)}</strong><small>Latest 100 entries</small></div>
        <div className="admin-card admin-metric">
          <span>Average rating</span>
          <strong>{overall.averageRating ? overall.averageRating.toFixed(1) : 'N/A'}</strong>
          <RatingStars value={overall.averageRating} label={`Average rating ${overall.averageRating.toFixed(1)} out of 5`} />
          <small>Rated responses</small>
        </div>
        <div className="admin-card admin-metric"><span>Feature ideas</span><strong>{formatNumber(overall.suggestions)}</strong><small>Suggestions and requests</small></div>
        <div className="admin-card admin-metric"><span>Error logs</span><strong>{formatNumber(errors.length)}</strong><small>Recent diagnostics</small></div>
      </div>

      <div className="admin-grid two">
        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Feedback Breakdown</h2><span>Counts and average rating by feedback type</span></div><TrendingUp size={18} /></div>
          <div className="admin-list">
            {stats.length === 0 && <span className="admin-muted">No feedback statistics yet.</span>}
            {stats.map((item) => (
              <div className="admin-row" key={normalizeType(item.feedback_type)}>
                <div>
                  <strong>{normalizeType(item.feedback_type)}</strong><br />
                  <span>{formatNumber(item.count)} submissions</span>
                </div>
                <span className={`admin-pill ${typeClass(item.feedback_type)}`}>
                  {Number(item.avg_rating) ? `${Number(item.avg_rating).toFixed(1)}/5` : 'No rating'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Sentiment Snapshot</h2><span>Quick signal from submitted feedback</span></div><Star size={18} /></div>
          <div className="admin-list">
            <div className="admin-row"><strong>Positive feedback</strong><span className="admin-pill good">{formatNumber(overall.positive)}</span></div>
            <div className="admin-row"><strong>Product ideas</strong><span className="admin-pill warn">{formatNumber(overall.suggestions)}</span></div>
            <div className="admin-row"><strong>Rated entries</strong><span>{formatNumber(feedback.filter((item) => Number(item.rating) > 0).length)}</span></div>
            <div className="admin-row"><strong>Unrated entries</strong><span>{formatNumber(feedback.filter((item) => !Number(item.rating)).length)}</span></div>
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-header">
          <div><h2>User Feedback</h2><span>Comments submitted from the client app</span></div>
          <select className="compact-select" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">All types</option>
            {availableTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Type</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredFeedback.map((item) => (
                <tr key={item.id}>
                  <td>{userLabel(item)}</td>
                  <td><span className={`admin-pill ${typeClass(item.feedback_type)}`}>{normalizeType(item.feedback_type)}</span></td>
                  <td>
                    {Number(item.rating) ? (
                      <div className="admin-rating-cell">
                        <RatingStars value={item.rating} label={`${item.rating} out of 5`} />
                        <span>{item.rating}/5</span>
                      </div>
                    ) : 'N/A'}
                  </td>
                  <td><strong>{item.comment || item.description || 'No comment'}</strong></td>
                  <td>{formatDateTime(item.created_at)}</td>
                </tr>
              ))}
              {filteredFeedback.length === 0 && (
                <tr><td colSpan={5}><span className="admin-muted">No feedback matches this filter.</span></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <div><h2>Platform Error Logs</h2><span>Recent logged failures from clients and server flows</span></div>
          <button className="admin-action-btn" type="button" onClick={clearLogs} disabled={errors.length === 0}>
            <Trash2 size={16} />
            Clear Logs
          </button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Message</th>
                <th>User</th>
                <th>Path</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {errors.map((item) => (
                <tr key={item.id}>
                  <td><span className="admin-pill bad">{item.error_type || 'Error'}</span></td>
                  <td><strong>{item.error_message || item.message || 'No details'}</strong></td>
                  <td>{item.user_id || 'N/A'}</td>
                  <td>{item.request_path || 'N/A'}</td>
                  <td>{formatDateTime(item.created_at)}</td>
                </tr>
              ))}
              {errors.length === 0 && (
                <tr><td colSpan={5}><span className="admin-muted">All systems operational. No errors logged.</span></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default FeedbackPage;