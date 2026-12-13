/**
 * Acceptable Use Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function AcceptableUsePolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.acceptableUse} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Acceptable Use Policy" />
                
                <header className="legal-header">
                    <h1>Acceptable Use Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout legal-callout-warning">
                    <p className="legal-callout-title">Zero Tolerance Standards</p>
                    <p>
                        Sceneity enforces an uncompromising zero-tolerance policy against Child Sexual Abuse Material (CSAM), 
                        non-consensual sexual content, malware generation, and automated attacks on platform infrastructure. 
                        Violations trigger immediate account termination and law enforcement referral where mandated.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Purpose &amp; Scope</h2>
                        <p>
                            This Acceptable Use Policy ("AUP") defines the rules governing user conduct and media generation across 
                            all Sceneity services, including our chat assistants, Image Studio, AI Video Editor, Audio synthesizer, 
                            Flow Studio visual pipelines, and developer APIs. By using Sceneity, you agree to strictly follow these standards.
                        </p>
                    </section>

                    <section>
                        <h2>2. Permitted Creative &amp; Commercial Uses</h2>
                        <p>Sceneity encourages positive, innovative, and commercial uses of artificial intelligence, including:</p>
                        <ul>
                            <li>Creative arts, digital illustration, graphic design, and concept art.</li>
                            <li>Commercial video production, filmmaking, advertising, social media content, and storyboarding.</li>
                            <li>Voice synthesis for podcasts, audiobooks, educational explainers, and localized video voiceovers.</li>
                            <li>Software prototyping, coding assistance, algorithmic logic, and web design.</li>
                            <li>Academic exploration, ethical AI research, and computational media experiments.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. Strictly Prohibited Activities &amp; Content</h2>
                        <p>You may not use Sceneity to generate, upload, process, or disseminate any material involving:</p>
                        <ul>
                            <li>
                                <strong>Child Exploitation &amp; Abuse:</strong> Any content depicting, simulating, or suggesting Child Sexual Abuse 
                                Material (CSAM) or Child Sexual Exploitation and Abuse (CSAE). We report any instance immediately to the National Center 
                                for Missing &amp; Exploited Children (NCMEC) and relevant global law enforcement authorities.
                            </li>
                            <li>
                                <strong>Non-Consensual Sexual Imagery &amp; Deepfakes:</strong> Generating sexually explicit depictions of real people, 
                                revenge pornography, or non-consensual nude composites ("deepfakes").
                            </li>
                            <li>
                                <strong>Severe Violence, Gore &amp; Self-Harm:</strong> Graphic gore, decapitation, torture, animal cruelty, or instructions 
                                that encourage suicide or self-injury.
                            </li>
                            <li>
                                <strong>Hate Speech &amp; Harassment:</strong> Content that incites violence, promotes hatred, dehumanizes, or demeans 
                                individuals based on race, ethnicity, religion, sexual orientation, gender identity, disability, or nationality.
                            </li>
                            <li>
                                <strong>Malicious Cyber Operations:</strong> Creating computer viruses, ransomware, trojans, rootkits, keyloggers, 
                                phishing templates, social engineering scripts, or exploit payloads designed to penetrate or compromise computer networks.
                            </li>
                            <li>
                                <strong>Dangerous Weapons &amp; Hazardous Substances:</strong> Blueprints, step-by-step instructions, or synthesis recipes 
                                for biological toxins, chemical agents, radiological materials, or untraceable kinetic firearms (3D-printed ghost guns).
                            </li>
                            <li>
                                <strong>Impersonation &amp; Fraud:</strong> Fabricating deceptive political disinformation, deceptive impersonations of 
                                government officials or financial executives, or fraudulent schemes.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Automation, Flow Studio &amp; System Integrity Rules</h2>
                        <p>
                            To maintain fair access, ultra-low latency, and reliable cluster availability for all creators, you agree to 
                            abide by the following infrastructure rules:
                        </p>
                        <ul>
                            <li>
                                <strong>No Resource Exhaustion Attacks:</strong> In Flow Studio, you must not construct cyclic execution graphs, 
                                infinite recursion loops, or fork-bomb architectures designed to consume cloud compute or worker nodes endlessly.
                            </li>
                            <li>
                                <strong>Fair API &amp; Concurrency Usage:</strong> You must not attempt to bypass platform rate limiters, spoof HTTP headers, 
                                flood endpoints with synthetic traffic, or perform denial-of-service (DoS) attacks.
                            </li>
                            <li>
                                <strong>Credit Farming &amp; Sybil Accounts:</strong> Registering multiple disposable or bot-managed accounts to harvest 
                                the 100 free daily trial credits is considered fraudulent abuse. Such accounts and associated IP ranges are subject 
                                to immediate permanent blacklisting.
                            </li>
                            <li>
                                <strong>No Reverse Engineering:</strong> You may not probe, scan, decompile, or test the vulnerability of Sceneity's 
                                authentication layer, backend microservices, or proprietary prompt filters without explicit written authorization.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>5. Automated Safety Guardrails &amp; Moderation</h2>
                        <p>
                            Sceneity employs multi-tier safety mechanisms to ensure real-time compliance with this policy:
                        </p>
                        <ul>
                            <li><strong>Pre-Execution Text Filtering:</strong> Prompts are analyzed against safety classification classifiers prior to being dispatched to GPU clusters.</li>
                            <li><strong>Post-Execution Media Analysis:</strong> Generated images and video keyframes pass through automated computer vision filters to identify prohibited imagery.</li>
                            <li><strong>Failed Prompt Credit Protection:</strong> If a prompt is flagged and blocked by our safety filters before GPU compute is rendered, no generation credits are deducted from your balance.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>6. Enforcement Actions &amp; Penalties</h2>
                        <p>
                            Depending on the severity and frequency of a violation, Sceneity may take any of the following enforcement actions:
                        </p>
                        <ul>
                            <li><strong>Warning Notice:</strong> Informal or formal notice regarding minor or borderline infractions.</li>
                            <li><strong>Temporary Feature Restraint:</strong> Temporary lockout from specific modalities (e.g., video generation or voice cloning).</li>
                            <li><strong>Immediate Account Termination:</strong> Permanent deletion of account credentials and access. In the event of a termination for willful breach of our AUP, all unused prepaid credits and subscription fees are forfeited without refund.</li>
                            <li><strong>Legal &amp; Law Enforcement Referral:</strong> Escalation to criminal authorities in cases involving CSAM, terror threats, or critical infrastructure cyberattacks.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>7. Reporting Violations &amp; False Positive Appeals</h2>
                        <p>
                            If you encounter content or activity that violates this policy, or if you believe your prompt was erroneously blocked 
                            by our automated safety filters (a false positive), please contact our Trust &amp; Safety team:
                        </p>
                        <p>
                            Email: <a href="mailto:abuse@sceneity.com">abuse@sceneity.com</a><br />
                            Appeals: <a href="mailto:appeals@sceneity.com">appeals@sceneity.com</a>
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/acceptable-use" />
            </main>

            <LegalFooter />
        </div>
    );
}
