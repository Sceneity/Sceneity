import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiStar, FiCalendar, FiShield, FiZap, FiCheck } from 'react-icons/fi';
import './CreditsPanel.css';

/**
 * CreditsPanel - A reusable hover panel for credits/usage display
 * @param {Object} user - User object with credits info
 * @param {Object} planInfo - Plan label and class { label, class }
 * @param {boolean} isAdmin - Whether user is admin (unlimited access)
 */
export default function CreditsPanel({
    user,
    planInfo,
    isAdmin = false
}: any) {
    const navigate = useNavigate();

    const handleNavigation = (path: any) => {
        navigate(path);
    };

    const balance = user?.creditBalance || {};
    const totalCredits = user?.totalCredits ?? balance.totalCredits ?? user?.credits ?? 0;
    const subscriptionCredits = user?.subscriptionCredits ?? user?.planCredits ?? balance.subscriptionCredits ?? balance.planCredits ?? 0;
    const weeklyCredits = user?.weeklyCredits ?? balance.weeklyCredits ?? 100;
    const purchasedCredits = user?.purchasedCredits ?? balance.purchasedCredits ?? 0;
    const formatCredits = (value: any) => Number(value || 0).toLocaleString();

    // Admin users get unlimited access display
    if (isAdmin) {
        return (
            <div className="credits-panel admin-panel">
                {/* Admin Header with Gradient */}
                <div className="credits-panel-admin-header">
                    <div className="admin-badge-container">
                        <div className="admin-shield-icon">
                            <FiShield size={20} />
                        </div>
                        <div className="admin-badge-text">
                            <span className="admin-title">Administrator</span>
                            <span className="admin-subtitle">Unlimited Access</span>
                        </div>
                    </div>
                    <div className="admin-glow-effect"></div>
                </div>

                {/* Unlimited Features Grid */}
                <div className="credits-panel-unlimited">
                    <div className="unlimited-row">
                        <div className="unlimited-item">
                            <FiStar className="unlimited-icon" size={16} />
                            <span className="unlimited-label">Credits</span>
                        </div>
                        <span className="unlimited-value">Unlimited</span>
                    </div>
                    <div className="unlimited-row">
                        <div className="unlimited-item">
                            <FiZap className="unlimited-icon" size={16} />
                            <span className="unlimited-label">API Calls</span>
                        </div>
                        <span className="unlimited-value">Unlimited</span>
                    </div>
                    <div className="unlimited-row">
                        <div className="unlimited-item">
                            <FiCalendar className="unlimited-icon" size={16} />
                            <span className="unlimited-label">Daily Limit</span>
                        </div>
                        <span className="unlimited-value">None</span>
                    </div>
                </div>

                {/* All Features Access */}
                <div className="credits-panel-features">
                    <div className="features-title">
                        <FiCheck size={14} />
                        <span>All Features Unlocked</span>
                    </div>
                    <div className="features-list">
                        <span className="feature-tag">Image Gen</span>
                        <span className="feature-tag">Video Gen</span>
                        <span className="feature-tag">Code</span>
                        <span className="feature-tag">Flow Studio</span>
                        <span className="feature-tag">Storyboard</span>
                        <span className="feature-tag">All AI Models</span>
                    </div>
                </div>
            </div>
        );
    }

    // Unauthenticated fallback
    if (!user) {
        return null;
    }

    // Regular user display
    return (
        <div className="credits-panel">
            {/* Plan Section */}
            <div className="credits-panel-plan">
                <span className={`credits-panel-plan-label ${planInfo?.class || 'plan-free'}`}>
                    {planInfo?.label || 'Free'}
                </span>
                {planInfo?.label !== 'Power' && planInfo?.label !== 'Admin' && (
                    <button
                        className="credits-panel-upgrade-btn"
                        onClick={() => handleNavigation('/pricing')}
                    >
                        Upgrade
                    </button>
                )}
            </div>

            {/* Credits Section */}
            <div className="credits-panel-section">
                <div className="credits-panel-row">
                    <div className="credits-panel-row-left">
                        <FiStar className="credits-panel-icon" size={16} />
                        <span className="credits-panel-label">Overall credits</span>
                    </div>
                    <span className="credits-panel-value">{formatCredits(totalCredits)}</span>
                </div>
                {(user?.reservedCredits > 0 || balance.reserved > 0) && (
                    <div className="credits-panel-row credits-processing-row">
                        <div className="credits-panel-row-left">
                            <span className="credits-processing-dot" />
                            <span className="credits-panel-label credits-processing-label">Processing</span>
                        </div>
                        <span className="credits-panel-value credits-processing-value">
                            {formatCredits(user?.reservedCredits || balance.reserved)}
                        </span>
                    </div>
                )}
            </div>

            <div className="credits-panel-section">
                <div className="credits-panel-row">
                    <div className="credits-panel-row-left">
                        <FiZap className="credits-panel-icon" size={16} />
                        <span className="credits-panel-label">Subscription credits</span>
                    </div>
                    <span className="credits-panel-value">{formatCredits(subscriptionCredits)}</span>
                </div>
                <div className="credits-panel-row">
                    <div className="credits-panel-row-left">
                        <FiCalendar className="credits-panel-icon" size={16} />
                        <span className="credits-panel-label">Weekly credits</span>
                    </div>
                    <span className="credits-panel-value">{formatCredits(weeklyCredits)}</span>
                </div>
                {purchasedCredits > 0 && (
                    <div className="credits-panel-row">
                        <div className="credits-panel-row-left">
                            <FiStar className="credits-panel-icon" size={16} />
                            <span className="credits-panel-label">Purchased credits</span>
                        </div>
                        <span className="credits-panel-value">{formatCredits(purchasedCredits)}</span>
                    </div>
                )}
            </div>
        </div>
    );
}





