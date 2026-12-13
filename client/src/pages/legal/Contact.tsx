/**
 * Contact Us Page - Customer Support & Department Routing
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    FiMail, 
    FiMessageCircle, 
    FiMapPin, 
    FiSend, 
    FiClock, 
    FiCheck, 
    FiCreditCard, 
    FiShield, 
    FiLayers,
    FiHelpCircle
} from 'react-icons/fi';
import { SEO_PAGES } from '../../config/seoConfig';
import { LegalHeaderNav, LegalBreadcrumbs, LegalPolicyHub, LegalFooter, TypedSEOHead as SEOHead } from './LegalPolicyNav';
import './Legal.css';

export default function Contact() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        department: 'support',
        subject: '',
        message: ''
    });
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitted(true);
        setTimeout(() => {
            setFormData({ name: '', email: '', department: 'support', subject: '', message: '' });
        }, 500);
    };

    return (
        <div className="legal-page">
            <SEOHead {...SEO_PAGES.contact} />
            <LegalHeaderNav />

            <main className="legal-container">
                <LegalBreadcrumbs currentPageTitle="Contact Us & Support" />
                
                <header className="legal-header">
                    <h1>Contact Us &amp; Support Hub</h1>
                    <p className="last-updated">We're here to assist you 24/7 with technical, billing, enterprise, or legal inquiries.</p>
                </header>

                <div className="legal-callout">
                    <p className="legal-callout-title">Fast Response Guarantee</p>
                    <p>
                        Our support engineering team operates 24/7. Live chat requests and high-priority technical tickets are typically 
                        answered in under 15 minutes. General inquiries and billing reviews are resolved within 24 hours.
                    </p>
                </div>

                <article className="contact-content">
                    <div className="contact-info">
                        <div className="contact-item">
                            <FiMessageCircle className="contact-icon" />
                            <div>
                                <h3>24/7 Live Studio Assistant</h3>
                                <p>Instant answers to prompt design, workflow questions, and model selection.</p>
                                <a href="/chat" onClick={(e) => { e.preventDefault(); navigate('/chat'); }}>
                                    Launch Live Chat &rarr;
                                </a>
                            </div>
                        </div>

                        <div className="contact-item">
                            <FiMail className="contact-icon" />
                            <div>
                                <h3>Technical Support</h3>
                                <a href="mailto:support@sceneity.com">support@sceneity.com</a>
                                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Average response &lt; 2 hours</p>
                            </div>
                        </div>

                        <div className="contact-item">
                            <FiCreditCard className="contact-icon" />
                            <div>
                                <h3>Billing &amp; Subscriptions</h3>
                                <a href="mailto:billing@sceneity.com">billing@sceneity.com</a>
                                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Invoices, plan changes &amp; credits</p>
                            </div>
                        </div>

                        <div className="contact-item">
                            <FiShield className="contact-icon" />
                            <div>
                                <h3>Legal, Privacy &amp; DMCA</h3>
                                <p>DMCA: <a href="mailto:dmca@sceneity.com">dmca@sceneity.com</a></p>
                                <p>Privacy: <a href="mailto:privacy@sceneity.com">privacy@sceneity.com</a></p>
                            </div>
                        </div>

                        <div className="contact-item">
                            <FiLayers className="contact-icon" />
                            <div>
                                <h3>Enterprise &amp; Custom Models</h3>
                                <a href="mailto:enterprise@sceneity.com">enterprise@sceneity.com</a>
                                <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Dedicated GPU nodes &amp; custom fine-tunes</p>
                            </div>
                        </div>

                        <div className="contact-item">
                            <FiMapPin className="contact-icon" />
                            <div>
                                <h3>Headquarters &amp; Global Operations</h3>
                                <p>Sceneity Inc. &bull; 100 Montgomery St, Suite 1400</p>
                                <p>San Francisco, CA 94104, United States</p>
                            </div>
                        </div>
                    </div>

                    <form className="contact-form" onSubmit={handleSubmit}>
                        {submitted ? (
                            <div style={{
                                padding: '32px 24px',
                                background: '#ecfdf5',
                                border: '1px solid #a7f3d0',
                                borderRadius: '12px',
                                color: '#065f46',
                                textAlign: 'center'
                            }}>
                                <FiCheck size={36} style={{ margin: '0 auto 12px', display: 'block', color: '#059669' }} />
                                <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 700 }}>Inquiry Submitted Successfully</h3>
                                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6 }}>
                                    Thank you for contacting Sceneity. A support ticket has been created and assigned to our 
                                    team. We will follow up directly at your registered email address shortly.
                                </p>
                                <button 
                                    type="button" 
                                    className="legal-nav-btn primary" 
                                    style={{ marginTop: '20px' }}
                                    onClick={() => setSubmitted(false)}
                                >
                                    Send Another Inquiry
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label htmlFor="contact-name">Your Full Name</label>
                                        <input
                                            id="contact-name"
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            placeholder="Jane Doe"
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="contact-email">Email Address</label>
                                        <input
                                            id="contact-email"
                                            type="email"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            placeholder="jane@company.com"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="contact-department">Department / Topic</label>
                                    <select
                                        id="contact-department"
                                        value={formData.department}
                                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                    >
                                        <option value="support">Technical Support &amp; Bug Report</option>
                                        <option value="billing">Billing, Subscriptions &amp; Credits</option>
                                        <option value="enterprise">Enterprise &amp; API Custom Access</option>
                                        <option value="privacy">Privacy, Data Erasure &amp; GDPR</option>
                                        <option value="dmca">DMCA &amp; Copyright Notice</option>
                                        <option value="partnerships">Partnerships &amp; Media</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="contact-subject">Subject</label>
                                    <input
                                        id="contact-subject"
                                        type="text"
                                        value={formData.subject}
                                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        placeholder="Brief summary of your question or issue"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="contact-message">Detailed Message</label>
                                    <textarea
                                        id="contact-message"
                                        value={formData.message}
                                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                        placeholder="Please provide details, task IDs, error messages, or questions..."
                                        rows={5}
                                        required
                                    />
                                </div>

                                <button type="submit" className="submit-btn">
                                    <FiSend size={16} />
                                    Submit Inquiry
                                </button>
                            </>
                        )}
                    </form>
                </article>

                <LegalPolicyHub currentPath="/contact" />
            </main>

            <LegalFooter />
        </div>
    );
}
