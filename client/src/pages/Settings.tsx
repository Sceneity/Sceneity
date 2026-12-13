import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiX,
  FiUser,
  FiSettings,
  FiBarChart2,
  FiCreditCard,
  FiMail,
  FiCalendar,
  FiLogOut,
  FiChevronRight,
  FiZap,
  FiMessageSquare,
  FiArrowRight,
  FiTrash2,
  FiCheck,
  FiClock,
  FiImage,
  FiAlertTriangle,
  FiSearch,
  FiMessageCircle,
  FiVideo,
  FiLoader,
} from "react-icons/fi";
import { useBillingInfoQuery } from "../hooks/useQueryHooks";
import {
  getUsageSummary,
  getUsageLogs,
} from "../services/usageService";
import { PRICING_TIERS } from "../config/pricing";
import apiClient from "../services/apiClient";
import { cancelSubscription } from "../services/billingService";
import "./Settings.css";

const capitalizeWords = (str: any) => {
  if (!str) return "";
  return str
    .split(" ")
    .map((word: any) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

const formatCreditValue = (value: any) => Number(value || 0).toLocaleString();

const UsageTab = ({
  billingInfo,
  usageSummary,
  usageLogs,
  loading,
  userPlan,
  onManagePlan,
  onBuyCredits,
}: any) => {
  const tier = (
    usageSummary?.plan?.id ||
    billingInfo?.tier ||
    userPlan ||
    "free"
  ).toLowerCase();
  const tierConfig = (PRICING_TIERS as Record<string, any>)[tier.toUpperCase()] || PRICING_TIERS.FREE;
  const creditSummary = usageSummary?.credits || {};
  const planSummary = usageSummary?.plan || {};
  const paygSummary = usageSummary?.payAsYouGo || {};

  const planAllowance =
    creditSummary.planCredits ??
    planSummary.allowanceCredits ??
    billingInfo?.limits?.monthlyCredits ??
    billingInfo?.limits?.dailyCredits ??
    tierConfig.monthlyCredits ??
    tierConfig.credits ??
    0;
  const purchasedCredits =
    creditSummary.purchasedCredits ??
    (creditSummary.addonCredits || 0) + (creditSummary.paygCredits || 0);
  const totalCredits =
    creditSummary.estimatedTotalAvailable || planAllowance + purchasedCredits;
  const hasServerBalance =
    usageSummary?.credits &&
    Number.isFinite(Number(creditSummary.currentBalance)) &&
    Number(creditSummary.currentBalance) > 0;
  const currentCredits =
    billingInfo?.credits === -1
      ? -1
      : hasServerBalance
        ? Number(creditSummary.currentBalance)
        : Math.max(0, totalCredits - Number(creditSummary.usedCredits || 0));
  const creditsUsed = Number(creditSummary.usedCredits || 0);
  const creditPercentage =
    totalCredits > 0 ? Math.min((creditsUsed / totalCredits) * 100, 100) : 0;
  const creditCycleLabel =
    tier === "free" ? "daily allowance" : "monthly allowance";
  const activePlanName =
    planSummary.name || tierConfig.name || capitalizeWords(tier);
  const activePlanPrice = planSummary.price ?? tierConfig.price ?? 0;
  const activePlanResetDate =
    planSummary.nextCreditReset || planSummary.expiresAt || null;
  const activePlanResetLabel = planSummary.expiresAt ? "Renews" : "Next reset";

  const paygBreakdown = paygSummary.breakdown || {};
  const imgPurchased = Number(paygBreakdown.image?.purchased || 0);
  const imgUsed = Number(paygBreakdown.image?.used || 0);
  const imgPercentage = imgPurchased > 0 ? Math.min((imgUsed / imgPurchased) * 100, 100) : 0;

  const vidPurchased = Number(paygBreakdown.video?.purchased || 0);
  const vidUsed = Number(paygBreakdown.video?.used || 0);
  const vidPercentage = vidPurchased > 0 ? Math.min((vidUsed / vidPurchased) * 100, 100) : 0;

  const audPurchased = Number(paygBreakdown.audio?.purchased || 0);
  const audUsed = Number(paygBreakdown.audio?.used || 0);
  const audPercentage = audPurchased > 0 ? Math.min((audUsed / audPurchased) * 100, 100) : 0;

  const chatPurchased = Number(paygBreakdown.chat?.purchased || 0);
  const chatUsed = Number(paygBreakdown.chat?.used || 0);
  const chatPercentage = chatPurchased > 0 ? Math.min((chatUsed / chatPurchased) * 100, 100) : 0;

  if (loading) {
    return (
      <div className="sp-loading-container">
        <div className="sp-loading-spinner"></div>
        <span>Loading usage data...</span>
      </div>
    );
  }

  return (
    <div className="sp-tab-content">
      <div className="sp-header-row">
        <div>
          <h3 className="sp-title">Usage & Credits</h3>
          <p className="sp-subtitle">Monitor plan allowance, PAYG, and credit consumption.</p>
        </div>
        <button type="button" className="sp-btn outline" onClick={onManagePlan}>
          Manage Plan
        </button>
      </div>

      {/* Grid: Plan & Remaining Credits */}
      <div className="sp-grid-2">
        <div className="sp-card">
          <div className="sp-card-badge-row">
            <span className="sp-label">Active Subscription</span>
            <span className="sp-badge success">Active</span>
          </div>
          <div className="sp-plan-heading" style={{ color: tierConfig.color }}>
            {activePlanName}
          </div>
          <div className="sp-plan-price-text">
            ${activePlanPrice}<span>/month</span>
          </div>
          <div className="sp-meta-list">
            <div className="sp-meta-item">
              <span className="sp-meta-k">Allowance</span>
              <strong className="sp-meta-v">{formatCreditValue(planAllowance)} credits</strong>
            </div>
            <div className="sp-meta-item">
              <span className="sp-meta-k">Cycle</span>
              <strong className="sp-meta-v">{creditCycleLabel}</strong>
            </div>
            {activePlanResetDate && (
              <div className="sp-meta-item">
                <span className="sp-meta-k">{activePlanResetLabel}</span>
                <strong className="sp-meta-v">
                  {new Date(activePlanResetDate).toLocaleDateString()}
                </strong>
              </div>
            )}
          </div>
        </div>

        <div className="sp-card">
          <div className="sp-card-badge-row">
            <span className="sp-label">Available Balance</span>
            <span className="sp-badge neutral">
              {currentCredits === -1
                ? "Unlimited"
                : `${Math.max(0, Math.round(100 - creditPercentage))}% left`}
            </span>
          </div>
          <div className="sp-metric-huge">
            {currentCredits === -1
              ? "Unlimited"
              : formatCreditValue(Math.max(0, currentCredits))}
          </div>
          <div className="sp-metric-sub">
            {formatCreditValue(creditsUsed)} used of {formatCreditValue(totalCredits)} total
          </div>
          <div className="sp-progress-track">
            <div
              className="sp-progress-bar"
              style={{
                width: `${currentCredits === -1 ? 0 : creditPercentage}%`,
              }}
            />
          </div>
          <button
            type="button"
            className="sp-btn primary full-width"
            style={{ marginTop: "14px" }}
            onClick={onBuyCredits ? onBuyCredits : () => window.location.assign("/pricing?tab=payg")}
          >
            Buy Credits
          </button>
        </div>
      </div>

      {/* Pay As You Go Breakdown */}
      <div className="sp-card">
        <h4 className="sp-section-heading">
          <FiBarChart2 size={16} color="#10b981" /> Pay As You Go Breakdown
        </h4>
        <p className="sp-card-desc">Credits purchased and consumed across AI services.</p>

        <div className="sp-payg-list">
          <div className="sp-payg-row">
            <div className="sp-payg-info">
              <span className="sp-payg-name">
                <FiImage color="#ec4899" /> Image Generation
              </span>
              <span className="sp-payg-stats">
                {formatCreditValue(imgUsed)} / {formatCreditValue(imgPurchased)} credits ({Math.round(imgPercentage)}%)
              </span>
            </div>
            <div className="sp-progress-track small">
              <div className="sp-progress-bar" style={{ width: `${imgPercentage}%`, background: "#ec4899" }} />
            </div>
          </div>

          <div className="sp-payg-row">
            <div className="sp-payg-info">
              <span className="sp-payg-name">
                <FiVideo color="#8b5cf6" /> Video Generation
              </span>
              <span className="sp-payg-stats">
                {formatCreditValue(vidUsed)} / {formatCreditValue(vidPurchased)} credits ({Math.round(vidPercentage)}%)
              </span>
            </div>
            <div className="sp-progress-track small">
              <div className="sp-progress-bar" style={{ width: `${vidPercentage}%`, background: "#8b5cf6" }} />
            </div>
          </div>

          <div className="sp-payg-row">
            <div className="sp-payg-info">
              <span className="sp-payg-name">
                <FiZap color="#f59e0b" /> Audio & Voice Studio
              </span>
              <span className="sp-payg-stats">
                {formatCreditValue(audUsed)} / {formatCreditValue(audPurchased)} credits ({Math.round(audPercentage)}%)
              </span>
            </div>
            <div className="sp-progress-track small">
              <div className="sp-progress-bar" style={{ width: `${audPercentage}%`, background: "#f59e0b" }} />
            </div>
          </div>

          <div className="sp-payg-row">
            <div className="sp-payg-info">
              <span className="sp-payg-name">
                <FiMessageSquare color="#3b82f6" /> AI Chat Intelligence
              </span>
              <span className="sp-payg-stats">
                {formatCreditValue(chatUsed)} / {formatCreditValue(chatPurchased)} credits ({Math.round(chatPercentage)}%)
              </span>
            </div>
            <div className="sp-progress-track small">
              <div className="sp-progress-bar" style={{ width: `${chatPercentage}%`, background: "#3b82f6" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Credit Sources Grid */}
      <div className="sp-source-grid">
        <div className="sp-source-box">
          <span className="sp-source-label">Plan Allowance</span>
          <strong className="sp-source-value">{formatCreditValue(planAllowance)}</strong>
          <small>{creditCycleLabel}</small>
        </div>
        <div className="sp-source-box">
          <span className="sp-source-label">Pay As You Go</span>
          <strong className="sp-source-value">{formatCreditValue(creditSummary.paygCredits)}</strong>
          <small>{paygSummary.purchases || 0} purchases</small>
        </div>
        <div className="sp-source-box">
          <span className="sp-source-label">Add-ons</span>
          <strong className="sp-source-value">{formatCreditValue(creditSummary.addonCredits)}</strong>
          <small>Extra credits</small>
        </div>
        <div className="sp-source-box highlight">
          <span className="sp-source-label">Credits Used</span>
          <strong className="sp-source-value">{formatCreditValue(creditSummary.usedCredits)}</strong>
          <small>Past 30 days</small>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="sp-card sp-table-card">
        <div className="sp-card-padding">
          <h4 className="sp-section-heading">
            <FiClock size={16} /> Recent Activity
          </h4>
        </div>
        <div className="sp-table-scroll">
          <table className="sp-clean-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>Model</th>
                <th>Date</th>
                <th className="align-right">Credits</th>
              </tr>
            </thead>
            <tbody>
              {usageLogs && usageLogs.length > 0 ? (
                usageLogs.map((log: any) => (
                  <tr key={log.id}>
                    <td>
                      <span className={`sp-pill-tag ${log.type}`}>
                        {log.type}
                      </span>
                    </td>
                    <td>
                      <span className="sp-table-primary">{log.model || "System"}</span>
                    </td>
                    <td>
                      <span className="sp-table-secondary">
                        {new Date(log.created_at).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="align-right">
                      <strong className="sp-credit-deduction">-{log.credits_used}</strong>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="sp-empty-cell">
                    No recent activity logs found.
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

function UsageWrapper({ userPlan, onClose }: any) {
  const navigate = useNavigate();
  const [usageSummary, setUsageSummary] = useState<any>(null);
  const [usageLogs, setUsageLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: billingData, isLoading: billingLoading } =
    useBillingInfoQuery();
  const billingInfo = billingData?.billing;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [summary, logs] = await Promise.all([
        getUsageSummary(),
        getUsageLogs(15),
      ]);

      if (summary?.summary) setUsageSummary(summary.summary);
      if (logs?.logs) setUsageLogs(logs.logs);
    } catch (error) {
      console.error("Error loading usage data:", error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const loadId = window.setTimeout(() => {
      loadData();
    }, 0);
    return () => window.clearTimeout(loadId);
  }, [loadData]);

  return (
    <UsageTab
      billingInfo={billingInfo}
      usageSummary={usageSummary}
      usageLogs={usageLogs}
      loading={loading || billingLoading}
      userPlan={userPlan}
      onManagePlan={() => {
        onClose?.();
        navigate("/pricing");
      }}
      onBuyCredits={() => {
        onClose?.();
        navigate("/pricing?tab=payg");
      }}
    />
  );
}

export default function SettingsPanel({
  isOpen,
  onClose,
  user,
  token,
  activeTab = "account",
  onTabChange,
  onLogout,
  onUpdateProfile,
  onChangePassword,
  onClearHistory,
  history = [],
  onDeleteSingleChat,
}: any) {
  const navigate = useNavigate();
  const mobileTabsRef = useRef<any>(null);

  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editNameValue, setEditNameValue] = useState("");

  // Password change state
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Settings tab clear-history feedback
  const [historyCleared, setHistoryCleared] = useState(false);

  // History tab state
  const [historySearch, setHistorySearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [deletingChatId, setDeletingChatId] = useState<any>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearAllLoading, setClearAllLoading] = useState(false);
  const [clearAllDone, setClearAllDone] = useState(false);

  // Billing info
  const { data: billingData, isLoading: billingLoading, refetch: refetchBilling } =
    useBillingInfoQuery();
  const billingInfo = billingData?.billing;
  const [cancellingSubscription, setCancellingSubscription] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");

  // Keyboard Escape listener & Body scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: any) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Auto-scroll active tab pill into view horizontally on mobile
  useEffect(() => {
    if (mobileTabsRef.current) {
      const container = mobileTabsRef.current;
      const activePill = container.querySelector(".sp-mobile-tab-btn.active");
      if (activePill) {
        const pillLeft = activePill.offsetLeft;
        const pillWidth = activePill.offsetWidth;
        const containerWidth = container.clientWidth;
        const targetScrollLeft = pillLeft - (containerWidth / 2) + (pillWidth / 2);
        container.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: "smooth" });
      }
    }
  }, [activeTab]);

  const handleCancelSubscription = async () => {
    if (!window.confirm("Cancel automatic renewal? Your access will continue until the end of the paid period.")) return;
    setCancellingSubscription(true);
    setBillingMessage("");
    const result = await cancelSubscription();
    setCancellingSubscription(false);
    setBillingMessage(result.success
      ? `Renewal cancelled. Access continues until ${new Date(result.accessUntil).toLocaleDateString()}.`
      : result.error || "Unable to cancel the subscription.");
    if (result.success) await refetchBilling();
  };

  if (!isOpen) return null;

  const currentTier = (billingInfo?.tier || user?.plan || "free").toLowerCase();
  const tierConfig =
    (PRICING_TIERS as Record<string, any>)[currentTier.toUpperCase()] || PRICING_TIERS.FREE;
  const subscription = billingInfo?.subscription || null;
  const billingPayments = billingInfo?.payments || [];
  const subscriptionStatus = subscription?.status || (currentTier === "free" ? "inactive" : "active");
  const providerNames = (billingInfo?.paymentProviders || []).map((provider: any) =>
    provider === "paypal" ? "PayPal" : provider === "razorpay" ? "Razorpay" : capitalizeWords(provider),
  );
  const formatPaymentAmount = (payment: any) => new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: payment.currency || "USD",
  }).format(Number(payment.amount || 0) / 100);

  const startEditingProfile = () => {
    setEditNameValue(user?.name || "");
    setIsEditingProfile(true);
  };

  const handleUpdateProfile = async () => {
    if (onUpdateProfile) {
      await onUpdateProfile(editNameValue);
      setIsEditingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      alert("Please fill in both password fields");
      return;
    }
    if (newPassword.length < 6) {
      alert("New password must be at least 6 characters");
      return;
    }
    if (onChangePassword) {
      const success = await onChangePassword(currentPassword, newPassword);
      if (success) {
        setIsChangingPassword(false);
        setCurrentPassword("");
        setNewPassword("");
      }
    }
  };

  const navItems = [
    { id: "account", label: "Account", icon: FiUser },
    { id: "settings", label: "Settings", icon: FiSettings },
    { id: "usage", label: "Usage", icon: FiBarChart2 },
    { id: "billing", label: "Billing", icon: FiCreditCard },
    { id: "history", label: "History", icon: FiMessageCircle },
    { id: "search", label: "Search", icon: FiSearch },
  ];

  const filteredHistory = [...history]
    .filter(
      (c) =>
        !historySearch ||
        (c.title || "Chat").toLowerCase().includes(historySearch.toLowerCase()),
    )
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.updated_at || 0).getTime() -
        new Date(a.updatedAt || a.updated_at || 0).getTime(),
    );

  const handleDeleteSingle = async (chatId: any) => {
    setDeletingChatId(chatId);
    try {
      await onDeleteSingleChat?.(chatId);
    } finally {
      setDeletingChatId(null);
    }
  };

  const handleClearAll = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 4000);
      return;
    }
    setClearAllLoading(true);
    try {
      const ok = await onClearHistory?.();
      if (ok) {
        setClearAllDone(true);
        setConfirmClearAll(false);
        setTimeout(() => setClearAllDone(false), 2500);
      }
    } finally {
      setClearAllLoading(false);
    }
  };

  const handleSemanticSearch = async () => {
    if (!historySearch.trim() || !token) return;
    setIsSearching(true);
    try {
      const res = await apiClient.get("/search", {
        params: { query: historySearch },
      });
      setSearchResults(res.data || []);
    } catch (err) {
      console.error("Semantic search failed:", err);
    } finally {
      setIsSearching(false);
    }
  };

  const getTierColor = (tier: any) => {
    switch (tier) {
      case "pro":
        return "#8b5cf6";
      case "power":
        return "#f59e0b";
      case "basic":
        return "#3b82f6";
      case "admin":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  return (
    <div className="sp-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true">
      <div className="sp-container" onClick={(e) => e.stopPropagation()}>
        {/* Desktop Close Button */}
        <button
          type="button"
          className="sp-close-btn"
          onClick={onClose}
          aria-label="Close settings"
        >
          <FiX size={18} />
        </button>

        {/* ─── Mobile Header ─── */}
        <header className="sp-mobile-topbar">
          <div className="sp-mobile-topbar-title">
            <h2>Settings</h2>
            {user && (
              <span
                className="sp-mobile-tier-badge"
                style={{
                  backgroundColor: `${getTierColor(currentTier)}16`,
                  color: getTierColor(currentTier),
                  border: `1px solid ${getTierColor(currentTier)}30`,
                }}
              >
                {capitalizeWords(currentTier)}
              </span>
            )}
          </div>
          <button
            type="button"
            className="sp-mobile-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <FiX size={18} />
          </button>
        </header>

        {/* ─── Mobile Tab Pills ─── */}
        <nav className="sp-mobile-tab-bar" ref={mobileTabsRef} aria-label="Settings tabs">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sp-mobile-tab-btn ${isActive ? "active" : ""}`}
                onClick={() => onTabChange(item.id)}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ─── Desktop Left Navigation Sidebar ─── */}
        <aside className="sp-desktop-nav">
          <h2 className="sp-nav-title">Settings</h2>

          {user && (
            <div className="sp-user-card">
              <div
                className="sp-user-avatar"
                style={{
                  background:
                    currentTier === "free"
                      ? undefined
                      : `linear-gradient(135deg, ${getTierColor(currentTier)} 0%, #1e293b 100%)`,
                }}
              >
                {user.name?.[0]?.toUpperCase() ||
                  user.email?.[0]?.toUpperCase() ||
                  "U"}
              </div>
              <div className="sp-user-details">
                <span className="sp-user-name">
                  {capitalizeWords(user.name) ||
                    capitalizeWords(user.email?.split("@")[0]) ||
                    "User"}
                </span>
                <span className="sp-user-email">{user.email}</span>
                <span
                  className="sp-user-tier-tag"
                  style={{ color: getTierColor(currentTier) }}
                >
                  {capitalizeWords(currentTier)} Plan
                </span>
              </div>
            </div>
          )}

          <ul className="sp-nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sp-nav-item ${isActive ? "active" : ""}`}
                    onClick={() => onTabChange(item.id)}
                  >
                    <Icon className="sp-nav-icon" size={17} />
                    <span className="sp-nav-label">{item.label}</span>
                    <FiChevronRight className="sp-nav-arrow" size={15} />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="sp-nav-footer">
            {user ? (
              <button
                type="button"
                className="sp-nav-item logout"
                onClick={() => {
                  onLogout?.();
                  onClose();
                }}
              >
                <FiLogOut className="sp-nav-icon" size={17} />
                <span>Log out</span>
              </button>
            ) : (
              <button
                type="button"
                className="sp-nav-item"
                onClick={() => {
                  onClose();
                  navigate("/auth?mode=login");
                }}
              >
                <FiUser className="sp-nav-icon" size={17} />
                <span>Log in / Sign up</span>
              </button>
            )}
          </div>
        </aside>

        {/* ─── Main Content Area ─── */}
        <main className="sp-content">
          {/* ── Account Tab ── */}
          {activeTab === "account" && user && (
            <div className="sp-tab-content">
              <div className="sp-header-row">
                <div>
                  <h3 className="sp-title">Account</h3>
                  <p className="sp-subtitle">Manage your personal profile and account credentials.</p>
                </div>
              </div>

              {/* Profile Card */}
              <div className="sp-card">
                <div className="sp-profile-header">
                  <div className="sp-profile-avatar">
                    {user.name?.[0]?.toUpperCase() ||
                      user.email?.[0]?.toUpperCase() ||
                      "U"}
                  </div>
                  <div className="sp-profile-meta">
                    <h4 className="sp-profile-title">
                      {capitalizeWords(user.name) ||
                        capitalizeWords(user.email?.split("@")[0])}
                    </h4>
                    <span
                      className="sp-badge"
                      style={{
                        backgroundColor: `${getTierColor(currentTier)}16`,
                        color: getTierColor(currentTier),
                        border: `1px solid ${getTierColor(currentTier)}35`,
                      }}
                    >
                      {capitalizeWords(currentTier)} Plan
                    </span>
                  </div>
                </div>

                <div className="sp-info-list">
                  <div className="sp-info-row">
                    <div className="sp-info-label-group">
                      <FiUser size={15} className="sp-info-icon" />
                      <span className="sp-info-k">Full Name</span>
                    </div>
                    <div className="sp-info-val-wrap">
                      {isEditingProfile ? (
                        <input
                          className="sp-input"
                          value={editNameValue}
                          onChange={(e) => setEditNameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdateProfile();
                            if (e.key === "Escape") setIsEditingProfile(false);
                          }}
                          placeholder="Your Name"
                          autoFocus
                        />
                      ) : (
                        <span className="sp-info-v">
                          {capitalizeWords(user.name) || "Not set"}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sp-info-row">
                    <div className="sp-info-label-group">
                      <FiMail size={15} className="sp-info-icon" />
                      <span className="sp-info-k">Email</span>
                    </div>
                    <span className="sp-info-v">{user.email}</span>
                  </div>

                  <div className="sp-info-row">
                    <div className="sp-info-label-group">
                      <FiCalendar size={15} className="sp-info-icon" />
                      <span className="sp-info-k">Member Since</span>
                    </div>
                    <span className="sp-info-v">
                      {new Date(
                        user.created_at || Date.now(),
                      ).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {isEditingProfile ? (
                  <div className="sp-btn-row">
                    <button
                      type="button"
                      className="sp-btn secondary"
                      onClick={() => setIsEditingProfile(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="sp-btn primary"
                      onClick={handleUpdateProfile}
                    >
                      Save Changes
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="sp-btn outline"
                    style={{ marginTop: "14px" }}
                    onClick={startEditingProfile}
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {/* Security Card */}
              <div className="sp-card">
                <h4 className="sp-section-heading">Security</h4>
                <p className="sp-card-desc">Update your password to keep your account safe.</p>

                {isChangingPassword ? (
                  <div className="sp-form-box">
                    <div className="sp-field">
                      <label>Current Password</label>
                      <input
                        type="password"
                        className="sp-input"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="sp-field">
                      <label>New Password</label>
                      <input
                        type="password"
                        className="sp-input"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="sp-btn-row">
                      <button
                        type="button"
                        className="sp-btn secondary"
                        onClick={() => {
                          setIsChangingPassword(false);
                          setCurrentPassword("");
                          setNewPassword("");
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="sp-btn primary"
                        onClick={handleChangePassword}
                      >
                        Save Password
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="sp-btn outline"
                    onClick={() => setIsChangingPassword(true)}
                  >
                    Change Password
                  </button>
                )}
              </div>

              {/* Mobile Logout Button */}
              <div className="sp-mobile-logout-box">
                <button
                  type="button"
                  className="sp-btn outline danger full-width"
                  onClick={() => {
                    onLogout?.();
                    onClose();
                  }}
                >
                  <FiLogOut size={16} />
                  <span>Log out of account</span>
                </button>
              </div>
            </div>
          )}



          {/* ── Settings Tab ── */}
          {activeTab === "settings" && (
            <div className="sp-tab-content">
              <div className="sp-header-row">
                <div>
                  <h3 className="sp-title">Preferences</h3>
                  <p className="sp-subtitle">Customize application theme, notifications, and privacy.</p>
                </div>
              </div>

              {/* Appearance */}
              <div className="sp-card">
                <h4 className="sp-section-heading">Appearance</h4>
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Dark Mode</span>
                    <span className="sp-setting-desc">Switch to dark theme for low-light environments</span>
                  </div>
                  <label className="sp-switch" aria-label="Toggle Dark Mode">
                    <input type="checkbox" />
                    <span className="sp-switch-slider"></span>
                  </label>
                </div>
                <div className="sp-divider" />
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Compact Mode</span>
                    <span className="sp-setting-desc">Reduce layout spacing for increased screen density</span>
                  </div>
                  <label className="sp-switch" aria-label="Toggle Compact Mode">
                    <input type="checkbox" />
                    <span className="sp-switch-slider"></span>
                  </label>
                </div>
              </div>

              {/* Notifications */}
              <div className="sp-card">
                <h4 className="sp-section-heading">Notifications</h4>
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Push Notifications</span>
                    <span className="sp-setting-desc">Receive real-time alerts for completed generations</span>
                  </div>
                  <label className="sp-switch" aria-label="Toggle Push Notifications">
                    <input type="checkbox" defaultChecked />
                    <span className="sp-switch-slider"></span>
                  </label>
                </div>
                <div className="sp-divider" />
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Email Updates</span>
                    <span className="sp-setting-desc">Get weekly summaries, updates, and credit receipts</span>
                  </div>
                  <label className="sp-switch" aria-label="Toggle Email Updates">
                    <input type="checkbox" />
                    <span className="sp-switch-slider"></span>
                  </label>
                </div>
              </div>

              {/* Privacy */}
              <div className="sp-card">
                <h4 className="sp-section-heading">Privacy & Data</h4>
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Save Chat History</span>
                    <span className="sp-setting-desc">Persist chat conversations for future access</span>
                  </div>
                  <label className="sp-switch" aria-label="Toggle Save Chat History">
                    <input type="checkbox" defaultChecked />
                    <span className="sp-switch-slider"></span>
                  </label>
                </div>
                <div className="sp-divider" />
                <div className="sp-setting-item">
                  <div>
                    <span className="sp-setting-title">Clear Chat History</span>
                    <span className="sp-setting-desc">Permanently delete all stored conversations</span>
                  </div>
                  <button
                    type="button"
                    className={`sp-btn ${historyCleared ? "success" : "outline danger"}`}
                    onClick={async () => {
                      if (onClearHistory) {
                        const success = await onClearHistory();
                        if (success) {
                          setHistoryCleared(true);
                          setTimeout(() => setHistoryCleared(false), 2000);
                        }
                      }
                    }}
                    disabled={historyCleared}
                  >
                    {historyCleared ? (
                      <>
                        <FiCheck size={14} />
                        <span>Cleared!</span>
                      </>
                    ) : (
                      <>
                        <FiTrash2 size={14} />
                        <span>Clear All</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="sp-version-tag">
                AI Studio Platform v1.5.0
              </div>
            </div>
          )}

          {/* ── Usage Tab ── */}
          {activeTab === "usage" && <UsageWrapper userPlan={user?.plan} onClose={onClose} />}

          {/* ── Billing Tab ── */}
          {activeTab === "billing" && (
            <div className="sp-tab-content">
              <div className="sp-header-row">
                <div>
                  <h3 className="sp-title">Billing & Subscription</h3>
                  <p className="sp-subtitle">Manage your subscription plan, payment methods, and invoices.</p>
                </div>
              </div>

              {/* Plan Card */}
              <div className="sp-card">
                <div className="sp-card-badge-row">
                  <div>
                    <h4 className="sp-plan-title">
                      Plan: <span style={{ color: tierConfig.color }}>{tierConfig.name}</span>
                    </h4>
                    <p className="sp-card-desc">
                      {currentTier === "free" ? "Free tier account" : "Active premium subscription"}
                    </p>
                  </div>
                  <div className="sp-price-pill">
                    ${subscription?.billingPeriod === "yearly" ? tierConfig.priceYearly : tierConfig.price}
                    <small>/{subscription?.billingPeriod === "yearly" ? "yr" : "mo"}</small>
                  </div>
                </div>

                <div className="sp-info-list" style={{ marginTop: "14px" }}>
                  <div className="sp-info-row">
                    <span className="sp-info-k">Status</span>
                    <span className="sp-badge success">
                      <FiCheck size={12} /> {capitalizeWords(subscriptionStatus)}
                    </span>
                  </div>
                  {currentTier !== "free" && currentTier !== "admin" && (
                    <div className="sp-info-row">
                      <span className="sp-info-k">
                        {subscription?.cancelAtPeriodEnd ? "Access Until" : "Next Billing Date"}
                      </span>
                      <span className="sp-info-v">
                        {subscription?.cancelAt || subscription?.nextBillingDate
                          ? new Date(subscription.cancelAt || subscription.nextBillingDate).toLocaleDateString()
                          : "Not available"}
                      </span>
                    </div>
                  )}
                  <div className="sp-info-row">
                    <span className="sp-info-k">Available Credits</span>
                    <strong className="sp-info-v">
                      {billingLoading
                        ? "Loading…"
                        : billingInfo?.credits === -1
                          ? "Unlimited"
                          : (billingInfo?.credits || 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                <div className="sp-btn-row" style={{ marginTop: "16px" }}>
                  <button
                    type="button"
                    className="sp-btn primary"
                    onClick={() => navigate("/pricing")}
                  >
                    {currentTier === "free" ? "Upgrade Plan" : "Change Plan"}
                  </button>
                  <button
                    type="button"
                    className="sp-btn outline"
                    onClick={() => navigate("/pricing?tab=payg")}
                  >
                    Buy Credits
                  </button>
                  {subscription && ["active", "authenticated"].includes(subscription.status) && !subscription.cancelAtPeriodEnd && (
                    <button
                      type="button"
                      className="sp-btn outline danger"
                      onClick={handleCancelSubscription}
                      disabled={cancellingSubscription}
                    >
                      {cancellingSubscription ? "Cancelling…" : "Cancel Renewal"}
                    </button>
                  )}
                </div>
                {billingMessage && (
                  <p className="sp-status-note">{billingMessage}</p>
                )}
              </div>

              {/* Payment Gateway Card */}
              <div className="sp-card">
                <h4 className="sp-section-heading">Payment Method</h4>
                <div className="sp-gateway-row">
                  <div className="sp-gateway-left">
                    <div className="sp-gateway-icon">
                      <FiCreditCard size={20} />
                    </div>
                    <div>
                      <strong className="sp-gateway-title">Secure Payment Gateway</strong>
                      <span className="sp-gateway-desc">
                        {providerNames.length
                          ? `Processed via ${providerNames.join(" / ")}`
                          : "PayPal & Razorpay supported at checkout"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="sp-btn secondary"
                    onClick={() => navigate("/pricing")}
                  >
                    Update
                  </button>
                </div>
              </div>

              {/* Billing History Card */}
              <div className="sp-card sp-table-card">
                <div className="sp-card-padding">
                  <h4 className="sp-section-heading">Billing History</h4>
                </div>
                <div className="sp-table-scroll">
                  <table className="sp-clean-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingPayments.length ? (
                        billingPayments.map((payment: any) => (
                          <tr key={payment.id}>
                            <td>
                              <span className="sp-table-secondary">
                                {new Date(payment.paidAt || payment.createdAt).toLocaleDateString()}
                              </span>
                            </td>
                            <td>
                              <strong className="sp-table-primary">
                                {capitalizeWords(String(payment.description || payment.type || "payment").replaceAll("_", " "))}
                              </strong>
                              <div className="sp-table-sub">
                                {capitalizeWords(payment.provider)}
                                {payment.credits > 0 ? ` · ${Number(payment.credits).toLocaleString()} credits` : ""}
                              </div>
                            </td>
                            <td>
                              <strong className="sp-table-primary">
                                {formatPaymentAmount(payment)}
                              </strong>
                            </td>
                            <td>
                              <span className={`sp-pill-tag ${payment.status === "completed" ? "success" : "warning"}`}>
                                {payment.status === "completed" ? "Paid" : capitalizeWords(payment.status)}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="sp-empty-cell">
                            No billing history records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── History Tab ── */}
          {activeTab === "history" && (
            <div className="sp-tab-content">
              <div className="sp-header-row">
                <div>
                  <h3 className="sp-title">Chat History</h3>
                  <p className="sp-subtitle">Search, view, and manage your past conversations.</p>
                </div>
              </div>

              {/* Toolbar */}
              <div className="sp-toolbar">
                <div className="sp-search-bar-wrap">
                  <FiSearch size={15} className="sp-search-bar-icon" />
                  <input
                    className="sp-search-bar-input"
                    placeholder="Search conversations..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                  />
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    className={`sp-btn ${clearAllDone ? "success" : confirmClearAll ? "danger" : "outline danger"}`}
                    onClick={handleClearAll}
                    disabled={clearAllLoading || clearAllDone}
                  >
                    {clearAllDone ? (
                      <>
                        <FiCheck size={14} />
                        <span>Cleared!</span>
                      </>
                    ) : clearAllLoading ? (
                      <span>Deleting...</span>
                    ) : confirmClearAll ? (
                      <>
                        <FiAlertTriangle size={14} />
                        <span>Confirm Delete</span>
                      </>
                    ) : (
                      <>
                        <FiTrash2 size={14} />
                        <span>Delete All</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* History Items */}
              {filteredHistory.length === 0 ? (
                <div className="sp-empty-box">
                  <FiMessageCircle size={32} />
                  <p>{historySearch ? "No matching conversations found." : "No chat history yet."}</p>
                  {historySearch && (
                    <button type="button" className="sp-btn outline" onClick={() => setHistorySearch("")}>
                      Clear Filter
                    </button>
                  )}
                </div>
              ) : (
                <div className="sp-history-items-list">
                  {filteredHistory.map((chat) => (
                    <div
                      key={chat.id}
                      className="sp-history-row"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        onClose();
                        navigate(`/c/${chat.id}`);
                      }}
                    >
                      <div className="sp-history-icon-box">
                        <FiMessageSquare size={15} />
                      </div>
                      <div className="sp-history-main">
                        <span className="sp-history-title-text">{chat.title || "Untitled Conversation"}</span>
                        <span className="sp-history-date-text">
                          {new Date(chat.updatedAt || chat.updated_at || Date.now()).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="sp-icon-btn danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSingle(chat.id);
                        }}
                        disabled={deletingChatId === chat.id}
                        aria-label="Delete chat"
                        title="Delete chat"
                      >
                        {deletingChatId === chat.id ? (
                          <FiLoader size={14} className="animate-spin" />
                        ) : (
                          <FiTrash2 size={14} />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Search Tab ── */}
          {activeTab === "search" && (
            <div className="sp-tab-content">
              <div className="sp-header-row">
                <div>
                  <h3 className="sp-title">Semantic Search</h3>
                  <p className="sp-subtitle">Search across all your past conversation contents with AI intelligence.</p>
                </div>
              </div>

              <div className="sp-toolbar">
                <div className="sp-search-bar-wrap">
                  <FiSearch size={15} className="sp-search-bar-icon" />
                  <input
                    className="sp-search-bar-input"
                    placeholder="Search past conversations... (e.g. 'React performance tips')"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSemanticSearch();
                    }}
                  />
                </div>
                <button
                  type="button"
                  className="sp-btn primary"
                  onClick={handleSemanticSearch}
                  disabled={isSearching || !historySearch.trim()}
                >
                  {isSearching ? <FiLoader className="animate-spin" size={14} /> : "Search"}
                </button>
              </div>

              {searchResults.length === 0 && !isSearching && historySearch.trim() && (
                <div className="sp-empty-box">
                  <FiMessageCircle size={32} />
                  <p>No semantic matches found. Try different keywords.</p>
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="sp-results-items">
                  {searchResults.map((result, idx) => (
                    <div
                      key={idx}
                      className="sp-result-card"
                      onClick={() => {
                        onClose();
                        navigate(`/${result.chat_id}`);
                      }}
                    >
                      <div className="sp-result-top">
                        <span className="sp-badge success">
                          {Math.round(result.similarity * 100)}% Match
                        </span>
                        <FiArrowRight size={14} className="sp-result-arrow" />
                      </div>
                      <p className="sp-result-text">
                        "{result.content.length > 200 ? result.content.substring(0, 200) + "..." : result.content}"
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
