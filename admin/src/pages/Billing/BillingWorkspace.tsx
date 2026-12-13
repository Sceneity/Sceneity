import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Coins,
  CreditCard,
  Download,
  DollarSign,
  RefreshCw,
  Repeat2,
  ReceiptText,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { API_URL, adminApi, formatNumber } from '../../utils/adminApi';
import './Billing.css';

const EMPTY_LIST: any[] = [];

const money = (value: unknown, currency = 'USD') => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  } catch {
    return `${currency || 'USD'} ${Number(value || 0).toFixed(2)}`;
  }
};

const dateTime = (value?: string | number | Date | null) => value ? new Date(value).toLocaleString() : '—';
const title = (value: unknown) => String(value || 'unknown').replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
const queryString = (values: Record<string, unknown>) => {
  const query = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined && value !== 'all') query.set(key, String(value));
  });
  const encoded = query.toString();
  return encoded ? `?${encoded}` : '';
};

const Metric = ({ icon: Icon, label, value, hint, tone = '' }: { icon: React.ComponentType<{ size?: number }>; label: string; value: string | number; hint: string; tone?: string }) => (
  <div className={`billing-kpi ${tone}`}>
    <Icon size={18} />
    <span>{label}</span>
    <strong>{value}</strong>
    <small>{hint}</small>
  </div>
);

const Badge = ({ value }: { value: unknown }) => <span className={`payment-badge ${String(value || '').toLowerCase()}`}>{title(value)}</span>;

