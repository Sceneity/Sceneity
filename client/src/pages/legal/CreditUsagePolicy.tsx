import React from 'react';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

const creditRows = [
    ['Chat', 'Basic chat', '1 credit'],
    ['Chat', 'Long chat', '2 credits'],
    ['Chat', 'Reasoning', '5 credits'],
    ['Chat', 'Coding', '8 credits'],
    ['Image generation', 'Standard image', '15 credits'],
    ['Image generation', 'HD or premium HD image', '25 credits'],
    ['Image editing', 'Background remove', '8 credits'],
    ['Image editing', 'Edit image, object remove, or background replace', '10 credits'],
    ['Image editing', 'Outpaint / expand', '20 credits'],
    ['Image editing', 'AI upscale 2x / 4x', '15 / 30 credits'],
    ['Video generation', '5s / 8s / 10s / 15s / 20s video', '150 / 250 / 350 / 500 / 700 credits'],
    ['Video editing', 'Auto caption & subtitles', '10 credits'],
    ['Video editing', 'AI talking head (lip-sync)', '40 credits'],
    ['Video editing', 'Script-to-video breakdown', '15 credits'],
    ['Video editing', 'Voiceover synthesis', '5 credits'],
    ['Video editing', 'Sound effects (SFX)', '5 credits'],
    ['Video editing', 'AI director automated edit', '10 credits'],
    ['Video editing', 'Video-to-SFX pipeline', '12 credits'],
    ['Video editing', 'Background remove or object remove', '30 credits'],
    ['Video editing', 'AI enhance or AI upscale', '50 credits'],
    ['Video editing', 'AI reframe or AI translate', '20 credits'],
    ['Video editing', 'AI voice clone', '50 credits'],
    ['Flow Studio', 'Text / LLM reasoning node', '2 credits'],
    ['Flow Studio', 'Image generation node', '15 credits'],
    ['Flow Studio', 'Video animation node', '25 credits'],
    ['Flow Studio', 'Text-to-speech node', '5 credits'],
    ['Flow Studio', 'AI music & song node', '40 credits'],
    ['Flow Studio', '3D mesh generator node', '35 credits'],
    ['Flow Studio', 'Image resize / filter node', '1 credit'],
    ['Flow Studio', 'Inputs, routers, and logic nodes', '0 credits (Free)'],
    ['Storyboard', 'Script breakdown & scene planning', '15 credits'],
    ['Storyboard', 'Multi-scene video render', '150 - 700 credits'],
    ['Audio', 'Text to speech or speech to text', '5 credits'],
    ['Audio', 'Voice clone', '50 credits'],
    ['Audio', 'Audio cleanup', '10 credits'],
    ['Music', 'AI music 30s / 60s', '40 / 80 credits'],
];

const apiAccessRows = [
    ['Free', 'Gemini Flash Lite, DeepSeek V4 Flash, DeepSeek Chat', 'FLUX Schnell', 'Trial / MiniMax', 'Basic TTS', 'Flow Studio (Trial)'],
    ['Basic', 'Gemini Flash with DeepSeek fallback', 'FLUX Dev, SDXL', 'Wan 2.1, Hailuo', 'Basic TTS, Basic Music', 'Flow Studio (Unlimited)'],
    ['Pro', 'Gemini Flash, DeepSeek, Claude Sonnet for coding', 'FLUX Pro, SDXL Turbo', 'Kling Standard, Wan 2.1 Pro', 'Pro Voice, Pro Music', 'Flow Studio & Storyboard Studio'],
    ['Power', 'GPT-5.5, Claude Sonnet, Gemini Pro', 'FLUX Pro, GPT Image, Premium Editor', 'Kling Pro, Veo, Premium Video', 'ElevenLabs-quality Voice, Premium Music', 'Flow Studio & Storyboard (Priority)'],
];

