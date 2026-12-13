/**
 * Pricing Page - Subscription Plans, Hosting & Pay As You Go
 * Clean Premium White Theme - Swiss-style typography
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    FiCheck, FiZap, FiArrowLeft, FiCpu, FiShield,
    FiMessageCircle, FiImage, FiCode, FiStar,
    FiLayers, FiUsers, FiMail, FiCreditCard, FiGift, FiArrowRight,
    FiEdit3, FiFolder, FiGlobe, FiPlus, FiServer, FiDatabase, FiHardDrive,
    FiTrendingUp, FiClock, FiActivity, FiVideo, FiX
} from 'react-icons/fi';
import { HiSparkles } from 'react-icons/hi';
import {
    PRICING_TIERS,
    PAYG_SERVICES,
    CREDIT_ADDONS,
    AI_MODELS_BY_TIER,
    IMAGE_GENERATORS_BY_TIER,
    VIDEO_PROVIDERS_BY_TIER,
    AUDIO_PROVIDERS_BY_TIER
} from '../config/pricing';
import {
    
    
    
    
    
    
} from '../services/billingService';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import { hasAuthSession } from '../services/authStorage';
import { useBillingInfoQuery } from '../hooks/useQueryHooks';
import Logo from '../components/common/Logo';
import logoImg from '../assets/logo.png';
import './Pricing.css';



// Icon mapping for services
const iconMap = {
    MessageCircle: FiMessageCircle,
    Sparkles: HiSparkles,
    Image: FiImage,
    Edit3: FiEdit3,
    Cpu: FiCpu,
    Folder: FiFolder,
    Video: FiVideo,
    Music: FiZap
};

export default function Pricing() {
    const loading = false;
    const selectedItem = null;
    const navigate = useNavigate();
    const query = new URLSearchParams(window.location.search);
    const tabParam = query.get('tab') || '';
    const initialTab = ['plans', 'payg', 'addons'].includes(tabParam)
        ? tabParam
        : 'plans';
    const [activeTab, setActiveTab] = useState(initialTab);
    const [billingPeriod, setBillingPeriod] = useState('monthly');
    const [currency, setCurrency] = useState('USD'); // 'USD' or 'INR'

    const handleTabChange = (tab: any) => {
        setActiveTab(tab);
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set('tab', tab);
        window.history.replaceState({}, '', newUrl.toString());
    };

    useEffect(() => {
        const handlePopState = () => {
            const currentTab = new URLSearchParams(window.location.search).get('tab') || '';
            if (['plans', 'payg', 'addons'].includes(currentTab)) {
                setActiveTab(currentTab);
            }
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);
    
    
    const { data: billingData } = useBillingInfoQuery();
    const billingInfo = billingData?.billing;
    const [expandedService, setExpandedService] = useState<any>(null);
    const [customCredits, setCustomCredits] = useState(1000);
    
    

    // Currency conversion rate (1 USD = 90 INR approximately)
    const USD_TO_INR = 90;

    // Helper to format price based on currency
    const formatCurrency = (priceUSD: any) => {
        if (currency === 'INR') {
            const priceINR = Math.round(priceUSD * USD_TO_INR);
            return { symbol: '\u20B9', value: priceINR.toLocaleString('en-IN') };
        }
        // For USD, show 2 decimals only if needed, otherwise none
        const formattedUSD = priceUSD % 1 === 0
            ? priceUSD.toLocaleString()
            : priceUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return { symbol: '$', value: formattedUSD };
    };

    const getCustomRate = (amount: any) => {
        if (amount >= 500000) return 0.0010; // $1.0/1k
        if (amount >= 250000) return 0.0015; // $1.5/1k
        if (amount >= 100000) return 0.0020; // $2.0/1k
        if (amount >= 50000) return 0.0025;  // $2.5/1k
        if (amount >= 25000) return 0.0030;  // $3.0/1k
        if (amount >= 10000) return 0.0040;  // $4.0/1k (Power Plan rate)
        if (amount >= 5000) return 0.0040;   // $4.0/1k (Pro Plan rate)
        if (amount >= 3000) return 0.0040;   // $4.0/1k (Pro Plan rate)
        if (amount >= 2000) return 0.0045;   // $4.5/1k (Basic Plan rate)
        return 0.005;
    };

    const isAuthenticated = hasAuthSession();

    // Auto-detect user's country for currency
    useEffect(() => {
        const detectLocation = async () => {
            try {
                // Use free IP geolocation API
                const response = await fetch('https://api.country.is/');
                if (response.ok) {
                    const data = await response.json();
                    // Auto-set currency based on country
                    if (data.country === 'IN') {
                        setCurrency('INR');
                    } else {
                        setCurrency('USD');
                    }
                }
            } catch {
                // Default to USD if detection fails
                console.debug('Location detection failed, defaulting to USD');
                setCurrency('USD');
            }
        };
        detectLocation();
    }, []);

     

    
        const handlePayment = (type: any, item: any, isYearly = false, serviceId: string | null = null) => {
        if (!isAuthenticated) {
            navigate('/auth?mode=login&redirect=/pricing');
            return;
        }
        if (item && item.price === 0) return;

        let url = `/checkout/${item.id}?type=${type}&isYearly=${isYearly}`;
        if (serviceId) {
            url += `&serviceId=${serviceId}`;
        }
        if (type === 'custom_credits') {
            url += `&customCredits=${customCredits}`;
        }
        url += `&currency=${currency}`;
        navigate(url);
    };

    const handleSubscription = (tier: any, isYearly = false) => {
        if (!isAuthenticated) {
            navigate('/auth?mode=login&redirect=/pricing');
            return;
        }
        if (tier.price === 0) return;

        navigate(`/checkout/${tier.id}?type=subscription&isYearly=${isYearly}&currency=${currency}`);
    };

    const tiers = Object.values(PRICING_TIERS).filter((t: any) => !t.internal);
    const currentTier = billingInfo?.tier || null;
    const services = Object.values(PAYG_SERVICES);

    return (
        <div className="pricing-page">
            {/* Minimal White Navigation */}
            <nav className="pricing-nav">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <FiArrowLeft size={16} />
                    <span>Back</span>
                </button>
                <div className="nav-logo" onClick={() => navigate('/')}>
                    <Logo size="md" height={28} />
                </div>
                {/* Currency Toggle - Top Right */}
                <div className="currency-toggle">
                    <button
                        className={`currency-btn ${currency === 'USD' ? 'active' : ''}`}
                        onClick={() => setCurrency('USD')}
                    >
                        <span className="currency-symbol">$</span>
                        <span>USD</span>
                    </button>
                    <button
                        className={`currency-btn ${currency === 'INR' ? 'active' : ''}`}
                        onClick={() => setCurrency('INR')}
                    >
                        <span className="currency-symbol">{'\u20B9'}</span>
                        <span>INR</span>
                    </button>
                </div>
            </nav>

            <div className="pricing-container">
                {/* Hero */}
                <header className="pricing-hero">
                    <div className="hero-pill">
                        Upgrade your workflow
                    </div>
                    <h1 className="hero-title">
                        Simple, transparent pricing.
                    </h1>
                    <p className="hero-subtitle">
                        Choose the perfect plan for your needs. Always know what you'll pay.
                    </p>

                    {/* Tab Switcher */}
                    <div className="tab-switcher-wrapper">
                        <div className="tab-switcher" role="tablist" aria-label="Pricing tabs">
                            <button
                                role="tab"
                                aria-selected={activeTab === 'plans'}
                                className={`tab-btn ${activeTab === 'plans' ? 'active' : ''}`}
                                onClick={() => handleTabChange('plans')}
                            >
                                <FiLayers className="tab-icon" size={15} />
                                <span className="tab-label-full">Subscription Plans</span>
                                <span className="tab-label-short">Plans</span>
                            </button>

                            <button
                                role="tab"
                                aria-selected={activeTab === 'payg'}
                                className={`tab-btn ${activeTab === 'payg' ? 'active' : ''}`}
                                onClick={() => handleTabChange('payg')}
                            >
                                <FiZap className="tab-icon" size={15} />
                                <span className="tab-label-full">Pay As You Go</span>
                                <span className="tab-label-short">Pay As You Go</span>
                            </button>

                            <button
                                role="tab"
                                aria-selected={activeTab === 'addons'}
                                className={`tab-btn ${activeTab === 'addons' ? 'active' : ''}`}
                                onClick={() => handleTabChange('addons')}
                            >
                                <FiPlus className="tab-icon" size={15} />
                                <span className="tab-label-full">Credit Add-ons</span>
                                <span className="tab-label-short">Add-ons</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* Plans Tab */}
                {activeTab === 'plans' && (
                    <section className="plans-section">
                        <div className="section-intro">
                            <h2>Subscription Plans</h2>
                            <p>Unlock more power with monthly subscriptions.</p>
                        </div>

                        <div className="billing-tab-container">
                            <div className="billing-tabs">
                                <button
                                    className={`billing-tab ${billingPeriod === 'monthly' ? 'active' : ''}`}
                                    onClick={() => setBillingPeriod('monthly')}
                                >
                                    Monthly
                                </button>
                                <button
                                    className={`billing-tab ${billingPeriod === 'yearly' ? 'active' : ''}`}
                                    onClick={() => setBillingPeriod('yearly')}
                                >
                                    Yearly
                                    <span className="save-badge">-20%</span>
                                </button>
                            </div>
                        </div>

                        {/* Plans Grid */}
                        <div className="plans-grid">
                            {tiers.map((tier) => {
                                const isCurrentPlan = currentTier?.toLowerCase() === tier.id?.toLowerCase();
                                const price = billingPeriod === 'yearly' ? tier.priceYearly / 12 : tier.price;
                                const isPopular = tier.popular;

                                return (
                                    <div
                                        key={tier.id}
                                        className={`plan-card ${isPopular ? 'popular' : ''} ${isCurrentPlan ? 'current' : ''}`}
                                    >
                                        {isPopular && (
                                            <div className="popular-ribbon">Most Popular</div>
                                        )}

                                        <div className="plan-header">
                                            <h3 className="plan-name">{tier.name}</h3>
                                            <p className="plan-desc">{tier.description}</p>
                                        </div>

                                        <div className="plan-price">
                                            <span className="price-currency">{formatCurrency(price).symbol}</span>
                                            <span className="price-amount">{formatCurrency(price).value}</span>
                                            <span className="price-period">/mo</span>
                                        </div>

                                        <hr className="divider" />

                                        <ul className="plan-features">
                                            {(billingPeriod === 'yearly' && (tier as any).featuresYearly ? (tier as any).featuresYearly : tier.features).map((feature: any, i: any) => (
                                                <li key={i}>
                                                    <FiCheck className="check-icon" />
                                                    <span>{feature}</span>
                                                </li>
                                            ))}
                                        </ul>

                                        <button
                                            className={`subscribe-btn ${isPopular ? 'primary' : 'secondary'}`}
                                            disabled={isCurrentPlan || loading}
                                            onClick={() => {
                                                if (tier.price === 0) {
                                                    // Free tier - redirect to signup
                                                    if (!isAuthenticated) {
                                                        navigate('/auth?mode=register');
                                                    }
                                                } else {
                                                    handleSubscription(tier, billingPeriod === 'yearly');
                                                }
                                            }}
                                        >
                                            {loading && selectedItem === tier.id ? 'Processing...' : (
                                                isCurrentPlan ? 'Current Plan' : (
                                                    tier.price === 0 ? 'Start Free' : 'Get Started'
                                                )
                                            )}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* Pay As You Go Tab */}
                {activeTab === 'payg' && (
                    <section className="payg-section">
                        <div className="section-intro">
                            <h2>Pay As You Go</h2>
                            <p>Flexible, budget-friendly credit packages for specific AI services. No subscription required, credits never expire.</p>
                            <div style={{ marginTop: '16px' }}>
                                <button
                                    onClick={() => setExpandedService(expandedService === 'all' ? null : 'all')}
                                    style={{
                                        background: '#f3f4f6',
                                        border: '1px solid #e5e7eb',
                                        padding: '6px 14px',
                                        borderRadius: '8px',
                                        fontSize: '0.85rem',
                                        color: '#374151',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        fontWeight: '500'
                                    }}
                                >
                                    <FiLayers size={14} />
                                    {expandedService === 'all' ? 'Collapse All Services' : 'Expand All Services'}
                                </button>
                            </div>
                        </div>

                        {/* Service Cards */}
                        <div className="services-grid">
                            {services.map((service) => {
                                const IconComponent = (iconMap as Record<string, any>)[service.icon] || FiZap;
                                const isExpanded = expandedService === 'all' || expandedService === service.id;

                                return (
                                    <div
                                        key={service.id}
                                        className={`service-card ${isExpanded ? 'expanded' : ''}`}
                                        style={{ '--service-color': service.color } as React.CSSProperties}
                                    >
                                        <div
                                            className="service-header"
                                            onClick={() => setExpandedService(isExpanded ? null : service.id)}
                                        >
                                            <div className="service-icon" style={{ background: `${service.color}15`, color: service.color }}>
                                                <IconComponent size={20} />
                                            </div>
                                            <div className="service-info">
                                                <h3>{service.name}</h3>
                                                <p>{service.description}</p>
                                            </div>
                                            <div className="service-toggle">
                                                <FiArrowRight className={`toggle-icon ${isExpanded ? 'rotated' : ''}`} />
                                            </div>
                                        </div>

                                        {/* Packages */}
                                        <div className={`service-packages ${isExpanded ? 'visible' : ''}`}>
                                            <div className="packages-row">
                                                {service.packages.map((pkg) => (
                                                    <div key={pkg.id} className={`package-item ${pkg.popular ? 'popular' : ''}`}>
                                                        {pkg.popular && (
                                                            <div className="pkg-popular-badge">
                                                                <FiStar size={10} /> Best Value
                                                            </div>
                                                        )}
                                                        <div className="pkg-amount">
                                                            <span className="pkg-number">{pkg.amount}</span>
                                                            <span className="pkg-unit">{service.unitNamePlural}</span>
                                                        </div>
                                                        <div className="pkg-price">
                                                            <span className="pkg-currency">{formatCurrency(pkg.price).symbol}</span>
                                                            <span className="pkg-value">{formatCurrency(pkg.price).value}</span>
                                                        </div>
                                                        <button
                                                            className={`pkg-btn ${pkg.popular ? 'primary' : 'secondary'}`}
                                                            
                                                            onClick={() => handlePayment('payg', pkg, false, service.id)}
                                                        >
                                                            {loading ? 'Processing...' : 'Buy'}
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Custom CTA */}
                        <div className="custom-credits-cta">
                            <div className="cta-content">
                                <h3>Need a custom package?</h3>
                                <p>We offer bulk discounts for teams and enterprises.</p>
                            </div>
                            <button className="cta-link" onClick={() => window.location.href = 'mailto:sales@sceneity.com'}>
                                Contact Sales <FiArrowRight />
                            </button>
                        </div>
                    </section>
                )}



                {/* Credit Add-ons Tab */}
                {activeTab === 'addons' && (
                    <section className="addons-section">
                        <div className="section-intro">
                            <h2>Credit Add-ons</h2>
                            <p>Need more credits? Purchase additional credits anytime.</p>
                            <div className="addon-note">
                                <FiStar size={14} />
                                <span>Available for all paid plan subscribers</span>
                            </div>
                        </div>

                        <div className="addons-list">
                            {CREDIT_ADDONS.filter(a => !a.custom).map((addon) => (
                                <div
                                    key={addon.id}
                                    className={`addon-row-card ${addon.popular ? 'popular' : ''}`}
                                >
                                    <div className="arc-left">
                                        <div className="arc-icon"><FiCreditCard /></div>
                                        <div className="arc-info">
                                            <h3>{addon.credits.toLocaleString()} Credits</h3>
                                            <p>{addon.popular ? 'Most popular choice' : 'Credit top-up'}</p>
                                        </div>
                                    </div>

                                    <div className="arc-center">
                                        <div className="arc-rate">
                                            {formatCurrency((addon.perCredit ?? 0) * 1000).symbol}{formatCurrency((addon.perCredit ?? 0) * 1000).value} / 1K
                                        </div>
                                    </div>

                                    <div className="arc-right">
                                        <div className="arc-price">
                                            <span className="arc-symbol">{formatCurrency(addon.price).symbol}</span>
                                            <span className="arc-value">{formatCurrency(addon.price).value}</span>
                                        </div>
                                        <button
                                            className="arc-buy-btn"
                                            
                                            onClick={() => handlePayment('addon', addon)}
                                        >
                                            {loading ? '...' : 'Buy'}
                                        </button>
                                    </div>

                                    {addon.popular && <div className="arc-popular-tag">Best Value</div>}
                                </div>
                            ))}
                        </div>

                        {/* Featured Custom Section */}
                        <div className="custom-featured-container">
                            <div className="custom-featured-card">
                                <div className="cf-header">
                                    <div className="cf-icon-wrap"><HiSparkles /></div>
                                    <div className="cf-title">
                                        <h3>Custom Credit Builder</h3>
                                        <p>Scale your usage with volume discounts</p>
                                    </div>
                                    <div className="cf-badge">Best Value</div>
                                </div>

                                <div className="cf-content">
                                    <div className="cf-selection">
                                        <div className="cf-amount" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                            <input
                                                type="number"
                                                min="1000"
                                                max="10000000"
                                                step="500"
                                                value={customCredits}
                                                onChange={(e) => {
                                                    const val = parseInt(e.target.value);
                                                    if (!isNaN(val)) setCustomCredits(Math.max(1000, val));
                                                }}
                                                style={{
                                                    fontSize: '1.4rem',
                                                    fontWeight: '700',
                                                    width: '130px',
                                                    padding: '4px 10px',
                                                    borderRadius: '8px',
                                                    border: '1px solid #d1d5db',
                                                    color: '#111827',
                                                    background: '#ffffff'
                                                }}
                                            />
                                            <span className="cf-unit" style={{ fontWeight: '600', color: '#4b5563' }}>Credits (Minimum 1,000)</span>
                                        </div>
                                        <div className="cf-slider-container">
                                            <input
                                                type="range"
                                                min="1000"
                                                max="500000"
                                                step="1000"
                                                value={customCredits <= 500000 ? customCredits : 500000}
                                                onChange={(e) => setCustomCredits(parseInt(e.target.value))}
                                                className="cf-slider"
                                            />
                                            <div className="cf-slider-labels">
                                                <span>1k</span>
                                                <span>500k+</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="cf-actions">
                                        <div className="cf-summary">
                                            <div className="cf-price">
                                                <span className="cf-symbol">{formatCurrency(customCredits * getCustomRate(customCredits)).symbol}</span>
                                                <span className="cf-value">{formatCurrency(customCredits * getCustomRate(customCredits)).value}</span>
                                            </div>
                                            <div className="cf-rate">
                                                {formatCurrency(getCustomRate(customCredits) * 1000).symbol}{formatCurrency(getCustomRate(customCredits) * 1000).value} per 1K
                                            </div>
                                        </div>

                                        <button
                                            className="cf-buy-button"
                                            
                                            onClick={() => handlePayment('custom_credits', { id: 'addon_custom' })}
                                        >
                                            {loading ? 'Processing...' : 'Purchase Credits'}
                                        </button>
                                    </div>
                                </div>

                                <div className="cf-footer">
                                    <FiShield size={12} /> <span>Credits never expire â€¢ Secure checkout</span>
                                </div>
                            </div>
                        </div>

                        {/* Info callout */}
                        <div className="addons-info">
                            <div className="info-card">
                                <h4>How Credit Add-ons Work</h4>
                                <ul>
                                    <li><FiCheck size={14} /> Add-on credits never expire</li>
                                    <li><FiCheck size={14} /> Stack with your monthly credits</li>
                                    <li><FiCheck size={14} /> Use on any AI model or service</li>
                                    <li><FiCheck size={14} /> Buy as many as you need</li>
                                </ul>
                            </div>
                        </div>
                    </section>
                )}

                {/* Feature Grid - Minimal */}
                <section className="features-section">
                    <div className="features-grid">
                        <div className="feature-item">
                            <FiShield className="feature-icon" />
                            <h4>Secure & Scalable</h4>
                            <p>Enterprise grade security.</p>
                        </div>
                        <div className="feature-item">
                            <FiZap className="feature-icon" />
                            <h4>Flow Studio</h4>
                            <p>Visual DAG workflow canvas.</p>
                        </div>
                        <div className="feature-item">
                            <FiStar className="feature-icon" />
                            <h4>Multi-Modal AI</h4>
                            <p>Top models for image, video & audio.</p>
                        </div>
                        <div className="feature-item">
                            <FiVideo className="feature-icon" />
                            <h4>Video Studio & Editor</h4>
                            <p>Create & edit with AI timeline tools.</p>
                        </div>
                    </div>
                </section>


                {/* Footer */}
                <footer className="pricing-footer">
                    <div className="footer-content">
                        <span className="footer-copy">© 2026 Sceneity Inc. All rights reserved.</span>
                        <div className="footer-links">
                            <a href="/credits">Credit Rates</a>
                            <a href="/privacy">Privacy</a>
                            <a href="/terms">Terms</a>
                            <a href="/refund-policy">Refund Policy</a>
                            <a href="/subscription-policy">Subscription Policy</a>
                            <a href="/contact">Contact</a>
                        </div>
                    </div>
                </footer>

                {/* PayPal Modal Overlay */}
                
            </div>
        
            
</div>
    );
}







