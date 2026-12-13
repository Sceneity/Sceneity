import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CreditCard,
  Download,
  DollarSign,
  RefreshCw,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { API_URL, adminApi } from '../../utils/adminApi';
import './Billing.css';

const currency = (value: unknown, code = 'USD') => {
  if (value === null || value === undefined) return 'N/A';
  const amount = Number(value || 0);
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: code,
    maximumFractionDigits: 2
  }).format(amount);
};

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const Billing = () => {
  const { token } = useAuth();
  const [billing, setBilling] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('');

  const fetchBilling = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setError('');
      setRefreshError('');

      const currencyQuery = selectedCurrency
        ? `?currency=${encodeURIComponent(selectedCurrency)}`
        : '';
      const transactionQuery = selectedCurrency
        ? `?limit=75&currency=${encodeURIComponent(selectedCurrency)}`
        : '?limit=75';

      const [statsData, transactionData] = await Promise.all([
        adminApi(`/admin/billing/stats${currencyQuery}`, { token, cache: 'no-store' }),
        adminApi(`/admin/billing/transactions${transactionQuery}`, { token, cache: 'no-store' })
      ]);

      setBilling(statsData);
      setTransactions(transactionData.transactions || []);
      setError('');
      if (statsData.currency && statsData.currency !== selectedCurrency) {
        setSelectedCurrency(statsData.currency);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load billing data';
      if (silent) setRefreshError(message);
      else setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCurrency, token]);

  useEffect(() => {
    if (!token) return undefined;

    const initialRequest = window.setTimeout(() => fetchBilling(), 0);
    const refreshTimer = window.setInterval(() => fetchBilling(true), 60_000);

    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(refreshTimer);
    };
  }, [token, fetchBilling]);

  const downloadExport = async () => {
    try {
      const currencyQuery = selectedCurrency
        ? `?currency=${encodeURIComponent(selectedCurrency)}`
        : '';
      const response = await fetch(`${API_URL}/admin/billing/export${currencyQuery}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = selectedCurrency
        ? `billing-${selectedCurrency.toLowerCase()}-export.csv`
        : 'billing-export.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const stats = billing?.stats || {};
  const breakdown = billing?.breakdown || [];
  const plans = billing?.plans || [];
  const statusRows = billing?.paymentStatus || [];
  const revenueBySource = billing?.revenueBySource || [];
  const revenueCurrency = billing?.currency || selectedCurrency || 'USD';
  const costCurrency = billing?.costCurrency || 'USD';
  const availableCurrencies = billing?.availableCurrencies || [];
  const maxBreakdownCost = Math.max(...breakdown.map((item: any) => Number(item.providerCost || 0)), 1);
  const totalPlans = plans.reduce((sum: number, plan: any) => sum + Number(plan.count || 0), 0);

  if (loading) {
    return (
      <div className="billing-state">
        <RefreshCw className="animate-spin" size={24} />
        <span>Loading billing data...</span>
      </div>
    );
  }

  if (error && !billing) {
    return (
      <div className="billing-state billing-state-error">
        <AlertTriangle size={28} />
        <strong>Billing data unavailable</strong>
        <span>{error}</span>
        <button className="btn btn-primary" onClick={() => fetchBilling()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="billing-page">
      <div className="page-header billing-header">
        <div>
          <h1 className="page-title">Billing</h1>
          <p className="billing-updated">
            {billing?.meta?.generatedAt
              ? `Updated ${new Date(billing.meta.generatedAt).toLocaleString()}`
              : 'Live billing metrics'}
          </p>
        </div>
        <div className="billing-actions">
          <label className="billing-currency-select">
            <span>Revenue currency</span>
            <select value={revenueCurrency} onChange={(event) => setSelectedCurrency(event.target.value)}>
              {availableCurrencies.length === 0 && <option value={revenueCurrency}>{revenueCurrency}</option>}
              {availableCurrencies.map((code: string) => <option value={code} key={code}>{code}</option>)}
            </select>
          </label>
          <button className="btn btn-secondary" onClick={() => fetchBilling(true)} disabled={refreshing}>
            <RefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button className="btn btn-primary" onClick={downloadExport}>
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="billing-error">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {refreshError && (
        <div className="billing-error">
          <AlertTriangle size={16} />
          Refresh failed: {refreshError}
        </div>
      )}

      <div className="billing-kpis">
        <div className="billing-kpi">
          <DollarSign size={18} />
          <span>Revenue MTD</span>
          <strong>{currency(stats.monthRevenue, revenueCurrency)}</strong>
          <small className={Number(stats.revenueGrowth || 0) >= 0 ? 'positive' : 'negative'}>
            {Number(stats.revenueGrowth || 0).toFixed(1)}% vs last month
          </small>
        </div>
        <div className="billing-kpi">
          <Wallet size={18} />
          <span>Provider Cost MTD</span>
          <strong>{currency(stats.monthProviderCost, costCurrency)}</strong>
          <small>Total cost {currency(stats.providerCost, costCurrency)}</small>
        </div>
        <div className="billing-kpi">
          <TrendingUp size={18} />
          <span>Profit MTD</span>
          <strong>{currency(stats.monthProfit, revenueCurrency)}</strong>
          <small>
            {stats.profitAvailable
              ? `Gross profit ${currency(stats.grossProfit, revenueCurrency)}`
              : 'Unavailable without currency conversion'}
          </small>
        </div>
        <div className="billing-kpi">
          <CreditCard size={18} />
          <span>Active Subscriptions</span>
          <strong>{Number(stats.activeSubscriptions || 0).toLocaleString()}</strong>
          <small>{Number(stats.paidPlanUsers || 0).toLocaleString()} users on paid plans</small>
        </div>
      </div>

      <div className="billing-grid">
        <section className="billing-card">
          <div className="billing-card-header">
            <h2>Provider Cost by Model</h2>
            <span>Actual recorded API costs - last 30 days</span>
          </div>
          <div className="breakdown-list">
            {breakdown.length > 0 ? breakdown.map((item: any) => (
              <div className="breakdown-item" key={item.type}>
                <div className="breakdown-row">
                  <div className="item-info">
                    <span className="item-color" style={{ background: item.color }} />
                    <div>
                      <strong>{item.type}</strong>
                      <small>{Number(item.totalActions || 0).toLocaleString()} actions</small>
                    </div>
                  </div>
                  <span className="item-price">{currency(item.providerCost, item.costCurrency || costCurrency)}</span>
                </div>
                <div className="item-bar">
                  <div
                    className="item-bar-fill"
                    style={{
                      width: `${Math.min(100, (Number(item.providerCost || 0) / maxBreakdownCost) * 100)}%`,
                      background: item.color
                    }}
                  />
                </div>
              </div>
            )) : (
              <p className="empty-copy">No usage costs recorded in the last 30 days.</p>
            )}
          </div>
        </section>

        <section className="billing-card">
          <div className="billing-card-header">
            <h2>Plans</h2>
            <span>Current active users</span>
          </div>
          <div className="plan-list">
            {plans.map((plan: any) => {
              const percent = totalPlans > 0 ? (Number(plan.count || 0) / totalPlans) * 100 : 0;
              return (
                <div className="plan-row" key={plan.plan}>
                  <div>
                    <strong>{plan.plan}</strong>
                    <small>{Number(plan.count || 0).toLocaleString()} users</small>
                  </div>
                  <div className="plan-meter">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
            {plans.length === 0 && <p className="empty-copy">No active users or plans found.</p>}
          </div>
        </section>
      </div>

      <div className="billing-grid" style={{ marginTop: '24px' }}>
        <section className="billing-card" style={{ gridColumn: '1 / -1' }}>
          <div className="billing-card-header">
            <h2>Revenue Breakdown by Source</h2>
            <span>Completed payments by type (Subscriptions vs Add-ons vs PAYG)</span>
          </div>
          <div className="status-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginTop: '16px' }}>
            {revenueBySource.map((row: any) => (
              <div className="status-tile" key={row.source || 'general'} style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <strong style={{ fontSize: '1.1rem', textTransform: 'capitalize', display: 'block', color: '#0f172a' }}>{row.source || 'General'}</strong>
                <small style={{ color: '#64748b', display: 'block', margin: '4px 0 8px 0' }}>{Number(row.count || 0).toLocaleString()} transactions</small>
                <b style={{ fontSize: '1.3rem', color: '#10b981' }}>{currency(row.revenue, revenueCurrency)}</b>
              </div>
            ))}
            {revenueBySource.length === 0 && <p className="empty-copy">No completed payments recorded.</p>}
          </div>
        </section>
      </div>

      <div className="billing-grid secondary">
        <section className="billing-card">
          <div className="billing-card-header">
            <h2>Payment Status</h2>
            <span>All transactions</span>
          </div>
          <div className="status-grid">
            {statusRows.map((row: any) => (
              <div className="status-tile" key={row.status}>
                <span className={`status-dot ${row.status}`} />
                <strong>{row.status}</strong>
                <small>{Number(row.count || 0).toLocaleString()} payments</small>
                <b>{currency(row.amount, revenueCurrency)}</b>
              </div>
            ))}
            {statusRows.length === 0 && <p className="empty-copy">No payments found for {revenueCurrency}.</p>}
          </div>
        </section>

        <section className="billing-card transactions-card">
          <div className="billing-card-header">
            <h2>Recent Transactions</h2>
            <span>{transactions.length} latest</span>
          </div>
          <div className="transactions-table-wrap">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>User</th>
                  <th>Amount</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{formatDate(transaction.created_at)}</td>
                    <td>
                      <div className="transaction-user">
                        <strong>{transaction.name || 'No name'}</strong>
                        <span>{transaction.email}</span>
                      </div>
                    </td>
                    <td>{currency(Number(transaction.amount || 0) / 100, transaction.currency || 'USD')}</td>
                    <td>{transaction.payment_type || 'payment'}</td>
                    <td>
                      <span className={`payment-badge ${transaction.status}`}>
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="empty-cell">No transactions found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Billing;
