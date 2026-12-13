import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    FiSettings,
    FiUser,
    FiHelpCircle,
    FiLogOut,
    FiChevronRight,
    FiStar,
    FiBook,
    FiCheckCircle,
    FiAlertCircle,
    FiCreditCard,
    FiActivity,
    FiMessageCircle,
    FiImage,
    FiCpu,
    FiDatabase
} from 'react-icons/fi';
import './ProfilePanel.css';

/**
 * ProfilePanel - A reusable hover panel for user profile actions
 * @param {Object} user - User object with name, email, plan
 * @param {Function} onLogout - Callback for logout action
 * @param {Object} planInfo - Plan label and class { label, class }
 * @param {boolean} isAdmin - Whether user is admin
 * @param {Object} usage - Current usage stats { messages, images, agentTasks }
 */
export default function ProfilePanel({
    user,
    onLogout,
    planInfo,
    isAdmin = false,
    onClose,
}: any) {
    const navigate = useNavigate();
    const location = useLocation();

    const handleNavigation = (path: any) => {
        onClose?.();
        navigate(path, { state: { from: location.pathname } });
    };

    const handleLogout = () => {
        if (onLogout) onLogout();
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    const userInitial = user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U';
    const userName = user?.name || 'User';
    const userEmail = user?.email || '';
    const isEmailVerified = user?.emailVerified || false;
    const greeting = getGreeting();

    // Calculate credit percentage
    const credits = user?.credits || 0;
    const plan = user?.plan || 'free';

    // Plan limits based on pricing tiers
    const planLimits: Record<string, { credits: number; messagesPerDay: number; imagesPerMonth: number; agentTasksPerDay: number }> = {
        free: { credits: 50, messagesPerDay: 20, imagesPerMonth: 0, agentTasksPerDay: 3 },
        basic: { credits: 1000, messagesPerDay: 100, imagesPerMonth: 10, agentTasksPerDay: 20 },
        pro: { credits: 3000, messagesPerDay: 500, imagesPerMonth: 20, agentTasksPerDay: 100 },
        power: { credits: 10000, messagesPerDay: -1, imagesPerMonth: 50, agentTasksPerDay: -1 },
        admin: { credits: -1, messagesPerDay: -1, imagesPerMonth: -1, agentTasksPerDay: -1 }
    };

    const limits = planLimits[isAdmin ? 'admin' : plan] ?? planLimits.free!;
    const maxCredits = limits.credits === -1 ? 9999 : limits.credits;
    const creditPercent = Math.min(100, Math.max(0, (credits / maxCredits) * 100));

  

    return (
        <div className="profile-panel">
            {/* Header Section - User Info */}
            <div className="profile-panel-header">
                <div className="profile-panel-user">
                    <div className="profile-panel-avatar">
                        {userInitial}
                    </div>
                    <div className="profile-panel-user-info">
                        <span className="profile-panel-greeting">{greeting},</span>
                        <span className="profile-panel-name">{userName}</span>
                        <div className="profile-panel-email-row">
                            <span className="profile-panel-email">{userEmail}</span>
                            {isEmailVerified ? (
                                <span className="email-verified-badge verified" title="Email verified">
                                    <FiCheckCircle size={12} />
                                </span>
                            ) : (
                                <span className="email-verified-badge unverified" title="Email not verified">
                                    <FiAlertCircle size={12} />
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <button
                    className="profile-panel-settings-btn"
                    onClick={() => handleNavigation('/settings/settings')}
                    title="Settings"
                >
                    <FiSettings size={18} />
                </button>
            </div>

            {/* Plan Section */}
            <div className="profile-panel-plan">
                <div className="profile-panel-plan-info">
                    <span className={`profile-panel-plan-badge ${planInfo?.class || 'plan-free'}`}>
                        {planInfo?.label || 'Free'}
                    </span>
                    <span className="profile-panel-plan-type">Subscription Tier</span>
                </div>
                {!isAdmin && plan !== 'power' && (
                    <button
                        className="profile-panel-upgrade-btn"
                        onClick={() => handleNavigation('/pricing')}
                    >
                        Upgrade
                    </button>
                )}
            </div>

            {/* Credits Section - Dynamic Visuals */}
            <div className="profile-panel-credits" onClick={() => handleNavigation('/pricing?tab=payg')}>
                <div className="profile-panel-credits-icon">
                    <FiStar size={16} />
                </div>
                <div className="profile-panel-credits-content">
                    <div className="profile-panel-credits-row">
                        <span className="profile-panel-credits-label">Credits</span>
                        <span className="profile-panel-credits-value">
                            {isAdmin ? '∞' : credits}
                        </span>
                    </div>
                    <div className="profile-panel-credits-bar-bg">
                        <div
                            className="profile-panel-credits-bar-fill"
                            style={{ width: isAdmin ? '100%' : `${creditPercent}%` }}
                        />
                    </div>
                </div>
            </div>



            {/* Divider */}
            <div className="profile-panel-divider" />

            {/* Menu Items */}
            <div className="profile-panel-menu">
                <button
                    className="profile-panel-menu-item"
                    onClick={() => handleNavigation('/help')}
                >
                    <FiHelpCircle size={18} />
                    <span>Help & Knowledge</span>
                </button>

                <button
                    className="profile-panel-menu-item"
                    onClick={() => handleNavigation('/settings/account')}
                >
                    <FiUser size={18} />
                    <span>Account</span>
                </button>

                <button
                    className="profile-panel-menu-item"
                    onClick={() => handleNavigation('/settings/settings')}
                >
                    <FiSettings size={18} />
                    <span>Settings</span>
                </button>

                <button
                    className="profile-panel-menu-item"
                    onClick={() => handleNavigation('/settings/billing')}
                >
                    <FiCreditCard size={18} />
                    <span>Billing</span>
                </button>
            </div>

            {/* Divider */}
            <div className="profile-panel-divider" />

            {/* External Links */}
            <div className="profile-panel-menu">
                <button
                    className="profile-panel-menu-item"
                    onClick={() => handleNavigation('/help')}
                >
                    <FiHelpCircle size={18} />
                    <span>Get help</span>
                </button>
            </div>

            {/* Divider */}
            <div className="profile-panel-divider" />

            {/* Logout */}
            <div className="profile-panel-menu">
                <button
                    className="profile-panel-menu-item logout"
                    onClick={handleLogout}
                >
                    <FiLogOut size={18} />
                    <span>Sign out</span>
                </button>
            </div>
        </div>
    );
}