export default function CreditUsagePolicy() {
    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.creditUsagePolicy} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Credit Usage Policy" />
                <header className="legal-header">
                    <h1>Credit Usage Policy</h1>
                    <p className="last-updated">Effective Date: September 2026 &bull; Version 3.4</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Unified Credit Metering</p>
                    <p>
                        Sceneity operates on a transparent computational credit economy. Free users receive 100 daily replenishment credits, 
                        and paid subscribers receive generous monthly allowances (Basic: 2,000, Pro: 5,000, Power: 10,000). 
                        Non-AI editing tools (cropping, trimming, standard timeline manipulation) are 100% free of credit consumption.
                    </p>
                </div>

                <article className="legal-content">
                    <section>
                        <h2>1. Monthly Credits &amp; Daily Free Allocations</h2>
                        <p>Subscribers receive credits as part of their plan. Basic includes 2,000 monthly credits, Pro includes 5,000 monthly credits, and Power includes 10,000 monthly credits. Free accounts receive 100 daily replenishment credits resetting at 00:00 UTC for trial use.</p>
                    </section>

                    <section>
                        <h2>2. Expiration</h2>
                        <p>Monthly subscription credits do not roll over. Unused credits from your subscription allowance expire at the end of your billing cycle. Pay-as-you-go and add-on credits, however, do not expire as long as your account remains active.</p>
                    </section>

                    <section>
                        <h2>3. API Access by Plan</h2>
                        <p>Available APIs and models depend on your subscription tier. The system may route a request to the primary provider, a configured fallback provider, or a compatible provider for the selected feature.</p>
                        <div className="legal-table-wrap">
                            <table className="legal-table">
                                <thead>
                                    <tr>
                                        <th>Plan</th>
                                        <th>Chat APIs</th>
                                        <th>Image APIs</th>
                                        <th>Video APIs</th>
                                        <th>Audio APIs</th>
                                        <th>Studio & Automation</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {apiAccessRows.map(([plan, chat, image, video, audio, studio]) => (
                                        <tr key={plan}>
                                            <td><strong>{plan}</strong></td>
                                            <td>{chat}</td>
                                            <td>{image}</td>
                                            <td>{video}</td>
                                            <td>{audio}</td>
                                            <td>{studio}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section>
                        <h2>4. Credit Consumption by Feature</h2>
                        <p>Credits are consumed when you run AI-powered actions. Non-AI editor actions such as crop, rotate, flip, brightness, contrast, saturation, filters, text, shapes, layers, trim, split, merge, timeline editing, overlays, transitions, volume changes, and manual color adjustments do not consume credits.</p>
                        <div className="legal-table-wrap">
                            <table className="legal-table">
                                <thead>
                                    <tr>
                                        <th>Feature</th>
                                        <th>Action</th>
                                        <th>Credit Cost</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {creditRows.map(([feature, action, cost]) => (
                                        <tr key={`${feature}-${action}`}>
                                            <td><strong>{feature}</strong></td>
                                            <td>{action}</td>
                                            <td>{cost}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section>
                        <h2>5. When Credits Are Deducted</h2>
                        <p>Before a protected API request runs, Sceneity checks that your account has enough credits and that your plan can access the selected model or feature. Credits are deducted after the AI action is accepted or completed by the platform.</p>
                        <p>For image editing, credits are charged only when you apply an AI operation. For video editor tools, credits are charged only for AI operations such as voiceover generation, song generation, VFX generation, motion tracking, and B-roll generation.</p>
                    </section>

                    <section>
                        <h2>6. Failed, Cancelled, or Abusive Usage</h2>
                        <p>If a request fails before the AI provider is called, credits are not consumed. If a provider accepts or processes the request but the output is later rejected or not downloaded, credits may still be consumed because provider and GPU infrastructure costs were incurred.</p>
                    </section>

                    <section>
                        <h2>7. Live Rates & Updates</h2>
                        <p>The live pricing and consumption page at <a href="/credits">/credits</a> provides the current public rate card. We may adjust providers, model access, and credit costs with notice when provider pricing or capacity changes.</p>
                    </section>
                </article>

                <LegalPolicyHub currentPath="/credit-usage-policy" />
            </main>

            <LegalFooter />
        </div>
    );
}
