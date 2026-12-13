import { useCallback, useEffect, useState } from 'react';
import { Flag, KeyRound, RefreshCw, ShieldCheck, UserCog } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const Admins = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setData(await adminApi('/admin/admins/center', token));
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load().catch((err) => {
      toast.error(err.message || 'Failed to load super admin center');
      setLoading(false);
    });
  }, [load]);

  if (loading) return <div className="admin-state"><RefreshCw className="animate-spin" /> Loading super admin center...</div>;

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Super Admin</h1>
        </div>
      </div>

      <div className="admin-grid three">
        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Admin Accounts</h2><span>Users with admin role</span></div><UserCog size={18} /></div>
          <div className="admin-list">
            {(data?.admins || []).map((admin: any) => (
              <div className="admin-row" key={admin.id}>
                <div><strong>{admin.name || admin.email}</strong><br /><span>{admin.email}</span></div>
                <span className="admin-pill good">{admin.role}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Permissions</h2><span>Available scopes</span></div><ShieldCheck size={18} /></div>
          <div className="admin-list">
            {(data?.permissions || []).map((permission: string) => (
              <div className="admin-row" key={permission}><strong>{permission}</strong><span className="admin-pill">Scope</span></div>
            ))}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header"><div><h2>Feature Flags</h2><span>Global capability switches</span></div><Flag size={18} /></div>
          <div className="admin-list">
            {(data?.featureFlags || []).map((flag: any) => (
              <div className="admin-row" key={flag.key}>
                <strong>{flag.key}</strong>
                <span className={`admin-pill ${flag.enabled ? 'good' : 'warn'}`}>{flag.enabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-header"><div><h2>API Key Management</h2><span>Issued API keys and usage state</span></div><KeyRound size={18} /></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>User</th><th>Prefix</th><th>Enabled</th><th>Last Used</th></tr></thead>
            <tbody>
              {(data?.apiKeys || []).map((key: any) => (
                <tr key={key.id}>
                  <td>{key.name}</td>
                  <td>{key.email || 'Unknown'}</td>
                  <td>{key.key_prefix}</td>
                  <td><span className={`admin-pill ${key.enabled ? 'good' : 'warn'}`}>{key.enabled ? 'Enabled' : 'Disabled'}</span></td>
                  <td>{key.last_used_at ? new Date(key.last_used_at).toLocaleString() : 'Never'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Admins;
