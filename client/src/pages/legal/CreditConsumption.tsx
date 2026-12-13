/**
 * Credit Rates & Consumption - Simple & Clean Design (Legal Hub)
 * Sceneity AI Multimodal Platform
 */

import React, { useState, useMemo } from 'react';
import { 
    FiCheck, FiMessageCircle, FiImage, FiVideo, 
    FiMusic, FiEdit3, FiMic, FiShield, FiSearch,
    FiGitBranch, FiFilm, FiZap, FiHelpCircle, FiSliders
} from 'react-icons/fi';
import { PRICING_TIERS, CREDIT_COSTS } from '../../config/pricing';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './CreditConsumption.css';
import './Legal.css';

export default function CreditConsumption() {
    const [currency, setCurrency] = useState('USD');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const USD_TO_INR = 90;

    const formatPrice = (priceUSD: number) => {
        if (priceUSD === 0) return 'Free';
        if (currency === 'INR') {
            const priceINR = Math.round(priceUSD * USD_TO_INR);
            return `₹${priceINR.toLocaleString('en-IN')}`;
        }
        return `$${priceUSD.toLocaleString()}`;
    };

    const categories = [
        { id: 'all', label: 'All Rates', icon: FiSliders },
        { id: 'flowStudio', label: 'Flow Studio', icon: FiGitBranch },
        { id: 'storyboard', label: 'Storyboard Studio', icon: FiFilm },
        { id: 'chat', label: 'Chat & Reasoning', icon: FiMessageCircle },
        { id: 'imageGeneration', label: 'Image Studio', icon: FiImage },
        { id: 'imageEditing', label: 'Image Editing', icon: FiEdit3 },
        { id: 'videoGeneration', label: 'Video Generation', icon: FiVideo },
        { id: 'videoEditing', label: 'Video Editing', icon: FiVideo },
        { id: 'audio', label: 'Audio & Voice', icon: FiMic },
        { id: 'music', label: 'Music Studio', icon: FiMusic }
    ];

    const categoryLabels: Record<string, string> = {
        flowStudio: 'Flow Studio (DAG)',
        storyboard: 'Storyboard Studio',
        chat: 'Chat & Reasoning',
        imageGeneration: 'Image Generation',
        imageEditing: 'Image Editing',
        videoGeneration: 'Video Generation',
        videoEditing: 'Video Editing',
        audio: 'Audio & Speech',
        music: 'Music Studio'
    };

    const freeOperations = [
        {
            title: 'Image Editing',
            icon: FiEdit3,
            items: 'Crop, Rotate, Flip, Brightness, Contrast, Saturation, Canvas Resize, Color Filters, Vector Text, Shapes, Layer Ordering.'
        },
        {
            title: 'Video Editor & Timeline',
            icon: FiVideo,
            items: 'Trim, Split, Cut, Merge Clips, Timeline Sequencing, Text Overlays, Transition Effects, Volume Adjustment, Color Balancing.'
        },
        {
            title: 'Flow Studio (Visual Canvas)',
            icon: FiGitBranch,
            items: 'Canvas Navigation, Node Wiring, Text/Image Inputs, Variable Blocks, Logic Routers, Conditional Switch Nodes, Cache Hits.'
        },
        {
            title: 'Storyboard Studio',
            icon: FiFilm,
            items: 'Script Drafting, Beat Sequencing, Scene Organization, Character Assignment, Prompt Tweaking, Visual Grid Previews.'
        }
    ];

    // Build flattened rate items
    const allRates = useMemo(() => {
        const list: Array<{
            categoryKey: string;
            categoryLabel: string;
            action: string;
            credits: number;
            note: string;
        }> = [];
        Object.entries(CREDIT_COSTS).forEach(([catKey, items]) => {
            items.forEach((item) => {
                let note = '';
                if (catKey === 'flowStudio') {
                    note = item.credits === 0 ? 'Free router/logic node' : 'Deducted upon node run; cache hits free';
                } else if (catKey === 'imageEditing') {
                    note = 'Charged only when applied to canvas';
                } else if (catKey === 'videoEditing') {
                    note = 'Charged only for AI operations';
                } else if (catKey === 'storyboard') {
                    note = item.credits === 15 ? 'Scene breakdown & character planning' : 'Multi-scene continuous rendering';
                } else {
                    note = 'Charged per successful inference output';
                }

                list.push({
                    categoryKey: catKey,
                    categoryLabel: categoryLabels[catKey] || catKey,
                    action: item.action,
                    credits: Number(item.credits) || 0,
                    note
                });
            });
        });
        return list;
    }, []);

    // Filtered rates
    const filteredRates = useMemo(() => {
        return allRates.filter((rate) => {
            const matchesCat = selectedCategory === 'all' || rate.categoryKey === selectedCategory;
            const matchesQuery = !searchQuery.trim() || 
                rate.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                rate.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
                rate.note.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCat && matchesQuery;
        });
    }, [allRates, selectedCategory, searchQuery]);

    const tiers = [
        {
            name: 'Free',
            price: 0,
            allowance: '100 Credits / day',
            detail: 'Resets daily at 00:00 UTC. Ideal for testing models and building Flow Studio pipelines.'
        },
        {
            name: 'Basic',
            price: 9,
            allowance: '2,000 Credits / mo',
            detail: 'No daily limits. Includes FLUX Dev, SDXL, Wan 2.1 video, and unlimited Flow Studio canvas.'
        },
        {
            name: 'Pro',
            price: 20,
            allowance: '5,000 Credits / mo',
            detail: 'Most popular. FLUX Pro, Kling Standard, Claude Sonnet coding, and Storyboard Studio.'
        },
        {
            name: 'Power',
            price: 40,
            allowance: '10,000 Credits / mo',
            detail: 'Highest priority. GPT-5.5, Kling Pro, Veo, ElevenLabs-quality voice cloning, and top GPU queues.'
        }
    ];

    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.credits} />
            <LegalHeaderNav />

            <main className="legal-container credits-page-container">
                <LegalBreadcrumbs currentPageTitle="Credit Rates & Consumption" />

                <header className="credits-header">
                    <div className="credits-header-top">
                        <div>
                            <h1>Credit Rates &amp; Consumption</h1>
                            <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                        </div>

                        {/* Currency Toggle */}
                        <div className="credits-currency-toggle" role="group" aria-label="Currency selection">
                            <button
                                type="button"
                                className={`currency-pill ${currency === 'USD' ? 'active' : ''}`}
                                onClick={() => setCurrency('USD')}
                            >
                                $ USD
                            </button>
                            <button
                                type="button"
                                className={`currency-pill ${currency === 'INR' ? 'active' : ''}`}
                                onClick={() => setCurrency('INR')}
                            >
                                ₹ INR
                            </button>
                        </div>
                    </div>

                    <p className="credits-header-lead">
                        Transparent, predictable, and fair computational rates across all generative engines, 
                        Flow Studio pipelines, and timeline editors.
                    </p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Two-Phase Credit Protection</p>
                    <p>
                        Credits are held in temporary reservation while asynchronous rendering tasks run. If an upstream 
                        model times out or encounters a pipeline error, <strong>credits are automatically released back to your wallet instantly</strong>. 
                        Non-AI editing tools (cropping, trimming, layering, and Flow logic routers) are <strong>100% free</strong>.
                    </p>
                </div>

                {/* Plan Quotas Summary */}
                <section className="credits-tiers-section">
                    <div className="credits-section-header">
                        <h2>1. Subscription Quotas &amp; Allowances</h2>
                        <span className="credits-section-tag">Tier Allowances</span>
                    </div>

                    <div className="credits-tiers-grid">
                        {tiers.map((tier) => (
                            <div key={tier.name} className="credits-tier-card">
                                <div className="tier-card-top">
                                    <span className="tier-name">{tier.name}</span>
                                    <span className="tier-price">
                                        {formatPrice(tier.price)}
                                        {tier.price > 0 && <small>/mo</small>}
                                    </span>
                                </div>
                                <div className="tier-credits-badge">
                                    <FiZap size={13} />
                                    <span>{tier.allowance}</span>
                                </div>
                                <p className="tier-detail">{tier.detail}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Rates Table Section */}
                <section className="credits-rates-section">
                    <div className="credits-section-header">
                        <h2>2. Dynamic Rate Card</h2>
                        <span className="credits-section-tag">{filteredRates.length} Operations</span>
                    </div>

                    {/* Controls: Search and Filters */}
                    <div className="credits-controls">
                        <div className="credits-search-wrap">
                            <FiSearch className="search-icon" size={15} />
                            <input 
                                type="text"
                                className="credits-search-input"
                                placeholder="Search action, tool, or model (e.g. FLUX, voice clone, 10s video, router)..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button 
                                    className="search-clear-btn" 
                                    onClick={() => setSearchQuery('')}
                                    aria-label="Clear search"
                                >
                                    &times;
                                </button>
                            )}
                        </div>

                        <div className="credits-category-chips">
                            {categories.map((cat) => {
                                const Icon = cat.icon;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        className={`category-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                                        onClick={() => setSelectedCategory(cat.id)}
                                    >
                                        <Icon size={13} />
                                        <span>{cat.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Clean Rates Table */}
                    <div className="legal-table-wrap credits-table-wrap">
                        <table className="legal-table credits-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '25%' }}>Modality / Tool</th>
                                    <th style={{ width: '35%' }}>Action / Operation</th>
                                    <th style={{ width: '20%', textAlign: 'center' }}>Cost</th>
                                    <th style={{ width: '20%' }}>Billing Logic</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRates.length > 0 ? (
                                    filteredRates.map((rate, idx) => (
                                        <tr key={`${rate.categoryKey}-${rate.action}-${idx}`}>
                                            <td>
                                                <span className="rate-category-badge">{rate.categoryLabel}</span>
                                            </td>
                                            <td>
                                                <strong>{rate.action}</strong>
                                            </td>
                                            <td style={{ textAlign: 'center' }}>
                                                <span className={`rate-cost-pill ${rate.credits === 0 ? 'free' : ''}`}>
                                                    {rate.credits} {typeof rate.credits === 'number' ? (rate.credits === 1 ? 'credit' : 'credits') : ''}
                                                </span>
                                            </td>
                                            <td>
                                                <span className="rate-note">{rate.note}</span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b' }}>
                                            No actions matching "<strong>{searchQuery}</strong>". Try another keyword.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* 100% Free Tools Section */}
                <section className="credits-free-section">
                    <div className="credits-section-header">
                        <h2>3. 100% Free Operations (Zero Credit Cost)</h2>
                        <span className="credits-section-tag free-tag">0 Credits</span>
                    </div>

                    <div className="credits-free-grid">
                        {freeOperations.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div key={item.title} className="free-card">
                                    <div className="free-card-header">
                                        <div className="free-icon-wrap">
                                            <Icon size={16} />
                                        </div>
                                        <h3>{item.title}</h3>
                                    </div>
                                    <p className="free-items">{item.items}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Billing Logic FAQ */}
                <section className="credits-faq-section">
                    <div className="credits-section-header">
                        <h2>4. Frequently Asked Questions</h2>
                        <span className="credits-section-tag">Help &amp; FAQ</span>
                    </div>

                    <div className="credits-faq-list">
                        <div className="credits-faq-item">
                            <h3>Do unused subscription credits roll over?</h3>
                            <p>
                                Monthly subscription credits are allocated at the beginning of each billing cycle and expire at the end of that cycle. 
                                However, <strong>Pay-As-You-Go and Add-On credit packs never expire</strong> as long as your account remains active.
                            </p>
                        </div>
                        <div className="credits-faq-item">
                            <h3>How does Flow Studio charge for complex multi-node graphs?</h3>
                            <p>
                                Each node in Flow Studio executes independently. Upstream input and router logic nodes are completely free (0 credits). 
                                Generation nodes (text, image, video, voice) deduct credits only when their individual execution step completes successfully. 
                                Cache hits or re-runs of untouched nodes consume zero credits.
                            </p>
                        </div>
                        <div className="credits-faq-item">
                            <h3>What happens if a video or image generation fails?</h3>
                            <p>
                                Our platform employs a two-phase reservation protocol. If an upstream AI provider errors out, drops the connection, 
                                or fails to return a valid media file, the reserved credits are immediately released back to your balance automatically.
                            </p>
                        </div>
                    </div>
                </section>

                <LegalPolicyHub currentPath="/credits" />
            </main>

            <LegalFooter />
        </div>
    );
}
