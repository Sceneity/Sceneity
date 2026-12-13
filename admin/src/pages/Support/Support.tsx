import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Bug, Lightbulb, LifeBuoy, MessageSquare, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatNumber } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'Unknown';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const userLabel = (item: any) => item.email || item.name || 'Unknown user';

const statusClass = (status?: string) => {
  const normalized = (status || 'open').toLowerCase();
  if (['resolved', 'closed'].includes(normalized)) return 'good';
  if (['in_review', 'in progress', 'pending'].includes(normalized)) return 'warn';
  return '';
};

const priorityClass = (priority?: string) => {
  const normalized = (priority || '').toLowerCase();
  if (['critical', 'high'].includes(normalized)) return 'bad';
  if (normalized === 'medium') return 'warn';
  return '';
};

const EmptyRow = ({ text }: { text: string }) => <span className="admin-muted">{text}</span>;

const Support = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(Boolean(token));

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await adminApi('/admin/support/center', { token });

      setData({
        submissions: Array.isArray(response?.submissions) ? response.submissions : [],
        tickets: Array.isArray(response?.tickets) ? response.tickets : [],
        problemReports: Array.isArray(response?.problemReports) ? response.problemReports : [],
        feedback: Array.isArray(response?.feedback) ? response.feedback : [],
        featureRequests: Array.isArray(response?.featureRequests) ? response.featureRequests : [],
        errorLogs: Array.isArray(response?.errorLogs) ? response.errorLogs : [],
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load support center');
      setData({
        submissions: [],
        tickets: [],
        problemReports: [],
        feedback: [],
        featureRequests: [],
        errorLogs: [],
      });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      load();
    }
  }, [token, load]);

  const submissions = useMemo(() => Array.isArray(data?.submissions) ? data.submissions : [], [data]);
  const tickets = Array.isArray(data?.tickets) ? data.tickets : [];
  const problems = Array.isArray(data?.problemReports) ? data.problemReports : [];
  const feedback = Array.isArray(data?.feedback) ? data.feedback : [];
  const featureRequests = Array.isArray(data?.featureRequests) ? data.featureRequests : [];
  const errorLogs = Array.isArray(data?.errorLogs) ? data.errorLogs : [];

  if (loading) {
    return <div className="admin-state"><RefreshCw className="animate-spin" /> Loading support center...</div>;
  }

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Support Center</h1>
        </div>
        <button className="admin-action-btn" onClick={load} type="button">
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="admin-grid">
        <div className="admin-card admin-metric"><span>All submissions</span><strong>{formatNumber(submissions.length)}</strong><small>Help, problems, and feedback</small></div>
        <div className="admin-card admin-metric"><span>Support tickets</span><strong>{formatNumber(tickets.length)}</strong><small>Messages from Help page</small></div>
        <div className="admin-card admin-metric"><span>Problem reports</span><strong>{formatNumber(problems.length)}</strong><small>User-reported issues</small></div>
        <div className="admin-card admin-metric"><span>Feedback</span><strong>{formatNumber(feedback.length)}</strong><small>Ratings and suggestions</small></div>
      </div>

      <section className="admin-card">
        <div className="admin-card-header"><div><h2>Recent Help Page Submissions</h2><span>Latest support tickets, problems, and feedback from the client Help page</span></div><LifeBuoy size={18} /></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Title</th>
                <th>User</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {submissions.slice(0, 25).map((item: any) => (
                <tr key={`${item.type}-${item.id}`}>
                  <td><span className="admin-pill">{item.type}</span></td>
                  <td><strong>{item.title || item.feedback_type || 'Untitled'}</strong><br /><span className="admin-muted">{item.description || 'No details'}</span></td>
                  <td>{userLabel(item)}</td>
                  <td><span className={`admin-pill ${statusClass(item.status)}`}>{item.status || 'open'}</span></td>
                  <td>{formatDate(item.created_at)}</td>
                </tr>
              ))}
              {submissions.length === 0 && (
                <tr><td colSpan={5}><EmptyRow text="No Help page submissions yet." /></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="admin-grid two">
        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Support Tickets</h2><span>Direct help requests</span></div><MessageSquare size={18} /></div>
          <div className="admin-list">
            {tickets.slice(0, 8).map((item: any) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.title || 'Support request'}</strong><br /><span>{item.description || 'No message'} - {userLabel(item)}</span></div>
                <span className={`admin-pill ${statusClass(item.status)}`}>{item.status || 'open'}</span>
              </div>
            ))}
            {tickets.length === 0 && <EmptyRow text="No support tickets submitted." />}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Problem Reports</h2><span>Client-reported issues</span></div><Bug size={18} /></div>
          <div className="admin-list">
            {problems.slice(0, 8).map((item: any) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.title || item.category || 'Problem report'}</strong><br /><span>{item.description || 'No details'} - {userLabel(item)}</span></div>
                <span className={`admin-pill ${priorityClass(item.priority)}`}>{item.priority || 'Medium'}</span>
              </div>
            ))}
            {problems.length === 0 && <EmptyRow text="No problem reports submitted." />}
          </div>
        </section>
      </div>

      <div className="admin-grid two">
        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Feature Requests</h2><span>Product feedback queue</span></div><Lightbulb size={18} /></div>
          <div className="admin-list">
            {featureRequests.slice(0, 8).map((item: any) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{userLabel(item)}</strong><br /><span>{item.description || 'No request text'}</span></div>
                <span>{formatDate(item.created_at)}</span>
              </div>
            ))}
            {featureRequests.length === 0 && <EmptyRow text="No feature requests submitted." />}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Error Logs</h2><span>Support diagnostics</span></div><AlertTriangle size={18} /></div>
          <div className="admin-list">
            {errorLogs.slice(0, 8).map((item: any, index: number) => (
              <div className="admin-row" key={item.id || index}>
                <div><strong>{item.error_type || item.severity || 'Error'}</strong><br /><span>{item.error_message || item.message || item.stack_trace || 'No details'}</span></div>
                <span className="admin-pill bad">Error</span>
              </div>
            ))}
            {errorLogs.length === 0 && <EmptyRow text="No error logs recorded." />}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Support;