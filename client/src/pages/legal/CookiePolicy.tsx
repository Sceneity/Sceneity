/**
 * Cookie Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function CookiePolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.cookiePolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Cookie Policy" />
                
                <header className="legal-header">
                    <h1>Cookie Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Cookie Transparency</p>
                    <p>
                        Sceneity uses essential cookies and local storage tokens to keep you securely signed in, protect against fraud, 
                        and preserve your creative studio preferences (such as canvas state and theme). We do not use third-party tracking 
                        cookies to sell your personal information.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. What Are Cookies &amp; Web Storage?</h2>
                        <p>
                            Cookies are small text files placed on your computer or mobile device when you visit websites. 
                            Alongside cookies, modern web applications utilize Web Storage (HTML5 `localStorage` and `sessionStorage`) 
                            to store data locally in your browser. In this policy, we refer to all such client-side storage technologies 
                            collectively as "Cookies".
                        </p>
                    </section>

                    <section>
                        <h2>2. Categories of Cookies We Use</h2>
                        <p>We classify our cookies into the following specific functional categories:</p>
                        <ul>
                            <li>
                                <strong>Strictly Necessary / Essential Cookies:</strong> These cookies are vital for the operation of the Platform. 
                                They include authentication tokens (`auth_token`), cross-site request forgery (CSRF) tokens, and load-balancer 
                                routing cookies that keep you authenticated across web socket and API requests. Without these cookies, you cannot log in.
                            </li>
                            <li>
                                <strong>Functionality &amp; Preference Cookies:</strong> These cookies remember your customizable choices, such as your 
                                preferred visual theme (dark or light mode), Flow Studio canvas pan/zoom coordinates, recent model selections, 
                                and audio playback volume settings.
                            </li>
                            <li>
                                <strong>Performance &amp; Telemetry Cookies:</strong> These collect aggregated, non-personally identifiable diagnostic 
                                metrics regarding page load durations, generation processing latencies, and JavaScript client errors, helping us optimize infrastructure.
                            </li>
                            <li>
                                <strong>Security &amp; Fraud Prevention:</strong> Set by our payment gateways (Razorpay and PayPal) during checkout 
                                to detect fraudulent automated card testing and bot attacks.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. Cookie Inventory Table</h2>
                        <div className="legal-table-wrap">
                            <table className="legal-table">
                                <thead>
                                    <tr>
                                        <th>Cookie / Key Name</th>
                                        <th>Storage Type</th>
                                        <th>Category</th>
                                        <th>Duration</th>
                                        <th>Purpose</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td><code>auth_token</code></td>
                                        <td>LocalStorage / Cookie</td>
                                        <td>Strictly Necessary</td>
                                        <td>30 Days / Session</td>
                                        <td>Maintains secure user authentication session</td>
                                    </tr>
                                    <tr>
                                        <td><code>sceneity_theme</code></td>
                                        <td>LocalStorage</td>
                                        <td>Functional</td>
                                        <td>Persistent</td>
                                        <td>Remembers light/dark theme preference</td>
                                    </tr>
                                    <tr>
                                        <td><code>flow_canvas_state</code></td>
                                        <td>SessionStorage</td>
                                        <td>Functional</td>
                                        <td>Session</td>
                                        <td>Saves active node zoom and viewport coordinates</td>
                                    </tr>
                                    <tr>
                                        <td><code>_rzp_session</code></td>
                                        <td>Cookie (Third-Party)</td>
                                        <td>Security</td>
                                        <td>Session</td>
                                        <td>Razorpay fraud prevention and payment verification</td>
                                    </tr>
                                    <tr>
                                        <td><code>__paypal_storage__</code></td>
                                        <td>Cookie (Third-Party)</td>
                                        <td>Security</td>
                                        <td>Session</td>
                                        <td>PayPal checkout session management</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section>
                        <h2>4. Managing &amp; Controlling Cookies</h2>
                        <p>
                            Most web browsers allow you to manage your cookie preferences through their configuration menus. 
                            You can set your browser to block cookies or notify you when a cookie is being set:
                        </p>
                        <ul>
                            <li><strong>Google Chrome:</strong> Settings &gt; Privacy and security &gt; Third-party cookies.</li>
                            <li><strong>Mozilla Firefox:</strong> Settings &gt; Privacy &amp; Security &gt; Enhanced Tracking Protection.</li>
                            <li><strong>Apple Safari:</strong> Preferences &gt; Privacy &gt; Block all cookies.</li>
                            <li><strong>Microsoft Edge:</strong> Settings &gt; Cookies and site permissions.</li>
                        </ul>
                        <p>
                            <em>Note:</em> Because essential cookies are strictly necessary to maintain authentication and encrypt generation requests, 
                            blocking all cookies will prevent you from signing in or utilizing our studio tools.
                        </p>
                    </section>

                    <section>
                        <h2>5. Inquiries Regarding Cookies</h2>
                        <p>
                            If you have any questions about our use of cookies or privacy practices, please contact our team at 
                            <a href="mailto:privacy@sceneity.com">privacy@sceneity.com</a>.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/cookie-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
