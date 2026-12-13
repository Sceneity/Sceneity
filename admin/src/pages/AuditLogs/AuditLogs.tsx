import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Lock, Receipt, RefreshCw, Shield } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatCurrency } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const AuditLogs = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setData(await adminApi('/admin/audit/center', token));
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load().catch((err) => {
      toast.error(err.message || 'Failed to load audit logs');
      setLoading(false);
    });
  }, [load]);

  if (loading) return <div className="admin-state"><RefreshCw className="animate-spin" /> Loading audit logs...</div>;

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Logs</h1>
        </div>
      </div>

      <div className="admin-grid three">
        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Admin Activity</h2><span>Configuration and operator actions</span></div><Shield size={18} /></div>
          <div className="admin-list">
            {(data?.adminActivity || []).map((item: any) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.action}</strong><br /><span>{item.email || item.admin_user_id || 'Admin'} - {item.target_type || 'system'}</span></div>
                <span>{new Date(item.created_at).toLocaleString()}</span>
              </div>
            ))}
            {(data?.adminActivity || []).length === 0 && <span className="admin-muted">No admin audit entries yet.</span>}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Login Logs</h2><span>Recent authenticated users</span></div><Lock size={18} /></div>
          <div className="admin-list">
            {(data?.loginLogs || []).slice(0, 12).map((item: any) => (
              <div className="admin-row" key={item.id}>
                <div><strong>{item.email}</strong><br /><span>{item.name || 'No name'}</span></div>
                <span>{item.last_login ? new Date(item.last_login).toLocaleString() : '-'}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Security Events</h2><span>Banned IPs and abuse controls</span></div><KeyRound size={18} /></div>
          <div className="admin-list">
            {(data?.securityEvents || []).map((item: any) => (
              <div className="admin-row" key={item.id || item.ip}>
                <div><strong>{item.ip}</strong><br /><span>{item.reason || 'Blocked'}</span></div>
                <span className="admin-pill bad">Blocked</span>
              </div>
            ))}
            {(data?.securityEvents || []).length === 0 && <span className="admin-muted">No security events recorded.</span>}
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-header"><div><h2>Payment Logs</h2><span>Latest billing activity</span></div><Receipt size={18} /></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Date</th><th>User</th><th>Provider</th><th>Type</th><th>Status</th><th>Amount</th></tr></thead>
            <tbody>
              {(data?.paymentLogs || []).map((item: any) => (
                <tr key={item.id}>
                  <td>{new Date(item.created_at).toLocaleString()}</td>
                  <td>{item.email || item.user_id}</td>
                  <td>{item.provider}</td>
                  <td>{item.payment_type}</td>
                  <td><span className={`admin-pill ${item.status === 'completed' ? 'good' : item.status === 'failed' ? 'bad' : 'warn'}`}>{item.status}</span></td>
                  <td>{formatCurrency(Number(item.amount || 0) / 100, item.currency || 'USD')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default AuditLogs;
