import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiChevronRight } from 'react-icons/fi';
import Logo from '../../components/common/Logo';
import SEOHead from '../../components/SEOHead';

interface LogoProps {
    size?: string;
    className?: string;
    onClick?: React.MouseEventHandler<HTMLDivElement>;
    alt?: string;
    height?: number | string;
    width?: number | string;
    style?: React.CSSProperties;
}

const TypedLogo = Logo as React.ComponentType<LogoProps>;

export interface SEOHeadProps {
    title?: string;
    description?: string;
    keywords?: string;
    canonical?: string;
    ogType?: string;
    ogImage?: string;
    ogImageAlt?: string;
    ogImageWidth?: string;
    ogImageHeight?: string;
    twitterCard?: string;
    noindex?: boolean;
    jsonLd?: unknown;
    revisitAfter?: string;
    fbAppId?: string;
    articlePublishedTime?: string;
    articleModifiedTime?: string;
    children?: React.ReactNode;
}

export const TypedSEOHead = SEOHead as React.ComponentType<SEOHeadProps>;

export const LEGAL_PAGES_LIST = [
    { title: 'Privacy Policy', path: '/privacy' },
    { title: 'Terms of Service', path: '/terms' },
    { title: 'Refund Policy', path: '/refund-policy' },
    { title: 'Subscription Policy', path: '/subscription-policy' },
    { title: 'Credit Usage Policy', path: '/credit-usage-policy' },
    { title: 'Credit Rates & Calc', path: '/credits' },
    { title: 'Content Policy', path: '/content-policy' },
    { title: 'Copyright & DMCA', path: '/copyright-policy' },
    { title: 'Acceptable Use', path: '/acceptable-use' },
    { title: 'Cookie Policy', path: '/cookie-policy' },
    { title: 'Contact & Support', path: '/contact' },
];

export function LegalHeaderNav() {
    const navigate = useNavigate();

    return (
        <nav className="legal-nav" aria-label="Legal navigation">
            <button className="back-btn" onClick={() => navigate(-1)} aria-label="Back">
                <FiArrowLeft size={16} />
                <span>Back</span>
            </button>
            <div 
                className="nav-logo" 
                onClick={() => navigate('/')} 
                role="button" 
                tabIndex={0} 
                aria-label="Sceneity Home"
            >
                <TypedLogo size="nav" height={28} />
            </div>
            <div className="legal-nav-actions">
                <button 
                    className="legal-nav-btn" 
                    onClick={() => navigate('/pricing')}
                >
                    Pricing
                </button>
                <button 
                    className="legal-nav-btn primary" 
                    onClick={() => navigate('/chat')}
                >
                    Launch Studio
                </button>
            </div>
        </nav>
    );
}

export function LegalBreadcrumbs({ currentPageTitle }: { currentPageTitle: string }) {
    const navigate = useNavigate();

    return (
        <nav className="legal-breadcrumbs" aria-label="Breadcrumb">
            <a href="/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Home</a>
            <FiChevronRight size={12} className="legal-breadcrumbs-separator" />
            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigate('/privacy'); }}>Legal & Compliance</a>
            <FiChevronRight size={12} className="legal-breadcrumbs-separator" />
            <span className="legal-breadcrumbs-current" aria-current="page">{currentPageTitle}</span>
        </nav>
    );
}

export function LegalPolicyHub({ currentPath }: { currentPath: string }) {
    const navigate = useNavigate();

    const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>, targetPath: string) => {
        e.preventDefault();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

        if (currentPath !== targetPath) {
            navigate(targetPath);
        }
    };

    return (
        <section className="legal-policy-hub" aria-label="Legal & Compliance Hub">
            <h3 className="legal-policy-hub-title">Legal &amp; Compliance Documentation Hub</h3>
            <p className="legal-policy-hub-desc">
                Review all applicable policies, service agreements, and security commitments governing the Sceneity multimodal platform.
            </p>
            <div className="legal-policy-grid">
                {LEGAL_PAGES_LIST.map((page) => (
                    <a
                        key={page.path}
                        href={page.path}
                        className={`legal-policy-pill ${currentPath === page.path ? 'active' : ''}`}
                        onClick={(e) => handleNavigate(e, page.path)}
                    >
                        {page.title}
                    </a>
                ))}
            </div>
        </section>
    );
}

export function LegalFooter() {
    const navigate = useNavigate();

    return (
        <footer className="legal-footer">
            <div className="legal-footer-clean">
                <div className="legal-footer-clean-left">
                    <TypedLogo size="sm" height={20} onClick={() => navigate('/')} className="legal-footer-logo" />
                    <span className="legal-footer-copy">
                        &copy; {new Date().getFullYear()} Sceneity Inc. All rights reserved.
                    </span>
                </div>
                <div className="legal-footer-clean-right">
                    <span>256-bit SSL</span>
                    <span className="clean-dot">&bull;</span>
                    <span>PCI-DSS</span>
                    <span className="clean-dot">&bull;</span>
                    <span>GDPR &amp; CCPA Compliant</span>
                </div>
            </div>
        </footer>
    );
}
