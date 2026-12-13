import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cpu,
  DollarSign,
  HardDrive,
  Image,
  MessageSquare,
  RefreshCw,
  Users,
  Video,
  Volume2,
  Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminApi, formatBytes, formatCurrency, formatNumber } from '../../utils/adminApi';
import './Dashboard.css';

const Metric = ({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon?: React.ComponentType<{ size?: number }> }) => (
  <div className="metric-card">
    <div className="metric-top">
      <span>{label}</span>
      {Icon && <Icon size={17} />}
    </div>
    <strong>{value}</strong>
    <small>{hint}</small>
  </div>
);

const Row = ({ title, meta, value, tone }: { title: string; meta: string; value: string | number; tone?: string }) => (
  <div className="model-row control-row">
    <span className={tone || ''}>{value}</span>
    <strong>{title}</strong>
    <small>{meta}</small>
  </div>
);

const Dashboard = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');

  const fetchDashboard = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setError('');
      setRefreshError('');
      setData(await adminApi('/admin/dashboard', { token, cache: 'no-store' }));
      setError('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load control center';
      if (silent) setRefreshError(message);
      else setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;

    const initialRequest = window.setTimeout(() => fetchDashboard(), 0);
    const refreshTimer = window.setInterval(() => fetchDashboard(true), 60_000);

    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(refreshTimer);
    };
  }, [token, fetchDashboard]);

  const stats = data?.stats || {};
  const providerGroups = useMemo(() => {
    const groups: Record<string, any[]> = {};
    (data?.providers || []).forEach((model: any) => {
      const key = String(model.provider || 'custom');
      groups[key] = groups[key] || [];
      groups[key].push(model);
    });
    return Object.entries(groups);
  }, [data]);

  if (loading) {
    return (
      <div className="dashboard-state">
        <RefreshCw className="animate-spin" size={24} />
        <span>Loading admin control center...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-state error">
        <AlertTriangle size={28} />
        <h3>Control center unavailable</h3>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={() => fetchDashboard()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="page-header dashboard-header">
        <div>
          <h1 className="page-title">AI SaaS Control Center</h1>
          <p className="dashboard-updated">
            {data?.meta?.generatedAt
              ? `Updated ${new Date(data.meta.generatedAt).toLocaleString()}`
              : 'Live platform metrics'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary dashboard-refresh"
          onClick={() => fetchDashboard(true)}
          disabled={refreshing}
        >
          <RefreshCw className={refreshing ? 'animate-spin' : ''} size={16} />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      {refreshError && <div className="dashboard-refresh-error" role="alert">Refresh failed: {refreshError}</div>}

      <div className="metrics-grid">
        <Metric label="Total users" value={formatNumber(stats.totalUsers)} hint={`${formatNumber(stats.activeUsersToday)} active today`} icon={Users} />
        <Metric label="New registrations" value={formatNumber(stats.newRegistrations)} hint={`${formatNumber(stats.verifiedUsers)} verified accounts`} icon={Zap} />
        <Metric label="Revenue today" value={formatCurrency(stats.revenueDaily)} hint={`${formatCurrency(stats.revenueMonthly)} MTD`} icon={DollarSign} />
        <Metric label="Revenue yearly" value={formatCurrency(stats.revenueYearly)} hint={`${formatCurrency(stats.totalRevenue)} lifetime`} icon={Activity} />
        <Metric label="Credits used today" value={formatNumber(stats.creditsUsedToday)} hint={`${formatNumber(stats.aiRequestsToday)} AI requests`} icon={Cpu} />
        <Metric label="Images generated" value={formatNumber(stats.imagesGenerated)} hint="Today" icon={Image} />
        <Metric label="Videos generated" value={formatNumber(stats.videosGenerated)} hint={`${formatNumber(stats.renderQueue)} queued renders`} icon={Video} />
        <Metric label="Audio generated" value={formatNumber(stats.audioGenerated)} hint={`${formatNumber(stats.chatsToday)} chat requests`} icon={Volume2} />
        <Metric label="System health" value={stats.database || 'Connected'} hint={`API ${stats.apiGateway || 'Online'} | uptime ${Math.floor((stats.serverUptime || 0) / 60)}m`} icon={Cpu} />
        <Metric label="Provider models" value={formatNumber(data?.providers?.length)} hint="Configured model routes" icon={MessageSquare} />
        <Metric label="Error logs" value={formatNumber(stats.errorsToday)} hint={`${formatNumber(stats.errorLogsTotal)} total`} icon={AlertTriangle} />
        <Metric label="Storage used" value={formatBytes(stats.totalStorageBytes)} hint={`${formatNumber(stats.totalFiles)} files`} icon={HardDrive} />
      </div>

      <div className="dashboard-grid control-grid">
        <section className="dashboard-card wide">
          <div className="section-header">
            <div>
              <h2>API Provider Status</h2>
              <span>Model availability and routing by provider</span>
            </div>
          </div>
          <div className="provider-grid">
            {providerGroups.map(([provider, models]) => (
              <div className="provider-card" key={provider}>
                <div>
                  <strong>{provider}</strong>
                  <small>{models.length} models</small>
                </div>
                <span className={`provider-status ${models.some((model) => model.active) ? 'online' : 'offline'}`}>
                  {models.some((model) => model.active) ? 'Configured' : 'Disabled'}
                </span>
                <p>{models.map((model) => model.modelId).join(', ')}</p>
              </div>
            ))}
            {providerGroups.length === 0 && <p className="empty-copy">No provider models are configured.</p>}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Plans</h2>
              <span>Active user mix</span>
            </div>
          </div>
          <div className="system-list">
            {(data?.plans || []).map((plan: any) => (
              <div key={plan.plan}>
                <span>{plan.plan || 'free'}</span>
                <strong>{formatNumber(plan.count)}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="dashboard-bottom">
        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Recent Activity Feed</h2>
              <span>Latest AI usage events</span>
            </div>
          </div>
          <div className="models-list">
            {(data?.recentActivity || []).map((item: any, index: number) => (
              <Row
                key={`${item.created_at}-${index}`}
                value={index + 1}
                title={`${item.label || 'usage'} ${item.model ? `via ${item.model}` : ''}`}
                meta={`${formatNumber(item.credits_used)} credits | ${new Date(item.created_at).toLocaleString()}`}
              />
            ))}
            {(data?.recentActivity || []).length === 0 && <p className="empty-copy">No recent activity recorded.</p>}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Error Logs Summary</h2>
              <span>Recent backend or client errors</span>
            </div>
          </div>
          <div className="models-list">
            {(data?.recentErrors || []).map((item: any, index: number) => (
              <Row
                key={item.id || index}
                value="!"
                tone="bad"
                title={item.error_type || item.severity || 'Error'}
                meta={`${item.message || 'No message'} | ${new Date(item.created_at).toLocaleString()}`}
              />
            ))}
            {(data?.recentErrors || []).length === 0 && <p className="empty-copy">No error logs recorded.</p>}
          </div>
        </section>
      </div>

      <div className="dashboard-bottom">
        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Top Users By Usage</h2>
              <span>Last 30 days</span>
            </div>
          </div>
          <div className="models-list">
            {(data?.topUsers || []).map((user: any, index: number) => (
              <Row
                key={user.id}
                value={index + 1}
                title={user.name || user.email}
                meta={`${user.email} | ${formatNumber(user.credits_used)} credits | ${formatNumber(user.actions)} actions`}
              />
            ))}
            {(data?.topUsers || []).length === 0 && <p className="empty-copy">No usage has been recorded in the last 30 days.</p>}
          </div>
        </section>

        <section className="dashboard-card">
          <div className="section-header">
            <div>
              <h2>Render Queue</h2>
              <span>Video generation operations</span>
            </div>
          </div>
          <div className="system-list">
            <div><span>Queued jobs</span><strong>{formatNumber(stats.renderQueue)}</strong></div>
            <div><span>Running jobs</span><strong>{formatNumber(stats.runningJobs)}</strong></div>
            <div><span>Failed jobs</span><strong>{formatNumber(stats.failedJobs)}</strong></div>
            <div><span>Average processing</span><strong>{stats.avgProcessingSeconds || 0}s</strong></div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
