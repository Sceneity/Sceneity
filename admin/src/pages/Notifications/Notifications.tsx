import { useState } from 'react';
import { Bell, Mail, Megaphone, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../utils/adminApi';
import '../AdminCenter/AdminCenter.css';

const Notifications = () => {
  const { token } = useAuth();
  const [form, setForm] = useState({ audience: 'all', channel: 'in_app', title: '', message: '' });
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      setSending(true);
      await adminApi('/admin/notifications/send', token, {
        method: 'POST',
        body: JSON.stringify(form),
      });
      toast.success('Notification queued');
      setForm({ audience: 'all', channel: 'in_app', title: '', message: '' });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to queue notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admin-center">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
        </div>
      </div>

      <div className="admin-grid">
        <div className="admin-card admin-metric"><span>Broadcast</span><strong>All users</strong><small>Maintenance and release notices</small></div>
        <div className="admin-card admin-metric"><span>Email campaign</span><strong>Segments</strong><small>Plan or usage based targeting</small></div>
        <div className="admin-card admin-metric"><span>System alerts</span><strong>Admins</strong><small>Provider, billing, and queue events</small></div>
        <div className="admin-card admin-metric"><span>Delivery</span><strong>Queued</strong><small>Audit logged for now</small></div>
      </div>

      <section className="admin-card">
        <div className="admin-card-header">
          <div><h2>Compose Message</h2><span>Create a broadcast or targeted notification</span></div>
          <Megaphone size={18} />
        </div>
        <form className="admin-form" onSubmit={submit}>
          <div className="admin-grid two">
            <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              <option value="all">All users</option>
              <option value="free">Free users</option>
              <option value="paid">Paid users</option>
              <option value="admins">Admins</option>
            </select>
            <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              <option value="in_app">In-app</option>
              <option value="email">Email</option>
              <option value="system_alert">System alert</option>
            </select>
          </div>
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea placeholder="Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
          <button className="btn btn-primary" disabled={sending} type="submit">
            {form.channel === 'email' ? <Mail size={14} /> : form.channel === 'system_alert' ? <Bell size={14} /> : <Send size={14} />}
            {sending ? 'Queueing...' : 'Queue Notification'}
          </button>
        </form>
      </section>
    </div>
  );
};

export default Notifications;
