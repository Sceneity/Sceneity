import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiHome, FiImage, FiVideo, FiDollarSign, FiHelpCircle, FiArrowLeft } from 'react-icons/fi';
import SEOHead from '../components/SEOHead';
import { SEO_PAGES } from '../config/seoConfig';
import './NotFound.css';

interface SEOHeadProps {
    title?: string;
    description?: string;
    keywords?: string;
    canonical?: string;
    noindex?: boolean;
}

const TypedSEOHead = SEOHead as React.ComponentType<SEOHeadProps>;

export default function NotFound() {
    const navigate = useNavigate();

    return (
        <>
        <TypedSEOHead {...SEO_PAGES.notFound} noindex />
        <div className="not-found-page">
            <nav className="nf-nav" aria-label="Page navigation">
                <button className="nf-back-btn" onClick={() => navigate(-1)} aria-label="Go back to previous page">
                    <FiArrowLeft size={16} />
                    <span>Back</span>
                </button>
                <a href="/" className="nf-logo" onClick={(e) => { e.preventDefault(); navigate('/'); }} aria-label="Sceneity home">
                    <span className="nf-logo-text">Sceneity</span>
                </a>
            </nav>

            <main className="nf-container">
                <div className="nf-content">
                    <div className="nf-badge">404 Error</div>
                    <h1 className="nf-title">Page Not Found</h1>
                    <p className="nf-description">
                        The page you are looking for might have been moved, deleted, or doesn't exist.
                        Explore our creative AI tools below or return to the home page.
                    </p>

                    <div className="nf-actions">
                        <a href="/" className="nf-btn nf-btn-primary" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
                            <FiHome size={16} />
                            <span>Return Home</span>
                        </a>
                        <a href="/pricing" className="nf-btn nf-btn-secondary" onClick={(e) => { e.preventDefault(); navigate('/pricing'); }}>
                            <FiDollarSign size={16} />
                            <span>View Pricing</span>
                        </a>
                    </div>

                    <div className="nf-quick-links">
                        <h2>Popular AI Destinations</h2>
                        <div className="nf-links-grid">
                            <a href="/image" className="nf-card" onClick={(e) => { e.preventDefault(); navigate('/image'); }}>
                                <div className="nf-card-icon"><FiImage size={20} /></div>
                                <div className="nf-card-info">
                                    <h3>AI Image Generator</h3>
                                    <p>Create art, photorealistic images & Ghibli designs</p>
                                </div>
                            </a>
                            <a href="/video" className="nf-card" onClick={(e) => { e.preventDefault(); navigate('/video'); }}>
                                <div className="nf-card-icon"><FiVideo size={20} /></div>
                                <div className="nf-card-info">
                                    <h3>AI Video Generator</h3>
                                    <p>Cinematic text-to-video & camera motion</p>
                                </div>
                            </a>
                            <a href="/contact" className="nf-card" onClick={(e) => { e.preventDefault(); navigate('/contact'); }}>
                                <div className="nf-card-icon"><FiHelpCircle size={20} /></div>
                                <div className="nf-card-info">
                                    <h3>Contact Support</h3>
                                    <p>Get help from our 24/7 technical team</p>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="nf-footer">
                <p>&copy; 2026 Sceneity Inc. All rights reserved.</p>
            </footer>
        </div>
        </>
    );
}
