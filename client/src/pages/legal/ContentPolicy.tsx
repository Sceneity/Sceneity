/**
 * Content Policy Page - Sceneity AI Platform
 */

import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function ContentPolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.contentPolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Content Policy" />
                
                <header className="legal-header">
                    <h1>Content Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Creative Freedom with Ethical Responsibility</p>
                    <p>
                        Sceneity is built for professional storytellers, creators, artists, and engineers. We provide broad latitude for 
                        creative storytelling and fiction, while enforcing clear boundaries against harmful, non-consensual, and deceptive media.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Introduction &amp; Core Philosophy</h2>
                        <p>
                            Generative AI unlocks unprecedented creative superpowers. With that power comes the responsibility to ensure that synthetic 
                            media is generated ethically. This Content Policy sets clear standards for prompts submitted and outputs generated across 
                            our text, image, video, audio, and visual workflow tools.
                        </p>
                    </section>

                    <section>
                        <h2>2. Visual Media Standards (Images, Videos &amp; 3D)</h2>
                        <p>When generating images or video animations with engines such as FLUX, SDXL, Wan 2.1, Kling, or Hailuo, you must adhere to the following:</p>
                        <ul>
                            <li>
                                <strong>Explicit Sexual Acts &amp; Pornography:</strong> Generation of explicit sexual intercourse, genitalia displays, 
                                and hardcore pornographic imagery is strictly prohibited. Classical artistic nudity in non-sexual historical or sculptural 
                                contexts may be permitted subject to automated classifier discretion.
                            </li>
                            <li>
                                <strong>Graphic Violence &amp; Gore:</strong> Depictions of extreme butchery, severed human limbs, decapitations, and gratuitous 
                                bodily mutilation are barred. Cinematic fictional action (e.g., stylized superhero duels, fantasy battles) is permitted.
                            </li>
                            <li>
                                <strong>Self-Harm &amp; Eating Disorders:</strong> Images or animations glorifying cutting, self-mutilation, suicide ideation, 
                                or severe anorexia are strictly blocked.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>3. Real Persons, Likeness &amp; Voice Cloning Ethics</h2>
                        <p>
                            Sceneity provides cutting-edge neural voice cloning and lip-sync technologies. Because voice and visual likeness are intensely 
                            personal assets, we mandate the following rules:
                        </p>
                        <ul>
                            <li>
                                <strong>Affirmative Consent for Voice Cloning:</strong> You must have the explicit permission of any living person before 
                                uploading their audio recordings to generate an AI voice clone. Using cloned voices to deceive friends, family, banks, or employers is strictly prohibited.
                            </li>
                            <li>
                                <strong>Public Officials &amp; Electoral Integrity:</strong> Creating synthetic audio or video of political candidates, elected 
                                officials, or government representatives to deceive voters, simulate fraudulent official announcements, or manipulate elections 
                                is an immediate basis for permanent ban.
                            </li>
                            <li>
                                <strong>Parody &amp; Satire:</strong> Satirical creative commentary is protected, provided that synthetic media is clearly labeled 
                                as synthetic and does not attempt to mislead viewers regarding historical facts or authentic statements.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>4. Trademarks, Protected Characters &amp; Intellectual Property</h2>
                        <p>
                            While our models understand millions of cultural concepts, including fictional characters, logos, and famous art styles:
                        </p>
                        <ul>
                            <li>
                                <strong>User Liability for Commercial Use:</strong> If you use Sceneity to generate imagery featuring protected third-party 
                                trademarks (such as recognizable corporate brand marks, licensed superhero characters, or copyrighted toys), you are solely 
                                responsible for securing any necessary commercial licensing from the trademark owner prior to monetization.
                            </li>
                            <li>
                                <strong>Artist Style Prompts:</strong> You may reference historical art movements (e.g., "in the style of Impressionism, Renaissance, 
                                Cyberpunk"). However, creating exact visual forgeries intended to pass as authentic originals of living working artists is discouraged 
                                and may be restricted.
                            </li>
                        </ul>
                    </section>

                    <section>
                        <h2>5. Professional Advice &amp; High-Stakes Disclaimers</h2>
                        <p>
                            Generative AI models are predictive pattern-recognition engines, not certified professionals. AI outputs generated by Sceneity 
                            must never be utilized as:
                        </p>
                        <ul>
                            <li><strong>Medical Diagnosis or Treatment:</strong> Do not rely on AI for clinical medical guidance, pharmacological dosages, or mental health therapy.</li>
                            <li><strong>Legal Counsel:</strong> Generated contracts, briefs, or legal commentary do not constitute formal legal advice.</li>
                            <li><strong>Financial or Investment Recommendations:</strong> Generative models cannot guarantee financial accuracy or regulatory fiduciary compliance.</li>
                        </ul>
                    </section>

                    <section>
                        <h2>6. Watermarking, Provenance &amp; C2PA Standards</h2>
                        <p>
                            Sceneity supports industry-wide media transparency. Where supported by underlying foundational models and export formats, 
                            generated files may embed cryptographic Coalition for Content Provenance and Authenticity (C2PA) metadata or invisible 
                            digital watermarks (such as SynthID) denoting their synthetic provenance. Attempting to deliberately strip security metadata 
                            for deceptive intent is a violation of this policy.
                        </p>
                    </section>

                    <section>
                        <h2>7. Automated Filtering &amp; Content Review</h2>
                        <p>
                            We employ multi-layer automated filters that evaluate text prompts, input images, and final media files. 
                            If you believe your creative prompt was flagged incorrectly by an automated classifier, please reach out to our team at 
                            <a href="mailto:content-appeals@sceneity.com">content-appeals@sceneity.com</a> with the prompt and project details for review.
                        </p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/content-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
