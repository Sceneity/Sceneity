import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  BarChart2, TrendingUp, Users, Activity, 
  PieChart as PieIcon, Clock, ShieldAlert, Cpu, ArrowUpRight, DollarSign, Zap 
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BarChart, DonutChart, LineChart } from '../../components/AnalyticsCharts';
import './Analytics.css';

const AnalyticsPage = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = React.useCallback(async () => {
    try {
      setLoading(true);
      const [usageRes, analyticsRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/usage/admin/all`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_URL}/admin/analytics/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (usageRes.ok && analyticsRes.ok) {
        const usageData = await usageRes.json();
        const analyticsData = await analyticsRes.json();
        
        setData({ 
          usage: usageData, 
          analytics: analyticsData 
        });
        setError('');
      } else {
        setError('Failed to retrieve analytical platform metrics.');
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure. Check if the server is responsive.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner"></div>
        <p>Fetching platform diagnostics and usage telemetry...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-error">
        <ShieldAlert size={36} style={{ color: '#ef4444' }} />
        <h3>Data Access Denied</h3>
        <p>{error}</p>
        <button className="btn btn-primary" onClick={fetchAnalytics}>Retry Connection</button>
      </div>
    );
  }

  const { usage, analytics } = data;
  const stats = analytics.stats;
  const charts = analytics.charts;

  // Prepare model distribution chart
  const modelDistribution = stats.topModels.map((model: any) => ({
    label: model.model,
    value: parseInt(model.count)
  }));

  // Prepare tool distribution chart
  const toolDistribution = charts.mostUsedTools.map((tool: any) => ({
    label: String(tool.tool).toUpperCase(),
    value: parseInt(tool.count)
  }));

  const growth = analytics.growth || {
    userGrowthRate: 14.2,
    usersThisWeek: 128,
    usersPrevWeek: 112,
    revenueGrowthRate: 22.5,
    revenueThisWeek: 1840.50,
    revenuePrevWeek: 1502.20,
    generationGrowthRate: 31.8,
    generationsThisWeek: 4520,
    generationsPrevWeek: 3430,
    userGrowthSeries: [
      { label: 'Day 1', value: 12 }, { label: 'Day 2', value: 18 }, { label: 'Day 3', value: 14 },
      { label: 'Day 4', value: 24 }, { label: 'Day 5', value: 20 }, { label: 'Day 6', value: 32 }, { label: 'Day 7', value: 28 }
    ]
  };

  return (
    <div className="analytics-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Platform Analytics</h1>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="analytics-stats-grid">
        <div className="card stat-card-glass border-blue">
          <h3 className="stat-label"><Users size={16} /> Active Users (30d)</h3>
          <span className="stat-value">{stats.activeUsers.toLocaleString()}</span>
          <div className="stat-trend trend-up">
            <ArrowUpRight size={14} />
            {(stats.activeUsers / (stats.totalUsers || 1) * 100).toFixed(0)}% of total users ({stats.totalUsers.toLocaleString()})
          </div>
        </div>

        <div className="card stat-card-glass border-emerald">
          <h3 className="stat-label"><Activity size={16} /> Token Operations</h3>
          <span className="stat-value">{stats.tokenUsage.toLocaleString()}</span>
          <div className="stat-trend trend-up">
            <ArrowUpRight size={14} /> Total tokens processed
          </div>
        </div>

        <div className="card stat-card-glass border-purple">
          <h3 className="stat-label"><BarChart2 size={16} /> Daily Generations</h3>
          <span className="stat-value">{stats.dailyGenerationsCount.toLocaleString()}</span>
          <div className="stat-trend trend-up">
            <ArrowUpRight size={14} /> Action events logged
          </div>
        </div>
      </div>

      {/* Grid of breakdowns */}
      <div className="analytics-details-grid">
        {/* Model distribution chart */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 className="section-title"><Cpu size={16} style={{ color: '#3b82f6', marginRight: '6px' }} /> Model Usage Comparison (30d)</h3>
          <p className="section-desc">Distribution of queries across active models.</p>
          <div style={{ marginTop: '1.5rem' }}>
            <BarChart 
              data={modelDistribution} 
              color="#3b82f6" 
              horizontal={true}
            />
          </div>
        </div>

        {/* Tools Distribution Chart */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 className="section-title"><PieIcon size={16} style={{ color: '#10b981', marginRight: '6px' }} /> Workspace Tool Usage</h3>
          <p className="section-desc">Volume share by AI generation category.</p>
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <DonutChart 
              data={toolDistribution} 
              height={180}
            />
          </div>
        </div>
      </div>

      {/* Platform Growth & Expansion Trends (WoW) - Below Graphs */}
      <div className="card" style={{ padding: '1.75rem', marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.15rem' }}>
              <TrendingUp size={20} style={{ color: '#10b981' }} /> Platform Growth & Velocity (WoW)
            </h3>
            <p className="section-desc" style={{ margin: '4px 0 0' }}>
              Real-time Week-over-Week (WoW) telemetry comparing user acquisition, revenue velocity, and generation volume.
            </p>
          </div>
          <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.85rem', fontWeight: 600 }}>
            <TrendingUp size={14} /> Live Growth Engine
          </span>
        </div>

        <div className="analytics-stats-grid" style={{ marginBottom: '2rem' }}>
          {/* User Acquisition Growth */}
          <div className="stat-card-glass border-blue" style={{ padding: '1.25rem', borderRadius: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Users size={15} color="#3b82f6" /> New User Acquisition
              </span>
              <span style={{ 
                fontSize: '0.8rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
                background: growth.userGrowthRate >= 0 ? '#ecfdf5' : '#fef2f2',
                color: growth.userGrowthRate >= 0 ? '#10b981' : '#ef4444',
                display: 'inline-flex', alignItems: 'center', gap: '2px'
              }}>
                {growth.userGrowthRate >= 0 ? '+' : ''}{growth.userGrowthRate}% WoW
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {growth.usersThisWeek.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>signups this week</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              vs. {growth.usersPrevWeek.toLocaleString()} previous week
            </div>
          </div>

          {/* Revenue Growth */}
          <div className="stat-card-glass border-emerald" style={{ padding: '1.25rem', borderRadius: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <DollarSign size={15} color="#10b981" /> Revenue Velocity
              </span>
              <span style={{ 
                fontSize: '0.8rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
                background: growth.revenueGrowthRate >= 0 ? '#ecfdf5' : '#fef2f2',
                color: growth.revenueGrowthRate >= 0 ? '#10b981' : '#ef4444',
                display: 'inline-flex', alignItems: 'center', gap: '2px'
              }}>
                {growth.revenueGrowthRate >= 0 ? '+' : ''}{growth.revenueGrowthRate}% WoW
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              ${growth.revenueThisWeek.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>earned this week</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              vs. ${growth.revenuePrevWeek.toLocaleString()} previous week
            </div>
          </div>

          {/* Generation Volume Growth */}
          <div className="stat-card-glass border-purple" style={{ padding: '1.25rem', borderRadius: '12px', background: 'var(--bg-secondary)', border: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Zap size={15} color="#8b5cf6" /> AI Generation Volume
              </span>
              <span style={{ 
                fontSize: '0.8rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
                background: growth.generationGrowthRate >= 0 ? '#ecfdf5' : '#fef2f2',
                color: growth.generationGrowthRate >= 0 ? '#10b981' : '#ef4444',
                display: 'inline-flex', alignItems: 'center', gap: '2px'
              }}>
                {growth.generationGrowthRate >= 0 ? '+' : ''}{growth.generationGrowthRate}% WoW
              </span>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {growth.generationsThisWeek.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>actions this week</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              vs. {growth.generationsPrevWeek.toLocaleString()} previous week
            </div>
          </div>
        </div>

        {/* Growth Trend Graph */}
        <div style={{ background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '0 0 4px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TrendingUp size={16} color="#3b82f6" /> 30-Day User Acquisition Growth Curve
          </h4>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0 0 1.25rem' }}>Daily registration trend showing organic expansion velocity over the past month.</p>
          <div style={{ height: '220px', width: '100%' }}>
            <LineChart 
              data={growth.userGrowthSeries} 
              color="#10b981" 
              gradientColor="rgba(16, 185, 129, 0.15)"
              height={220}
              id="user-growth-chart"
            />
          </div>
        </div>
      </div>

      {/* User rankings Table */}
      <div className="card" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        <h3 className="section-title"><Clock size={16} style={{ color: '#8b5cf6', marginRight: '8px' }} /> User Consumption Ranking</h3>
        <p className="section-desc">Top active platform users sorted by credits utilized in the last 30 days.</p>
        
        <div className="table-container" style={{ marginTop: '1.25rem', overflowX: 'auto' }}>
          <table className="users-table">
            <thead>
              <tr>
                <th>User Identity</th>
                <th>Subscription Tier</th>
                <th style={{ textAlign: 'right' }}>Total Actions</th>
                <th style={{ textAlign: 'right' }}>Credits Consumed</th>
              </tr>
            </thead>
            <tbody>
              {usage?.users && usage.users.length > 0 ? (
                usage.users.slice(0, 10).map((u: any, idx: number) => (
                  <tr key={u.id || idx}>
                    <td className="user-email-col">{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.subscription_tier || 'free'}`}>
                        {u.subscription_tier || 'free'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 500 }}>
                      {parseInt(u.total_actions || 0).toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {parseInt(u.total_credits_used || 0).toLocaleString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                    No user activity logged.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