const Pager = ({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) => (
  <div className="billing-pager">
    <button className="btn btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page} of {Math.max(1, pages)}</span>
    <button className="btn btn-secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
  </div>
);

const BillingWorkspace = () => {
  const { token } = useAuth();
  const [tab, setTab] = useState('overview');
  const [billing, setBilling] = useState<any>(null);
  const [payments, setPayments] = useState<{ transactions: any[]; page: number; pages: number; total: number }>({ transactions: [], page: 1, pages: 1, total: 0 });
  const [subscriptions, setSubscriptions] = useState<{ subscriptions: any[]; page: number; pages: number; total: number }>({ subscriptions: [], page: 1, pages: 1, total: 0 });
  const [selectedCurrency, setSelectedCurrency] = useState('');
  const [paymentFilters, setPaymentFilters] = useState({ search: '', status: 'all', provider: 'all', source: 'all', page: 1 });
  const [subscriptionFilters, setSubscriptionFilters] = useState({ search: '', status: 'all', provider: 'all', plan: 'all', page: 1 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchWorkspace = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError('');

      const statsQuery = queryString({ currency: selectedCurrency });
      const paymentQuery = queryString({
        ...paymentFilters,
        currency: selectedCurrency,
        limit: 50
      });
      const subscriptionQuery = queryString({ ...subscriptionFilters, limit: 50 });
      const [statsData, paymentData, subscriptionData] = await Promise.all([
        adminApi(`/admin/billing/stats${statsQuery}`, { token, cache: 'no-store' }),
        adminApi(`/admin/billing/transactions${paymentQuery}`, { token, cache: 'no-store' }),
        adminApi(`/admin/billing/subscriptions${subscriptionQuery}`, { token, cache: 'no-store' })
      ]);

      setBilling(statsData);
      setPayments(paymentData);
      setSubscriptions(subscriptionData);
      if (!selectedCurrency && statsData.currency) setSelectedCurrency(statsData.currency);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load billing administration data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [paymentFilters, selectedCurrency, subscriptionFilters, token]);

  useEffect(() => {
    if (!token) return undefined;
    const request = window.setTimeout(() => fetchWorkspace(), 150);
    return () => window.clearTimeout(request);
  }, [token, fetchWorkspace]);

  useEffect(() => {
    if (!token) return undefined;
    const timer = window.setInterval(() => fetchWorkspace(true), 60_000);
    return () => window.clearInterval(timer);
  }, [token, fetchWorkspace]);

  const downloadExport = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/billing/export${queryString({ currency: selectedCurrency })}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Billing export failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `billing-${(selectedCurrency || 'all').toLowerCase()}-export.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Billing export failed');
    }
  };

  const stats = billing?.stats || {};
  const currency = billing?.currency || selectedCurrency || 'USD';
  const costCurrency = billing?.costCurrency || 'USD';
  const sources = billing?.revenueBySource || EMPTY_LIST;
  const providerRows = billing?.providerBreakdown || EMPTY_LIST;
  const planRows = billing?.plans || EMPTY_LIST;
  const subscriptionPlans = billing?.subscriptionAnalytics?.plans || EMPTY_LIST;
  const creditCommerce = billing?.creditCommerce || EMPTY_LIST;
  const catalog = billing?.catalog || {};
  const productSales = billing?.productSales || EMPTY_LIST;
  const sourceMap = useMemo(() => Object.fromEntries(sources.map((item: any) => [item.source, item])), [sources]);
  const productSalesMap = useMemo(() => Object.fromEntries(productSales.map((item: any) => [item.product_id, item])), [productSales]);
  const providerOptions: string[] = useMemo(() => [...new Set<string>(providerRows.map((item: any) => String(item.provider || '')).filter(Boolean))], [providerRows]);
  const subscriptionProviders: string[] = useMemo(() => [...new Set<string>(subscriptionPlans.map((item: any) => String(item.provider || '')).filter(Boolean))], [subscriptionPlans]);

  if (loading && !billing) {
    return <div className="billing-state"><RefreshCw className="animate-spin" size={24} /> Loading billing workspace...</div>;
  }

  return (
    <div className="billing-page">
      <div className="page-header billing-header">
        <div>
          <h1 className="page-title">Billing & Revenue</h1>
          <p className="billing-updated">
            Subscriptions, PAYG services, credit add-ons, provider payments and profitability
            {billing?.meta?.generatedAt ? ` · Updated ${dateTime(billing.meta.generatedAt)}` : ''}
          </p>
        </div>
        <div className="billing-actions">
          <label className="billing-currency-select">
            <span>Currency</span>
            <select value={currency} onChange={(event) => setSelectedCurrency(event.target.value)}>
              {(billing?.availableCurrencies || [currency]).map((code: string) => <option value={code} key={code}>{code}</option>)}
            </select>
          </label>
          <button className="btn btn-secondary" onClick={() => fetchWorkspace(true)} disabled={refreshing}>
            <RefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
          <button className="btn btn-primary" onClick={downloadExport}><Download size={14} /> Export</button>
        </div>
      </div>

      {error && <div className="billing-error"><AlertTriangle size={16} />{error}</div>}

      <div className="billing-tabs" role="tablist">
        {([
          ['overview', TrendingUp, 'Overview'],
          ['subscriptions', Repeat2, 'Subscriptions'],
          ['credits', Coins, 'PAYG & Add-ons'],
          ['payments', ReceiptText, 'All Payments']
        ] as const).map(([id, Icon, label]) => (
          <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="billing-kpis billing-kpis-wide">
            <Metric icon={DollarSign} label="Revenue MTD" value={money(stats.monthRevenue, currency)} hint={`${Number(stats.revenueGrowth || 0).toFixed(1)}% vs previous month`} />
            <Metric icon={Wallet} label="Provider Cost MTD" value={money(stats.monthProviderCost, costCurrency)} hint={`${money(stats.monthProfit, currency)} estimated profit`} />
            <Metric icon={Repeat2} label="MRR" value={money(stats.mrr, 'USD')} hint={`${money(stats.arr, 'USD')} annualized run rate`} />
            <Metric icon={CreditCard} label="Active Subscriptions" value={formatNumber(stats.activeSubscriptions)} hint={`${formatNumber(stats.renewalsDue7d)} renewals due in 7 days`} />
            <Metric icon={Coins} label="PAYG Revenue" value={money(stats.paygRevenue, currency)} hint={`${formatNumber(sourceMap.payg?.count)} completed purchases`} />
            <Metric icon={Wallet} label="Add-on Revenue" value={money(stats.addonRevenue, currency)} hint={`${formatNumber(sourceMap.addon?.count)} completed purchases`} />
            <Metric icon={TrendingDown} label="Churn 30d" value={`${Number(stats.churnRate || 0).toFixed(2)}%`} hint={`${formatNumber(stats.subscriptionsAtRisk)} subscriptions at risk`} tone={Number(stats.churnRate || 0) > 5 ? 'danger' : ''} />
            <Metric icon={Users} label="Paid Users" value={formatNumber(stats.paidPlanUsers)} hint={`${formatNumber(stats.totalActiveUsers)} total active users`} />
          </div>

          <div className="billing-grid">
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>Revenue by Product</h2><span>Completed payments classified from payment metadata</span></div></div>
              <div className="commerce-grid">
                {sources.map((item: any) => (
                  <div className="commerce-tile" key={item.source}>
                    <span>{title(item.source)}</span>
                    <strong>{money(item.revenue, currency)}</strong>
                    <small>{formatNumber(item.count)} transactions</small>
                  </div>
                ))}
                {!sources.length && <p className="empty-copy">No completed payment revenue yet.</p>}
              </div>
            </section>
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>Payment Providers</h2><span>Completion and failure health</span></div></div>
              <div className="provider-list">
                {providerRows.map((item: any) => (
                  <div className="provider-row" key={item.provider}>
                    <div><strong>{title(item.provider)}</strong><small>{formatNumber(item.payments)} payments</small></div>
                    <div><b>{money(item.revenue, currency)}</b><small>{formatNumber(item.failed)} failed · {formatNumber(item.pending)} pending</small></div>
                  </div>
                ))}
                {!providerRows.length && <p className="empty-copy">No provider payments found.</p>}
              </div>
            </section>
          </div>

          <div className="billing-grid secondary">
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>User Plan Distribution</h2><span>Current account tiers</span></div></div>
              <div className="plan-list">
                {planRows.map((item: any) => (
                  <div className="plan-row" key={item.plan}><div><strong>{title(item.plan)}</strong><small>{formatNumber(item.count)} users</small></div><div className="plan-meter"><span style={{ width: `${Math.min(100, Number(item.count || 0) / Math.max(1, Number(stats.totalActiveUsers || 1)) * 100)}%` }} /></div></div>
                ))}
              </div>
            </section>
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>Provider Cost by Model</h2><span>Recorded API cost during the last 30 days</span></div></div>
              <div className="provider-list">
                {(billing?.breakdown || []).slice(0, 8).map((item: any) => (
                  <div className="provider-row" key={item.type}><div><strong>{item.type}</strong><small>{formatNumber(item.totalActions)} actions</small></div><b>{money(item.providerCost, item.costCurrency || costCurrency)}</b></div>
                ))}
                {!billing?.breakdown?.length && <p className="empty-copy">No provider costs recorded.</p>}
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'subscriptions' && (
        <>
          <div className="billing-kpis">
            <Metric icon={Repeat2} label="Monthly Recurring Revenue" value={money(stats.mrr, 'USD')} hint="Normalized monthly plan value" />
            <Metric icon={TrendingUp} label="Annual Run Rate" value={money(stats.arr, 'USD')} hint="MRR × 12" />
            <Metric icon={Users} label="New in 30 Days" value={formatNumber(stats.newSubscriptions30d)} hint={`${formatNumber(stats.activeSubscriptions)} currently active`} />
            <Metric icon={CalendarClock} label="Renewals Due" value={formatNumber(stats.renewalsDue7d)} hint={`${formatNumber(stats.subscriptionsAtRisk)} at risk`} />
          </div>

          <section className="billing-card">
            <div className="billing-card-header"><div><h2>Subscription Plans</h2><span>Configured customer offerings</span></div></div>
            <div className="catalog-grid">
              {(catalog.plans || []).map((plan: any) => (
                <article className="catalog-card" key={plan.id}>
                  <div><strong>{plan.name}</strong>{plan.popular && <Badge value="popular" />}</div>
                  <b>{money(plan.price, 'USD')}<small>/month</small></b>
                  <span>{formatNumber(plan.credits)} credits · {money(plan.priceYearly, 'USD')}/year</span>
                </article>
              ))}
            </div>
          </section>

          <section className="billing-card">
            <div className="billing-card-header"><div><h2>All Subscriptions</h2><span>{formatNumber(subscriptions.total)} records</span></div></div>
            <div className="billing-filterbar">
              <label className="billing-search"><Search size={15} /><input placeholder="Search customer or subscription ID" value={subscriptionFilters.search} onChange={(event) => setSubscriptionFilters((old) => ({ ...old, search: event.target.value, page: 1 }))} /></label>
              <select value={subscriptionFilters.status} onChange={(event) => setSubscriptionFilters((old) => ({ ...old, status: event.target.value, page: 1 }))}>
                <option value="all">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="past_due">Past due</option><option value="cancelled">Cancelled</option>
              </select>
              <select value={subscriptionFilters.provider} onChange={(event) => setSubscriptionFilters((old) => ({ ...old, provider: event.target.value, page: 1 }))}>
                <option value="all">All providers</option>{subscriptionProviders.map((provider) => <option key={provider} value={provider}>{title(provider)}</option>)}
              </select>
              <select value={subscriptionFilters.plan} onChange={(event) => setSubscriptionFilters((old) => ({ ...old, plan: event.target.value, page: 1 }))}>
                <option value="all">All plans</option>{(catalog.plans || []).map((plan: any) => <option value={plan.id} key={plan.id}>{plan.name}</option>)}
              </select>
            </div>
            <div className="transactions-table-wrap">
              <table className="transactions-table billing-detail-table">
                <thead><tr><th>Customer</th><th>Plan</th><th>Provider</th><th>Status</th><th>Credits</th><th>Next billing</th><th>Period end</th></tr></thead>
                <tbody>
                  {(subscriptions.subscriptions || []).map((item: any) => (
                    <tr key={item.id}>
                      <td><div className="transaction-user"><strong>{item.name || 'No name'}</strong><span>{item.email}</span></div></td>
                      <td>{title(item.plan)}<small className="table-subtext">{title(item.billing_period)}</small></td>
                      <td>{title(item.provider)}<small className="table-subtext mono">{item.provider_subscription_id || '—'}</small></td>
                      <td><Badge value={item.status} />{item.cancel_at_period_end && <small className="table-subtext warning">Cancels at period end</small>}</td>
                      <td>{formatNumber(item.plan_credits)}</td><td>{dateTime(item.next_billing_date)}</td><td>{dateTime(item.current_period_end)}</td>
                    </tr>
                  ))}
                  {!subscriptions.subscriptions?.length && <tr><td colSpan={7} className="empty-cell">No subscriptions match these filters.</td></tr>}
                </tbody>
              </table>
            </div>
            <Pager page={subscriptions.page || 1} pages={subscriptions.pages || 1} onChange={(page: number) => setSubscriptionFilters((old) => ({ ...old, page }))} />
          </section>
        </>
      )}

      {tab === 'credits' && (
        <>
          <div className="billing-kpis">
            <Metric icon={Coins} label="PAYG Revenue" value={money(stats.paygRevenue, currency)} hint={`${formatNumber(sourceMap.payg?.count)} purchases`} />
            <Metric icon={Wallet} label="Add-on Revenue" value={money(stats.addonRevenue, currency)} hint={`${formatNumber(sourceMap.addon?.count)} purchases`} />
            <Metric icon={CreditCard} label="PAYG Credits Granted" value={formatNumber(creditCommerce.filter((row: any) => row.source === 'payg').reduce((sum: number, row: any) => sum + row.creditsGranted, 0))} hint="Service-restricted wallet credits" />
            <Metric icon={TrendingUp} label="Add-on Credits Granted" value={formatNumber(creditCommerce.filter((row: any) => row.source === 'addon').reduce((sum: number, row: any) => sum + row.creditsGranted, 0))} hint="General wallet top-ups" />
          </div>

          <section className="billing-card">
            <div className="billing-card-header"><div><h2>PAYG Services</h2><span>Available service-specific packages and live wallet consumption</span></div></div>
            <div className="catalog-grid payg-catalog">
              {(catalog.paygServices || []).map((service: any) => {
                const commerce = creditCommerce.find((row: any) => row.source === 'payg' && row.service === service.id);
                return (
                  <article className="catalog-card" key={service.id}>
                    <div><strong>{service.name}</strong><Badge value="payg" /></div>
                    <p>{service.description}</p>
                    <span>{service.packages?.length || 0} packages · Base cost {formatNumber(service.baseCredits)} credits</span>
                    <div className="catalog-stats"><b>{formatNumber(commerce?.customers)} customers</b><b>{formatNumber(commerce?.creditsConsumed)} used</b></div>
                  </article>
                );
              })}
            </div>
          </section>

          <div className="billing-grid">
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>Credit Add-ons</h2><span>General wallet top-up catalog</span></div></div>
              <div className="addon-list">
                {(catalog.addOns || []).map((addon: any) => {
                  const sale = productSalesMap[addon.id];
                  return <div className="addon-row" key={addon.id}><div><strong>{addon.label}</strong><small>{addon.custom ? 'Customer-selected amount' : `${money(addon.price, 'USD')} · ${money(addon.perCredit, 'USD')}/credit`}</small></div><div><b>{formatNumber(sale?.sales)} sales</b><small>{money(sale?.revenue, currency)}</small></div></div>;
                })}
              </div>
            </section>
            <section className="billing-card">
              <div className="billing-card-header"><div><h2>Credit Wallet Analytics</h2><span>Granted, consumed and remaining by source</span></div></div>
              <div className="transactions-table-wrap">
                <table className="transactions-table"><thead><tr><th>Source</th><th>Service</th><th>Customers</th><th>Granted</th><th>Used</th><th>Remaining</th></tr></thead><tbody>
                  {creditCommerce.map((item: any) => <tr key={`${item.source}-${item.service}`}><td><Badge value={item.source} /></td><td>{title(item.service)}</td><td>{formatNumber(item.customers)}</td><td>{formatNumber(item.creditsGranted)}</td><td>{formatNumber(item.creditsConsumed)}</td><td>{formatNumber(item.creditsRemaining)}</td></tr>)}
                  {!creditCommerce.length && <tr><td colSpan={6} className="empty-cell">No PAYG or add-on grants have been completed.</td></tr>}
                </tbody></table>
              </div>
            </section>
          </div>
        </>
      )}

      {tab === 'payments' && (
        <>
          <div className="billing-kpis">
            <Metric icon={ReceiptText} label="Completed" value={formatNumber(stats.completedPayments)} hint={money(stats.totalRevenue, currency)} />
            <Metric icon={CalendarClock} label="Pending" value={formatNumber(stats.pendingPayments)} hint={money(stats.pendingRevenue, currency)} />
            <Metric icon={AlertTriangle} label="Failed" value={formatNumber(stats.failedPayments)} hint="Review provider and webhook logs" tone={Number(stats.failedPayments) ? 'danger' : ''} />
            <Metric icon={CreditCard} label="All Records" value={formatNumber(payments.total)} hint={`${providerRows.length} payment providers`} />
          </div>
          <section className="billing-card">
            <div className="billing-card-header"><div><h2>All Payments</h2><span>Subscriptions, PAYG, add-ons, pending and failed attempts</span></div></div>
            <div className="billing-filterbar">
              <label className="billing-search"><Search size={15} /><input placeholder="Search user, order or payment ID" value={paymentFilters.search} onChange={(event) => setPaymentFilters((old) => ({ ...old, search: event.target.value, page: 1 }))} /></label>
              <select value={paymentFilters.source} onChange={(event) => setPaymentFilters((old) => ({ ...old, source: event.target.value, page: 1 }))}><option value="all">All products</option><option value="subscription">Subscriptions</option><option value="payg">PAYG</option><option value="addon">Add-ons</option></select>
              <select value={paymentFilters.status} onChange={(event) => setPaymentFilters((old) => ({ ...old, status: event.target.value, page: 1 }))}><option value="all">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select>
              <select value={paymentFilters.provider} onChange={(event) => setPaymentFilters((old) => ({ ...old, provider: event.target.value, page: 1 }))}><option value="all">All providers</option>{providerOptions.map((provider) => <option key={provider} value={provider}>{title(provider)}</option>)}</select>
            </div>
            <div className="transactions-table-wrap">
              <table className="transactions-table billing-detail-table">
                <thead><tr><th>Date</th><th>Customer</th><th>Product</th><th>Provider</th><th>Reference</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {(payments.transactions || []).map((item: any) => (
                    <tr key={item.id}>
                      <td>{dateTime(item.created_at)}</td>
                      <td><div className="transaction-user"><strong>{item.name || 'No name'}</strong><span>{item.email}</span></div></td>
                      <td><Badge value={item.source} /><small className="table-subtext">{item.metadata?.plan || item.payment_type}</small></td>
                      <td>{title(item.provider)}<small className="table-subtext">{item.auto_renew ? 'Auto-renew' : 'One-time'}</small></td>
                      <td className="mono">{item.provider_payment_id || item.provider_order_id || '—'}</td>
                      <td><strong>{money(Number(item.amount || 0) / 100, item.currency || currency)}</strong></td>
                      <td><Badge value={item.status} />{item.invoice_url && <a className="invoice-link" href={item.invoice_url} target="_blank" rel="noreferrer">Invoice</a>}</td>
                    </tr>
                  ))}
                  {!payments.transactions?.length && <tr><td colSpan={7} className="empty-cell">No payments match these filters.</td></tr>}
                </tbody>
              </table>
            </div>
            <Pager page={payments.page || 1} pages={payments.pages || 1} onChange={(page: number) => setPaymentFilters((old) => ({ ...old, page }))} />
          </section>
        </>
      )}
    </div>
  );
};

export default BillingWorkspace;
