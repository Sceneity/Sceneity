/**
 * Terms of Service Page - Sceneity AI Multimodal Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function Terms() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.terms} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Terms of Service" />
                
                <header className="legal-header">
                    <h1>Terms of Service</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Summary of Core Principles</p>
                    <p>
                        You own the content and prompts you submit to Sceneity, and, subject to third-party model open-source licenses, 
                        you own the generated outputs you create. Subscriptions automatically renew unless cancelled. We never use your private 
                        generations to train public foundation models without your express opt-in consent.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Acceptance of Terms &amp; Eligibility</h2>
                        <p>
                            These Terms of Service ("Terms") constitute a legally binding agreement between you ("User", "you", or "your") 
                            and Sceneity Inc. ("Sceneity", "we", "our", or "us"). By creating an account, accessing, browsing, or using 
                            our web application, mobile interfaces, APIs, or software services (collectively, the "Platform"), you agree 
                            to be bound by these Terms and our related policies, including our <a href="/privacy">Privacy Policy</a>, 
                            <a href="/acceptable-use">Acceptable Use Policy</a>, and <a href="/credit-usage-policy">Credit Usage Policy</a>.
                        </p>
                        <p>
                            You must be at least 18 years of age (or the legal age of majority in your jurisdiction) to form a binding contract. 
                            If you are between the ages of 13 and 17, you may use the Platform only under the supervision and with the express consent 
                            of a parent or legal guardian who agrees to be bound by these Terms.
                        </p>
                    </section>

                    <section>
                        <h2>2. Description of Multimodal Services</h2>
                        <p>
                            Sceneity provides a comprehensive cloud-based artificial intelligence studio that facilitates generative media creation, 
                            automated workflows, and multi-model orchestration. The Platform features include:
                        </p>
                        <ul>
                            <li><strong>Conversational &amp; Reasoning AI:</strong> Multi-model LLM chat powered by Google Gemini, Anthropic Claude, DeepSeek, and OpenAI architectures.</li>
                            <li><strong>Image Studio &amp; Neural Editing:</strong> High-resolution text-to-image synthesis (FLUX Dev, FLUX Pro, SDXL), inpainting, outpainting, background removal, and 4x neural upscaling.</li>
                            <li><strong>AI Video Generation &amp; Timeline Editor:</strong> Generative video synthesis (Wan 2.1, Kling, Hailuo, MiniMax), automated captions, voiceover dubbing, and AI talking head lip-sync.</li>
                            <li><strong>Audio &amp; Voice Synthesis:</strong> High-fidelity text-to-speech, neural audio enhancement, and custom voice cloning.</li>
                            <li><strong>Flow Studio (Visual Node Graphs):</strong> Node-based directed acyclic graph (DAG) pipelines connecting text, image, video, audio, 3D mesh, and router logic into unified automated workflows.</li>
                            <li><strong>Storyboard Studio:</strong> Script-to-scene planning, automated visual beat breakdown, and multi-shot continuous video rendering.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. User Accounts, Credentials &amp; Security</h2>
                        <p>
                            To utilize our generation engines, you must register for an account using verified authentication credentials. 
                            You agree to supply accurate, current, and complete information during registration and maintain its accuracy.
                        </p>
                        <p>
                            You are solely responsible for maintaining the confidentiality of your credentials and API keys. All actions taken 
                            under your account are your responsibility. You must immediately notify Sceneity at <a href="mailto:security@sceneity.com">security@sceneity.com</a> 
                            if you become aware of any unauthorized access, security incident, or credential compromise.
                        </p>
                    </section>

                    <section>
                        <h2>4. Credit Economy, Metering &amp; Allocations</h2>
                        <p>
                            Usage of computational inference engines on Sceneity is governed by a unified platform credit system:
                        </p>
                        <ul>
                            <li><strong>Free Daily Allowance:</strong> Free tier users receive 100 daily replenishment credits resetting at 00:00 UTC. Unused daily credits do not accumulate across calendar days.</li>
                            <li><strong>Monthly Subscription Quotas:</strong> Paid tiers receive fixed monthly allocations (Basic: 2,000 credits, Pro: 5,000 credits, Power: 10,000 credits). Subscription credits do not roll over between billing cycles.</li>
                            <li><strong>Pay-As-You-Go Add-On Credits:</strong> Supplementary credit packs purchased separately never expire while your account remains active and in good standing.</li>
                            <li><strong>Two-Phase Reservation Protocol:</strong> When initiating resource-intensive asynchronous jobs (such as video renders or Flow graphs), credits are temporarily reserved. Credits are permanently debited upon successful completion, or automatically released back to your balance if an upstream provider fails.</li>
                        </ul>
                        <p>
                            Complete credit costs per modality are enumerated in our <a href="/credit-usage-policy">Credit Usage Policy</a> and <a href="/credits">Credit Rates Table</a>.
                        </p>
                    </section>

                    <section>
                        <h2>5. Subscription Billing, Auto-Renewal &amp; Payments</h2>
                        <p>
                            Paid subscriptions are billed in advance on a recurring monthly or annual basis starting on your subscription activation date. 
                            Unless explicitly cancelled before the end of the current billing cycle, your subscription will automatically renew at the then-current standard rate.
                        </p>
                        <p>
                            Payments are processed through certified PCI-DSS compliant third-party processors including Razorpay and PayPal. 
                            By subscribing, you authorize Sceneity and its payment processors to charge your selected payment method. 
                            All prices are exclusive of applicable value-added tax (VAT), goods and services tax (GST), or sales taxes unless specifically indicated.
                        </p>
                    </section>

                    <section>
                        <h2>6. Ownership &amp; Intellectual Property Rights</h2>
                        <p>
                            <strong>Your Inputs:</strong> You retain full title, copyright, and all intellectual property rights in the prompts, text, source images, audio recordings, video footage, and other assets you upload or submit to the Platform ("User Inputs").
                        </p>
                        <p>
                            <strong>Generated Outputs:</strong> Subject to your compliance with these Terms and applicable third-party foundation model license terms (e.g., FLUX, Stable Diffusion, open weights licenses), Sceneity hereby assigns to you all of its right, title, and interest (if any) in and to the content generated by the Platform from your inputs ("Generated Outputs").
                        </p>
                        <p>
                            <strong>Sceneity Platform Property:</strong> Sceneity and its licensors retain all rights, title, and interest in and to the Platform codebase, UI design, vector iconography, workflow canvas engine, algorithms, logos, trademarks, and documentation. You may not copy, reverse engineer, decompile, or frame the Platform.
                        </p>
                    </section>

                    <section>
                        <h2>7. Commercial Usage &amp; Monetization</h2>
                        <p>
                            Users on paid subscription tiers (Basic, Pro, Power) and users consuming purchased credit packs are granted full commercial rights 
                            to their Generated Outputs. You may sell, license, broadcast, publish, or incorporate Generated Outputs into commercial software, 
                            advertising, films, and physical merchandise, provided the output does not violate our <a href="/acceptable-use">Acceptable Use Policy</a>.
                        </p>
                    </section>

                    <section>
                        <h2>8. Prohibited Conduct &amp; Acceptable Use</h2>
                        <p>
                            You agree not to use Sceneity to generate, upload, distribute, or facilitate:
                        </p>
                        <ul>
                            <li>Child Sexual Abuse Material (CSAM) or any exploitation of minors under any circumstances.</li>
                            <li>Non-consensual sexually explicit content, deepfakes, or harassment of individuals.</li>
                            <li>Malware, viruses, ransomware, phishing schemes, or automated exploits.</li>
                            <li>Synthesized materials designed to disrupt critical infrastructure, fabricate biological or chemical weapons, or incite violence.</li>
                            <li>Automated scraping, denial-of-service attacks, rate-limit circumvention, or multi-account credit farming.</li>
                        </ul>
                        <p>
                            Detailed guidelines are set forth in our dedicated <a href="/acceptable-use">Acceptable Use Policy</a>.
                        </p>
                    </section>

                    <section>
                        <h2>9. Generative AI Disclaimer &amp; Limitations</h2>
                        <p>
                            Artificial intelligence models operate probabilistically. Due to the inherent nature of deep neural networks, 
                            outputs may occasionally be inaccurate, unexpected, or non-deterministic. Sceneity does not warrant that Generated Outputs 
                            are factually correct, unique, or legally protectable in all jurisdictions.
                        </p>
                        <p>
                            The Platform is provided on an <strong>"AS IS"</strong> and <strong>"AS AVAILABLE"</strong> basis. Sceneity disclaims all warranties, 
                            express or implied, including merchantability, fitness for a particular purpose, and non-infringement.
                        </p>
                    </section>

                    <section>
                        <h2>10. Upstream Model Providers &amp; Fallbacks</h2>
                        <p>
                            Sceneity interfaces with upstream artificial intelligence foundation models and GPU infrastructure partners. 
                            While we maintain resilient multi-provider fallback architectures, temporary latency or outages originating from upstream 
                            model APIs may occur. We are not liable for transient downstream disruptions caused by external model providers.
                        </p>
                    </section>

                    <section>
                        <h2>11. Limitation of Liability &amp; Indemnification</h2>
                        <p>
                            To the maximum extent permitted by applicable law, in no event shall Sceneity, its directors, officers, employees, or partners 
                            be liable for any indirect, punitive, incidental, special, or consequential damages arising out of your use of the Platform. 
                            Our aggregate cumulative liability shall not exceed the total amount paid by you to Sceneity in the twelve (12) months preceding the claim.
                        </p>
                        <p>
                            You agree to indemnify and hold harmless Sceneity and its affiliates from any third-party claims, liabilities, damages, or costs 
                            arising from your breach of these Terms or your Generated Outputs.
                        </p>
                    </section>

                    <section>
                        <h2>12. Termination &amp; Suspension</h2>
                        <p>
                            We reserve the right to suspend or terminate your account immediately without prior notice or refund if you breach these Terms, 
                            fail to make required payments, or engage in abusive platform behavior. You may terminate your account at any time via your account settings.
                        </p>
                    </section>

                    <section>
                        <h2>13. Governing Law &amp; Dispute Resolution</h2>
                        <p>
                            These Terms shall be governed by and construed in accordance with the laws of Delaware, United States, without regard to conflict of law rules. 
                            Any dispute arising under these Terms shall be resolved through confidential binding arbitration under the rules of the American Arbitration Association, 
                            except where prohibited by mandatory local consumer protection law.
                        </p>
                    </section>

                    <section>
                        <h2>14. Modifications &amp; Inquiries</h2>
                        <p>
                            We may revise these Terms from time to time. Material changes will be communicated via in-app notification or email at least 15 days 
                            prior to taking effect. For legal inquiries, contact our legal counsel at <a href="mailto:legal@sceneity.com">legal@sceneity.com</a>.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/terms" />
            </main>

            <LegalFooter />
        </div>
    );
}
