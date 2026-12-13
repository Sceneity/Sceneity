import { useCallback, useEffect, useState } from 'react';
import { Coins, RefreshCw, Send, Wallet } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatNumber } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const Credits = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ userId: '', amount: '', reason: '' });

  const load = useCallback(async () => {
    setLoading(true);
    const [credits, userData] = await Promise.all([
      adminApi('/admin/credits/center', token),
      adminApi('/admin/users', token),
    ]);
    setData(credits);
    setUsers(userData.users || []);
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load().catch((err) => {
      toast.error(err.message || 'Failed to load credits');
      setLoading(false);
    });
  }, [load]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await adminApi(`/admin/credits/users/${form.userId}/adjust`, token, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(form.amount), reason: form.reason }),
      });
      toast.success('Credits adjusted');
      setForm({ userId: '', amount: '', reason: '' });
      load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Credit adjustment failed';
      toast.error(msg);
    }
  };

  if (loading) return <div className="admin-state"><RefreshCw className="animate-spin" /> Loading credit center...</div>;

  const summary = data?.summary || {};

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Credit System</h1>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-card admin-metric"><span>Credits in wallets</span><strong>{formatNumber(summary.credits_in_wallets)}</strong><small>Current user balances</small></div>
        <div className="admin-card admin-metric"><span>Daily credits used</span><strong>{formatNumber(summary.daily_credits_used)}</strong><small>Today across users</small></div>
        <div className="admin-card admin-metric"><span>Total credits used</span><strong>{formatNumber(summary.total_credits_used)}</strong><small>Lifetime usage</small></div>
        <div className="admin-card admin-metric"><span>Zero balance users</span><strong>{formatNumber(summary.zero_balance_users)}</strong><small>Needs top-up or plan reset</small></div>
      </div>

      <div className="admin-grid two">
        <section className="admin-card">
          <div className="admin-card-header">
            <div><h2>Manual Credit Add / Remove</h2><span>Use negative amount to remove credits</span></div>
            <Coins size={18} />
          </div>
          <form className="admin-form" onSubmit={submit}>
            <select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })} required>
              <option value="">Select user</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.email} ({user.credits} credits)</option>)}
            </select>
            <input type="number" placeholder="Amount, e.g. 500 or -100" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            <input placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            <button className="btn btn-primary" type="submit"><Send size={14} /> Apply Credits</button>
          </form>
        </section>

        <section className="admin-card">
          <div className="admin-card-header">
            <div><h2>Credit Policy</h2><span>Operational settings</span></div>
            <Wallet size={18} />
          </div>
          <div className="admin-list">
            <div className="admin-row"><strong>Daily free credits</strong><span>{data?.policy?.dailyFreeCredits}</span></div>
            <div className="admin-row"><strong>Referral credits</strong><span>{data?.policy?.referralCredits}</span></div>
            <div className="admin-row"><strong>Promo codes</strong><span className="admin-pill warn">Planned</span></div>
            <div className="admin-row"><strong>Credit expiry</strong><span className="admin-pill">Disabled</span></div>
          </div>
        </section>
      </div>

      <div className="admin-grid two">
        <section className="admin-card">
          <div className="admin-card-header">
            <div><h2>Credit Consumption by Source</h2><span>Last 30 days usage breakdown</span></div>
            <Coins size={18} />
          </div>
          <div className="admin-list">
            {(data?.usageByType || []).map((u: any) => (
              <div className="admin-row" key={u.source || 'unknown'}>
                <div><strong>{String(u.source || 'General').toUpperCase()}</strong> <small style={{ color: '#6b7280', marginLeft: '6px' }}>({formatNumber(u.count || 0)} actions)</small></div>
                <span><strong>{formatNumber(u.credits || 0)}</strong> credits</span>
              </div>
            ))}
            {!(data?.usageByType?.length) && <div className="admin-row"><span>No usage recorded in the last 30 days.</span></div>}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-header">
            <div><h2>Credit Flow by Type</h2><span>Last 30 days transaction volume</span></div>
            <Wallet size={18} />
          </div>
          <div className="admin-list">
            {(data?.transactionsByType || []).map((t: any) => (
              <div className="admin-row" key={t.source || 'unknown'}>
                <div><strong>{String(t.source || 'System').toUpperCase()}</strong> <small style={{ color: '#6b7280', marginLeft: '6px' }}>({formatNumber(t.count || 0)} txns)</small></div>
                <span><strong>{formatNumber(t.amount || 0)}</strong> credits</span>
              </div>
            ))}
            {!(data?.transactionsByType?.length) && <div className="admin-row"><span>No transactions recorded in the last 30 days.</span></div>}
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-header"><div><h2>Credit Transactions</h2><span>Latest 100 adjustments and purchases</span></div></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Date</th><th>User</th><th>Type</th><th>Amount</th><th>Reason</th></tr></thead>
            <tbody>
              {(data?.transactions || []).map((item: any) => (
                <tr key={item.id}>
                  <td>{new Date(item.created_at).toLocaleString()}</td>
                  <td>{item.email || item.user_id}</td>
                  <td>{item.type}</td>
                  <td>{formatNumber(item.amount)}</td>
                  <td>{item.reason || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Credits;
