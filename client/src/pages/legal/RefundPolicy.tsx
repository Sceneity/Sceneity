/**
 * Refund Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function RefundPolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.refundPolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Refund Policy" />
                
                <header className="legal-header">
                    <h1>Refund &amp; Credit Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Transparent &amp; Fair Billing</p>
                    <p>
                        Sceneity provisions dedicated high-performance GPU clusters for media generation. 
                        We protect your balance with an automated two-phase credit commit protocol: if a generation fails or times out, 
                        your credits are automatically released back to your wallet instantly.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Overview &amp; General Principles</h2>
                        <p>
                            At Sceneity, our goal is to ensure high customer satisfaction across our multimodal generative AI tools. 
                            Because artificial intelligence generation immediately consumes real-world computational power, GPU memory, 
                            and upstream cloud infrastructure, this Refund &amp; Credit Policy governs how subscription billing, 
                            credit packages, and generation failures are handled.
                        </p>
                    </section>

                    <section>
                        <h2>2. Subscription Plans (Monthly &amp; Annual)</h2>
                        <p>
                            Subscriptions grant immediate access to model quotas, studio canvas tools, and priority rendering queues:
                        </p>
                        <ul>
                            <li>
                                <strong>Monthly Subscriptions:</strong> Monthly subscriptions (Basic: $9/mo, Pro: $20/mo, Power: $40/mo) are billed 
                                in advance on a recurring monthly cycle. Monthly subscription payments are non-refundable once the billing cycle begins. 
                                You may cancel your subscription at any time; your plan perks and remaining credits will stay active until the end 
                                of the current billing cycle.
                            </li>
                            <li>
                                <strong>Annual Subscriptions (7-Day Cooling-Off Window):</strong> Annual plans offer discounted billing. 
                                We offer a 7-day money-back guarantee on initial annual subscription purchases, provided that you have consumed 
                                fewer than 100 credits of your annual quota. If more than 100 credits have been consumed within the first 7 days, 
                                the annual subscription is non-refundable, but cancellation will prevent auto-renewal for the subsequent year.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. Pay-As-You-Go &amp; Add-On Credit Purchases</h2>
                        <p>
                            Pay-as-you-go credit packages and add-on credit bundles are delivered immediately to your account wallet upon payment confirmation. 
                            Because cloud inference bandwidth is provisioned upon allocation, add-on credit purchases are final sale and non-refundable 
                            once credited to your balance. Add-on credits never expire while your account remains active.
                        </p>
                    </section>

                    <section>
                        <h2>4. Automated Failure Protection &amp; Credit Restorations</h2>
                        <p>
                            We employ an intelligent two-phase credit commit architecture to safeguard your balance against technical failures:
                        </p>
                        <ul>
                            <li>
                                <strong>Automatic Real-Time Release:</strong> When you initiate a generation task (such as rendering an HD image, 
                                a 10s video, or a complex Flow Studio DAG), credits are held in temporary reservation. If the upstream model provider 
                                (e.g., FLUX, Kling, Hailuo, Claude) encounters a network timeout, safety error, or backend pipeline failure, 
                                the reserved credits are automatically released back to your available balance with zero deduction.
                            </li>
                            <li>
                                <strong>Corrupted Outputs &amp; Bug Restorations:</strong> In rare cases where a generation completes but the resulting 
                                file is corrupted, truncated, or unusable due to a verified platform bug, you may contact our billing team at 
                                <a href="mailto:billing@sceneity.com">billing@sceneity.com</a> within 14 days with the Task ID or generation timestamp. 
                                Upon verification, our team will credit equivalent replacement tokens to your wallet.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>5. Chargebacks, Disputes &amp; Account Protection</h2>
                        <p>
                            If you notice an unrecognized charge on your bank or credit card statement, please contact our support team immediately 
                            before initiating a bank dispute or chargeback. We resolve billing discrepancies quickly and fairly.
                        </p>
                        <p>
                            Filing an unjustified chargeback without contacting our support team constitutes a breach of our Terms of Service and 
                            will result in an automatic security freeze on your account, pending the outcome of the merchant investigation.
                        </p>
                    </section>

                    <section>
                        <h2>6. How to Request a Billing Review or Refund</h2>
                        <p>
                            To submit a refund inquiry or request a credit balance adjustment, please email our billing department with the following details:
                        </p>
                        <ul>
                            <li>Your registered account email address.</li>
                            <li>The transaction invoice number or receipt ID.</li>
                            <li>A brief description of the issue or reason for the request.</li>
                        </ul>
                        <p>
                            Contact: <a href="mailto:billing@sceneity.com">billing@sceneity.com</a><br />
                            Average review turnaround: Under 24 business hours.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/refund-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
