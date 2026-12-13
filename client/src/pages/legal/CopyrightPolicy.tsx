/**
 * Copyright & DMCA Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function CopyrightPolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.copyrightPolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Copyright & DMCA Policy" />
                
                <header className="legal-header">
                    <h1>Copyright &amp; DMCA Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Digital Millennium Copyright Act Compliance</p>
                    <p>
                        Sceneity respects the intellectual property rights of authors, creators, and copyright holders. 
                        In accordance with the Digital Millennium Copyright Act of 1998 (17 U.S.C. &sect; 512), we will respond 
                        expeditiously to notices of alleged infringement that comply with statutory requirements.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Intellectual Property Commitment</h2>
                        <p>
                            Sceneity provides cloud-based creative tools that enable users to synthesize original media. 
                            Users are strictly prohibited from using our services to infringe upon the trademarks, copyrights, 
                            patents, or trade secrets of any party. We maintain a clear notice-and-takedown procedure and a formal 
                            repeat infringer policy.
                        </p>
                    </section>

                    <section>
                        <h2>2. Notice and Takedown Procedure (17 U.S.C. &sect; 512)</h2>
                        <p>
                            If you believe that your copyrighted work has been copied, displayed, or distributed through Sceneity 
                            in a manner that constitutes copyright infringement, you or your authorized agent may send a formal DMCA 
                            Notice to our Designated Copyright Agent containing the following statutory information:
                        </p>
                        <ol>
                            <li>A physical or electronic signature of a person authorized to act on behalf of the copyright owner.</li>
                            <li>Identification of the copyrighted work claimed to have been infringed, or a representative list of such works.</li>
                            <li>Identification of the material that is claimed to be infringing and information reasonably sufficient to permit us to locate the material (e.g., exact URLs or asset identifiers).</li>
                            <li>Your contact information, including your full legal name, physical address, telephone number, and email address.</li>
                            <li>A statement that you have a good faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.</li>
                            <li>A statement that the information in the notification is accurate, and under penalty of perjury, that you are authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.</li>
                        </ol>
                    </section>

                    <section>
                        <h2>3. Designated Copyright Agent Contact Information</h2>
                        <p>All notices of claimed copyright infringement should be directed to our Designated Agent:</p>
                        <p>
                            <strong>Sceneity Inc. &bull; Attn: DMCA Copyright Agent</strong><br />
                            Email: <a href="mailto:dmca@sceneity.com">dmca@sceneity.com</a><br />
                            Mailing Address: 100 Montgomery St, Suite 1400, San Francisco, CA 94104, USA<br />
                            Telephone: +1 (800) 555-0199
                        </p>
                    </section>

                    <section>
                        <h2>4. Counter-Notification Process (17 U.S.C. &sect; 512(g))</h2>
                        <p>
                            If content you created or uploaded has been removed or disabled as a result of a DMCA takedown notice, and you believe 
                            the removal was the result of mistake, misidentification, or fair use, you may submit a Counter-Notification to our 
                            Designated Agent containing:
                        </p>
                        <ul>
                            <li>Your physical or electronic signature.</li>
                            <li>Identification of the material that has been removed or disabled, and the location where it appeared prior to removal.</li>
                            <li>A statement under penalty of perjury that you have a good faith belief that the material was removed or disabled as a result of mistake or misidentification.</li>
                            <li>Your legal name, address, telephone number, and a statement that you consent to the jurisdiction of the Federal District Court for the judicial district in which your address is located (or Delaware if outside the US), and that you will accept service of process from the person who provided the original takedown notice.</li>
                        </ul>
                        <p>
                            Upon receipt of a valid Counter-Notification, we will promptly forward it to the original complainant. 
                            Under 17 U.S.C. &sect; 512(g)(2)(C), the removed material may be restored within 10 to 14 business days unless 
                            the copyright owner files an action seeking a court order against the subscriber.
                        </p>
                    </section>

                    <section>
                        <h2>5. Repeat Infringer Policy</h2>
                        <p>
                            In accordance with Section 512(i)(1)(A) of the DMCA, Sceneity maintains a strict policy of terminating, 
                            in appropriate circumstances, the accounts of users who are repeat copyright infringers. A user who is the subject 
                            of two or more verified, non-overturned DMCA takedown notices within a twelve-month period will have their account 
                            permanently terminated and access to all generation engines revoked.
                        </p>
                    </section>

                    <section>
                        <h2>6. Bad Faith &amp; False Statements (Section 512(f))</h2>
                        <p>
                            Please note that under 17 U.S.C. &sect; 512(f), any person who knowingly materially misrepresents that material or activity 
                            is infringing, or that material was removed by mistake or misidentification, may be subject to substantial liability, 
                            including damages, court costs, and attorney's fees incurred by Sceneity or the targeted user.
                        </p>
                    </section>

                    <section>
                        <h2>7. AI Models &amp; Synthetic Outputs</h2>
                        <p>
                            Sceneity operates as a cloud-based multi-model orchestration platform. While modern generative models produce novel 
                            synthetic tokens and pixel latents, users are reminded that deliberate prompt engineering designed to produce exact duplicates 
                            of existing copyrighted illustrations or media may expose the user to copyright liability.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/copyright-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
