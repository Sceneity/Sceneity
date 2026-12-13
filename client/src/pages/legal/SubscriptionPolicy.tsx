/**
 * Subscription Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function SubscriptionPolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.subscriptionPolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Subscription Policy" />
                
                <header className="legal-header">
                    <h1>Subscription &amp; Billing Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Subscription Highlights</p>
                    <p>
                        Sceneity subscriptions give you dedicated monthly credits, access to premium foundation models (FLUX Pro, Claude Sonnet, Kling Pro), 
                        and priority processing queues. Cancel anytime with zero penalty; keep your plan benefits until the end of your billing cycle.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Subscription Tiers &amp; Quotas</h2>
                        <p>
                            We offer four flexible subscription tiers designed to support everyone from individual hobbyists to professional creative studios:
                        </p>
                        <div className="legal-table-wrap">
                            <table className="legal-table">
                                <thead>
                                    <tr>
                                        <th>Tier</th>
                                        <th>Monthly Price</th>
                                        <th>Annual Rate</th>
                                        <th>Credits Included</th>
                                        <th>Key Features &amp; Model Access</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td><strong>Free</strong></td>
                                        <td>$0 / month</td>
                                        <td>$0 / year</td>
                                        <td>100 daily replenishment</td>
                                        <td>Gemini Flash Lite, FLUX Schnell, trial Flow Studio</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Basic</strong></td>
                                        <td>$9 / month</td>
                                        <td>$7 / month ($84/yr)</td>
                                        <td>2,000 / month</td>
                                        <td>FLUX Dev, SDXL, Wan 2.1 video, unlimited Flow canvas</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Pro</strong></td>
                                        <td>$20 / month</td>
                                        <td>$16 / month ($192/yr)</td>
                                        <td>5,000 / month</td>
                                        <td>FLUX Pro, Kling Standard, Claude Sonnet, Storyboard Studio</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Power</strong></td>
                                        <td>$40 / month</td>
                                        <td>$32 / month ($384/yr)</td>
                                        <td>10,000 / month</td>
                                        <td>GPT-5.5, Kling Pro, Veo, ElevenLabs Voice, priority GPU</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section>
                        <h2>2. Billing Cycle &amp; Automatic Renewal</h2>
                        <p>
                            Subscriptions are billed on a recurring basis starting on the calendar day you activate your subscription. 
                            Your subscription will automatically renew at the beginning of each billing cycle (monthly or annually) 
                            unless you cancel your plan through your account settings prior to the renewal date.
                        </p>
                        <p>
                            Upon successful billing, an automated tax invoice and payment receipt are delivered to your registered email address. 
                            You can also view and download historic receipts at any time under your Account &gt; Billing tab.
                        </p>
                    </section>

                    <section>
                        <h2>3. Plan Upgrades &amp; Downgrades</h2>
                        <p>
                            You have complete flexibility to adapt your plan to your creative workload:
                        </p>
                        <ul>
                            <li>
                                <strong>Upgrading Your Tier:</strong> Upgrades take effect immediately. You will be charged a prorated amount 
                                for the remainder of the current billing cycle, and the differential credit quota will be added to your wallet balance instantly.
                            </li>
                            <li>
                                <strong>Downgrading Your Tier:</strong> When you downgrade to a lower tier, the change will take effect at the conclusion 
                                of your current paid billing cycle. You retain your higher tier benefits, speed queues, and remaining credits until that date.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Cancellation Process &amp; Retention of Benefits</h2>
                        <p>
                            You can cancel your subscription at any time with a single click in your Account Settings. 
                            There are no cancellation fees or hidden lock-ins. 
                        </p>
                        <p>
                            Upon cancellation, auto-renewal is immediately disabled. Your account remains fully active with all plan privileges 
                            and credits until the expiration of your prepaid period. At that time, your account automatically reverts to the Free tier.
                        </p>
                    </section>

                    <section>
                        <h2>5. Accepted Payment Methods &amp; PCI-DSS Security</h2>
                        <p>
                            We partner with globally recognized, Level 1 PCI-DSS certified payment processors to guarantee payment security:
                        </p>
                        <ul>
                            <li><strong>Credit &amp; Debit Cards:</strong> Visa, MasterCard, American Express, Discover, JCB, and UnionPay.</li>
                            <li><strong>Digital Wallets:</strong> PayPal, Apple Pay, and Google Pay (where available).</li>
                            <li><strong>Regional Payment Options:</strong> UPI, NetBanking, and regional cards via Razorpay for international users.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>6. Taxes &amp; Currency Handling</h2>
                        <p>
                            Subscription prices are displayed in USD, EUR, or INR depending on your geographic location. 
                            Depending on your country or state of residence, applicable value-added taxes (VAT), goods and services taxes (GST), 
                            or state sales taxes may be calculated and added at checkout in accordance with local legal mandates.
                        </p>
                    </section>

                    <section>
                        <h2>7. Delinquent Accounts &amp; Failed Renewal Grace Period</h2>
                        <p>
                            If an automatic renewal payment fails (e.g., due to an expired credit card or insufficient funds), we provide a 
                            3-day grace period during which our billing system will retry the transaction. We will notify you via email to update 
                            your payment details. If payment cannot be processed after the grace period, your account will be transitioned to the Free tier.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/subscription-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
