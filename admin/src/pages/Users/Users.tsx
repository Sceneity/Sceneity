import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  MailCheck,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  UserCog,
  UserX,
  X
} from 'lucide-react';
import './Users.css';

const PLANS = ['free', 'basic', 'pro', 'power'];
const ROLES = ['user', 'admin'];

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'Never';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const formatDateTime = (value?: string | number | Date | null) => {
  if (!value) return 'Never';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const UsersPage = () => {
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<any>(null);
  const [selectedDetails, setSelectedDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState<any>(null);
  const [profileDraft, setProfileDraft] = useState({ name: '', email: '' });

  const apiRequest = useCallback(async (path: string, options: RequestInit = {}) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {})
      }
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }, [token]);

  const fetchUsers = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const data = await apiRequest('/admin/users');
      setUsers(data.users || []);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDetails = async (userId: string, showLoading = true) => {
    try {
      if (showLoading) setDetailsLoading(true);
      const data = await apiRequest(`/admin/users/${userId}`);
      setSelectedDetails(data);
      setProfileDraft({
        name: data.user?.name || '',
        email: data.user?.email || ''
      });
    } catch (err: unknown) {
      setSelectedDetails(null);
      setError(err instanceof Error ? err.message : 'Failed to fetch user details');
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      try {
        const data = await apiRequest('/admin/users');
        if (cancelled) return;
        setUsers(data.users || []);
        setError('');
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to fetch users');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadUsers();
    return () => {
      cancelled = true;
    };
  }, [apiRequest]);

  useEffect(() => {
    if (!selectedUserId) return undefined;

    let cancelled = false;

    const loadDetails = async () => {
      try {
        const data = await apiRequest(`/admin/users/${selectedUserId}`);
        if (cancelled) return;
        setSelectedDetails(data);
        setProfileDraft({
          name: data.user?.name || '',
          email: data.user?.email || ''
        });
      } catch (err: unknown) {
        if (!cancelled) {
          setSelectedDetails(null);
          setError(err instanceof Error ? err.message : 'Failed to fetch user details');
        }
      } finally {
        if (!cancelled) setDetailsLoading(false);
      }
    };

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [apiRequest, selectedUserId]);

  const selectUser = (userId: string) => {
    setSelectedDetails(null);
    setDetailsLoading(true);
    setSelectedUserId(userId);
  };

  const patchUser = (userId: string, patch: Record<string, unknown>) => {
    setUsers((current) => current.map((user) => (
      user.id === userId ? { ...user, ...patch } : user
    )));
    setSelectedDetails((current: any) => (
      current?.user?.id === userId
        ? { ...current, user: { ...current.user, ...patch } }
        : current
    ));
  };

  const updateRole = async (userId: string, role: string) => {
    try {
      setUpdatingId(userId);
      const data = await apiRequest(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role })
      });
      patchUser(userId, { role: data.user.role });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Role update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePlanChange = async (userId: string, plan: string) => {
    try {
      setUpdatingId(userId);
      const data = await apiRequest(`/admin/users/${userId}/plan`, {
        method: 'PUT',
        body: JSON.stringify({ plan })
      });
      patchUser(userId, { plan: data.user.plan, credits: data.user.credits });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Plan update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const updateCredits = async (userId: string, currentCredits: number | string) => {
    const newCredits = window.prompt('Enter new credit balance:', String(currentCredits));
    if (newCredits === null || Number(newCredits) === Number(currentCredits)) return;

    try {
      setUpdatingId(userId);
      const data = await apiRequest(`/admin/users/${userId}/credits`, {
        method: 'PUT',
        body: JSON.stringify({ credits: Number(newCredits) })
      });
      patchUser(userId, { credits: data.user.credits });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Credit update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const updateStatus = async (user: any) => {
    const nextStatus = user.deleted_at ? 'active' : 'deactivated';
    const verb = nextStatus === 'active' ? 'reactivate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${verb} ${user.email}?`)) return;

    try {
      setUpdatingId(user.id);
      const data = await apiRequest(`/admin/users/${user.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus })
      });
      patchUser(user.id, { deleted_at: data.user.deleted_at });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const verifyEmail = async (userId: string) => {
    try {
      setUpdatingId(userId);
      const data = await apiRequest(`/admin/users/${userId}/profile`, {
        method: 'PUT',
        body: JSON.stringify({ emailVerified: true })
      });
      patchUser(userId, { email_verified: data.user.email_verified });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Email verification failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const saveProfile = async () => {
    if (!selectedDetails?.user) return;

    try {
      setUpdatingId(selectedDetails.user.id);
      const data = await apiRequest(`/admin/users/${selectedDetails.user.id}/profile`, {
        method: 'PUT',
        body: JSON.stringify(profileDraft)
      });
      patchUser(selectedDetails.user.id, {
        name: data.user.name,
        email: data.user.email,
        email_verified: data.user.email_verified
      });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Profile update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const resetUsage = async (userId: string) => {
    if (!window.confirm('Reset daily usage counters and refresh plan credits for this user?')) return;

    try {
      setUpdatingId(userId);
      const data = await apiRequest(`/admin/users/${userId}/reset-usage`, { method: 'POST' });
      patchUser(userId, {
        credits: data.user.credits,
        daily_credits_used: data.user.daily_credits_used,
        daily_images_used: data.user.daily_images_used,
        daily_messages_used: data.user.daily_messages_used
      });
      if (selectedUserId === userId) fetchUserDetails(userId);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Usage reset failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const deleteUser = async (user: any) => {
    if (!window.confirm(`Permanently delete ${user.email}? This cannot be undone.`)) return;

    try {
      setUpdatingId(user.id);
      await apiRequest(`/admin/users/${user.id}`, { method: 'DELETE' });
      setUsers((current) => current.filter((entry) => entry.id !== user.id));
      if (selectedUserId === user.id) setSelectedUserId(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery = !query
        || user.email?.toLowerCase().includes(query)
        || user.name?.toLowerCase().includes(query);
      const matchesPlan = planFilter === 'all' || (user.plan || 'free') === planFilter;
      const isActive = !user.deleted_at;
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'active' && isActive)
        || (statusFilter === 'deactivated' && !isActive);
      return matchesQuery && matchesPlan && matchesStatus;
    });
  }, [users, searchQuery, planFilter, statusFilter]);

  const stats = useMemo(() => ({
    total: users.length,
    active: users.filter((user) => !user.deleted_at).length,
    admins: users.filter((user) => user.role === 'admin').length,
    credits: users.reduce((sum, user) => sum + Number(user.credits || 0), 0)
  }), [users]);

  return (
    <div className="users-page">
      <div className="page-header users-header">
        <div>
          <h1 className="page-title">Users</h1>
        </div>
      </div>

      <div className="user-stats-grid">
        <div className="user-stat"><span>Total</span><strong>{stats.total.toLocaleString()}</strong></div>
        <div className="user-stat"><span>Active</span><strong>{stats.active.toLocaleString()}</strong></div>
        <div className="user-stat"><span>Admins</span><strong>{stats.admins.toLocaleString()}</strong></div>
        <div className="user-stat"><span>Credits</span><strong>{stats.credits.toLocaleString()}</strong></div>
      </div>

      <div className="users-toolbar">
        <div className="search-container">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search email or name"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <div className="filter-group">
          <select value={planFilter} onChange={(event) => setPlanFilter(event.target.value)}>
            <option value="all">All plans</option>
            {PLANS.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="users-workspace">
        <div className="table-container">
          {loading ? (
            <div className="users-loading">
              <RefreshCw size={24} className="animate-spin" color="var(--accent-primary)" />
            </div>
          ) : (
            <table className="users-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Plan</th>
                  <th>Usage Today</th>
                  <th>Balance</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length > 0 ? filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className={selectedUserId === user.id ? 'selected-row' : ''}
                    style={{ opacity: updatingId === user.id ? 0.55 : 1 }}
                  >
                    <td onClick={() => selectUser(user.id)}>
                      <div className="member-cell">
                        <div className="user-avatar">{user.name ? user.name[0].toUpperCase() : 'U'}</div>
                        <div>
                          <div className="member-name">
                            {user.name || 'No name'}
                            {user.email_verified && <CheckCircle2 size={13} />}
                          </div>
                          <div className="user-email-cell">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${user.deleted_at ? 'badge-deactivated' : 'badge-active'}`}>
                        {user.deleted_at ? 'deactivated' : 'active'}
                      </span>
                    </td>
                    <td>
                      <select
                        className="compact-select"
                        value={user.role || 'user'}
                        onChange={(event) => updateRole(user.id, event.target.value)}
                      >
                        {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        className="compact-select"
                        value={user.plan || 'free'}
                        onChange={(event) => handlePlanChange(user.id, event.target.value)}
                      >
                        {PLANS.map((plan) => <option key={plan} value={plan}>{plan}</option>)}
                      </select>
                    </td>
                    <td>
                      <div className="usage-mini-stats">
                        <span>Msg {user.daily_messages_used || 0}</span>
                        <span>Img {user.daily_images_used || 0}</span>
                        <span>Cr {user.daily_credits_used || 0}</span>
                      </div>
                    </td>
                    <td>
                      <div className="credit-cell">
                        {(user.credits || 0).toLocaleString()}
                        <span>pts</span>
                      </div>
                    </td>
                    <td>
                      <div className="date-cell">{formatDate(user.last_login)}</div>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button onClick={() => selectUser(user.id)} className="action-btn" title="Manage user">
                          <UserCog size={14} />
                        </button>
                        <button onClick={() => updateCredits(user.id, user.credits || 0)} className="action-btn" title="Adjust credits">
                          <RefreshCw size={14} />
                        </button>
                        <button onClick={() => resetUsage(user.id)} className="action-btn" title="Reset daily usage">
                          <RotateCcw size={14} />
                        </button>
                        <button onClick={() => updateStatus(user)} className="action-btn" title={user.deleted_at ? 'Reactivate user' : 'Deactivate user'}>
                          {user.deleted_at ? <Shield size={14} /> : <UserX size={14} />}
                        </button>
                        <button onClick={() => deleteUser(user)} className="action-btn delete" title="Delete user">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={8} className="empty-cell">No members found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedUserId && (
        <div className="user-detail-overlay" onClick={() => setSelectedUserId(null)}>
          <aside className="user-detail-panel" onClick={(event) => event.stopPropagation()}>
            <button className="detail-close-btn" onClick={() => setSelectedUserId(null)} title="Close details">
              <X size={16} />
            </button>
          {!selectedUserId ? (
            <div className="detail-empty">Select a user to manage account details.</div>
          ) : detailsLoading ? (
            <div className="detail-empty">
              <RefreshCw size={18} className="animate-spin" />
              Loading user details
            </div>
          ) : selectedDetails?.user ? (
            <>
              <div className="detail-header">
                <div>
                  <h2>{selectedDetails.user.name || 'No name'}</h2>
                  <p>{selectedDetails.user.email}</p>
                </div>
                <span className={`badge ${selectedDetails.user.deleted_at ? 'badge-deactivated' : 'badge-active'}`}>
                  {selectedDetails.user.deleted_at ? 'deactivated' : 'active'}
                </span>
              </div>

              <div className="detail-section">
                <h3>Profile</h3>
                <label>
                  Name
                  <input value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} />
                </label>
                <label>
                  Email
                  <input value={profileDraft.email} onChange={(event) => setProfileDraft({ ...profileDraft, email: event.target.value })} />
                </label>
                <div className="detail-actions">
                  <button className="btn btn-primary" onClick={saveProfile}>Save</button>
                  {!selectedDetails.user.email_verified && (
                    <button className="btn btn-secondary" onClick={() => verifyEmail(selectedDetails.user.id)}>
                      <MailCheck size={14} />
                      Verify
                    </button>
                  )}
                </div>
              </div>

              <div className="detail-section metrics-list">
                <h3>Account</h3>
                <div><span>Plan</span><strong>{selectedDetails.user.plan}</strong></div>
                <div><span>Credits</span><strong>{Number(selectedDetails.user.credits || 0).toLocaleString()}</strong></div>
                <div><span>Total used</span><strong>{Number(selectedDetails.user.total_credits_used || 0).toLocaleString()}</strong></div>
                <div><span>Actions</span><strong>{Number(selectedDetails.user.total_actions || 0).toLocaleString()}</strong></div>
                <div><span>Joined</span><strong>{formatDate(selectedDetails.user.created_at)}</strong></div>
                <div><span>Last login</span><strong>{formatDateTime(selectedDetails.user.last_login)}</strong></div>
              </div>

              <div className="detail-section">
                <h3>Recent Usage</h3>
                <div className="activity-list">
                  {(selectedDetails.activity?.usage || []).slice(0, 8).map((item: any) => (
                    <div className="activity-item" key={item.id}>
                      <div>
                        <strong>{item.type}</strong>
                        <span>{item.model || 'No model'}</span>
                      </div>
                      <small>{Number(item.credits_used || 0).toLocaleString()} credits</small>
                    </div>
                  ))}
                  {(selectedDetails.activity?.usage || []).length === 0 && <p className="muted-copy">No usage recorded.</p>}
                </div>
              </div>
            </>
          ) : (
            <div className="detail-empty">Unable to load this user.</div>
          )}
          </aside>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
