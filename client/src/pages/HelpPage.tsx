import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import { 
    FiArrowLeft, FiSend, FiCheckCircle, FiHelpCircle, 
    FiAlertTriangle, FiMessageSquare, FiStar, FiClock, 
    FiRefreshCw, FiChevronDown, FiChevronUp, FiFlag, FiLifeBuoy, FiHeart, FiZap, FiPenTool
} from 'react-icons/fi';
import { getAuthToken } from '../services/authStorage';
import './HelpPage.css';

const parseApiResponse = async (res: any) => {
    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();

    if (!text) return {};

    if (!contentType.includes('application/json')) {
        throw new Error(`Expected JSON from the server but received ${contentType || 'an empty content type'}.`);
    }

    try {
        return JSON.parse(text);
    } catch {
        throw new Error('The server returned an invalid JSON response.');
    }
};
const FAQ_ITEMS = [
    {
        q: "How do credits and top-ups work?",
        a: "Credits are used whenever you generate AI text, images, video, or audio. If you run low on your monthly plan credits, you can purchase credit add-ons starting at $5 for 1,000 credits, which never expire."
    },
    {
        q: "What AI models are supported?",
        a: "We support industry-leading models including DeepSeek V4, Gemini Flash/Pro, Claude Sonnet, FLUX Pro, Kling, Wan 2.1, and ElevenLabs voices depending on your subscription tier."
    },
    {
        q: "How can I upgrade or downgrade my plan?",
        a: "You can change your subscription anytime from the Pricing page or Settings > Billing. Upgrades take effect immediately with prorated credit allocation."
    },
    {
        q: "Can I use generated content commercially?",
        a: "Yes! All paid tiers (Basic, Pro, and Power) include full commercial usage rights with zero watermarks."
    }
];

const HelpPage = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('help'); // 'help', 'problem', 'feedback', 'submissions'
    
    // Status & Error states
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [errorMsg, setErrorMsg] = useState('');

    // Tab 1: Getting Help state
    const [helpSubject, setHelpSubject] = useState('');
    const [helpMessage, setHelpMessage] = useState('');
    const [openFaq, setOpenFaq] = useState<any>(null);

    // Tab 2: Have Problem state
    const [probTitle, setProbTitle] = useState('');
    const [probDesc, setProbDesc] = useState('');
    const [probCategory, setProbCategory] = useState('UI/UX Bug');
    const [probPriority, setProbPriority] = useState('Medium');
    const [probSteps, setProbSteps] = useState('');

    // Tab 3: Feedback state
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [feedbackType, setFeedbackType] = useState('positive');
    const [comment, setComment] = useState('');

    // Tab 4: Submissions state
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [loadingSubmissions, setLoadingSubmissions] = useState(false);

    const toggleFaq = (index: any) => {
        setOpenFaq(openFaq === index ? null : index);
    };

    const resetForms = () => {
        setStatus('idle');
        setErrorMsg('');
    };

    const fetchSubmissions = async () => {
        setLoadingSubmissions(true);
        try {
            const token = getAuthToken();
            if (!token) return;

            const res = await fetch('/api/help/my-submissions', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await parseApiResponse(res);
            if (res.ok && data.success) {
                setSubmissions(data.submissions || []);
            }
        } catch (err) {
            console.error('Failed to fetch submissions:', err);
        } finally {
            setLoadingSubmissions(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'submissions') {
            fetchSubmissions();
        } else {
            resetForms();
        }
    }, [activeTab]);

    // Handle Help Request Submit
    const handleHelpSubmit = async (e: any) => {
        e.preventDefault();
        if (!helpSubject.trim() || !helpMessage.trim()) {
            setStatus('error');
            setErrorMsg('Please enter both a subject and a message.');
            return;
        }

        setStatus('loading');
        try {
            const token = getAuthToken();
            if (!token) throw new Error('Please log in before submitting a request.');

            const res = await fetch('/api/help', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ subject: helpSubject, message: helpMessage })
            });
            const data = await parseApiResponse(res);
            if (!res.ok) throw new Error(data.error || 'Failed to submit help request');

            setStatus('success');
            setHelpSubject('');
            setHelpMessage('');
        } catch (error: any) {
            setStatus('error');
            setErrorMsg(error.message || 'Something went wrong. Please try again.');
        }
    };

    // Handle Problem Report Submit
    const handleProblemSubmit = async (e: any) => {
        e.preventDefault();
        if (!probTitle.trim() || !probDesc.trim()) {
            setStatus('error');
            setErrorMsg('Please provide an issue title and description.');
            return;
        }

        setStatus('loading');
        try {
            const token = getAuthToken();
            if (!token) throw new Error('Please log in before reporting a problem.');

            const res = await fetch('/api/help/problem', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    title: probTitle,
                    description: probDesc,
                    category: probCategory,
                    priority: probPriority,
                    stepsToReproduce: probSteps
                })
            });
            const data = await parseApiResponse(res);
            if (!res.ok) throw new Error(data.error || 'Failed to submit problem report');

            setStatus('success');
            setProbTitle('');
            setProbDesc('');
            setProbSteps('');
        } catch (error: any) {
            setStatus('error');
            setErrorMsg(error.message || 'Something went wrong. Please try again.');
        }
    };

    // Handle Feedback Submit
    const handleFeedbackSubmit = async (e: any) => {
        e.preventDefault();
        if (!comment.trim()) {
            setStatus('error');
            setErrorMsg('Please enter your feedback comments.');
            return;
        }

        setStatus('loading');
        try {
            const token = getAuthToken();
            if (!token) throw new Error('Please log in before submitting feedback.');

            const res = await fetch('/api/help/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    rating,
                    feedbackType,
                    comment
                })
            });
            const data = await parseApiResponse(res);
            if (!res.ok) throw new Error(data.error || 'Failed to submit feedback');

            setStatus('success');
            setComment('');
            setRating(5);
        } catch (error: any) {
            setStatus('error');
            setErrorMsg(error.message || 'Something went wrong. Please try again.');
        }
    };

    const renderStatusBadge = (st: any) => {
        const s = (st || 'open').toLowerCase();
        if (s === 'resolved' || s === 'closed') {
            return <span className="help-badge resolved">Resolved</span>;
        } else if (s === 'in_review' || s === 'in progress') {
            return <span className="help-badge review">In Review</span>;
        }
        return <span className="help-badge open">Open</span>;
    };

    return (
        <div className="help-container">
            <Header
                left={
                    <div className="help-header-left">
                        <button className="help-back-btn" onClick={() => navigate(-1)} aria-label="Go back">
                            <FiArrowLeft />
                            <span>Back</span>
                        </button>
                        <span className="help-header-title">Help & Support</span>
                    </div>
                }
            />

            <main className="help-main">
                {/* Clean Pill Tabs */}
                <div className="help-tabs-container">
                    <nav className="help-tabs-nav" aria-label="Support tabs">
                        <button 
                            className={`help-tab ${activeTab === 'help' ? 'active' : ''}`}
                            onClick={() => setActiveTab('help')}
                        >
                            <FiHelpCircle className="tab-icon" />
                            <span>Getting Help</span>
                        </button>
                        <button 
                            className={`help-tab ${activeTab === 'problem' ? 'active' : ''}`}
                            onClick={() => setActiveTab('problem')}
                        >
                            <FiAlertTriangle className="tab-icon" />
                            <span>Have Problem</span>
                        </button>
                        <button 
                            className={`help-tab ${activeTab === 'feedback' ? 'active' : ''}`}
                            onClick={() => setActiveTab('feedback')}
                        >
                            <FiMessageSquare className="tab-icon" />
                            <span>Feedback</span>
                        </button>
                        <button 
                            className={`help-tab ${activeTab === 'submissions' ? 'active' : ''}`}
                            onClick={() => setActiveTab('submissions')}
                        >
                            <FiClock className="tab-icon" />
                            <span>History</span>
                        </button>
                    </nav>
                </div>

                {/* Content Card */}
                <div className="help-card">
                    {status === 'success' ? (
                        <div className="help-success">
                            <FiCheckCircle className="success-icon" />
                            <h2>Submission Received</h2>
                            <p>Thank you for getting in touch. Our team has received your message and will review it shortly.</p>
                            <div className="success-actions">
                                <button className="help-btn primary" onClick={() => setStatus('idle')}>
                                    Submit Another
                                </button>
                                <button className="help-btn secondary" onClick={() => setActiveTab('submissions')}>
                                    View History
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {status === 'error' && (
                                <div className="help-error-banner">
                                    <FiAlertTriangle />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            {/* TAB 1: GETTING HELP */}
                            {activeTab === 'help' && (
                                <div className="help-pane">
                                    <div className="pane-header">
                                        <h1>How can we help you?</h1>
                                        <p>Find answers to common questions below or send us a direct message.</p>
                                    </div>

                                    <div className="help-faq">
                                        <h3 className="section-title">Frequently Asked Questions</h3>
                                        <div className="faq-list">
                                            {FAQ_ITEMS.map((item, idx) => (
                                                <div 
                                                    key={idx} 
                                                    className={`faq-card ${openFaq === idx ? 'open' : ''}`}
                                                    onClick={() => toggleFaq(idx)}
                                                >
                                                    <div className="faq-question">
                                                        <span>{item.q}</span>
                                                        {openFaq === idx ? <FiChevronUp /> : <FiChevronDown />}
                                                    </div>
                                                    {openFaq === idx && (
                                                        <div className="faq-answer">
                                                            <p>{item.a}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="help-divider" />

                                    <form className="help-form" onSubmit={handleHelpSubmit}>
                                        <h3 className="section-title">Send a Support Request</h3>
                                        <div className="form-group">
                                            <label htmlFor="help-subject">Subject</label>
                                            <input
                                                id="help-subject"
                                                type="text"
                                                placeholder="What do you need help with?"
                                                value={helpSubject}
                                                onChange={(e) => setHelpSubject(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="help-message">Message</label>
                                            <textarea
                                                id="help-message"
                                                placeholder="Please describe your issue or question..."
                                                rows={4}
                                                value={helpMessage}
                                                onChange={(e) => setHelpMessage(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <button 
                                            type="submit" 
                                            className="help-btn primary full"
                                            disabled={status === 'loading'}
                                        >
                                            {status === 'loading' ? 'Sending...' : (
                                                <>
                                                    <span>Send Request</span>
                                                    <FiSend />
                                                </>
                                            )}
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* TAB 2: HAVE PROBLEM */}
                            {activeTab === 'problem' && (
                                <div className="help-pane">
                                    <div className="pane-header">
                                        <h1>Report an Issue</h1>
                                        <p>Experienced a technical problem? Let us know the details so our developers can fix it.</p>
                                    </div>

                                    <form className="help-form" onSubmit={handleProblemSubmit}>
                                        <div className="form-group">
                                            <label>Category</label>
                                            <div className="help-pills">
                                                {['UI/UX Bug', 'Model Generation Error', 'Billing / Credits', 'Login / Account', 'Other'].map((cat) => (
                                                    <button
                                                        key={cat}
                                                        type="button"
                                                        className={`help-pill ${probCategory === cat ? 'selected' : ''}`}
                                                        onClick={() => setProbCategory(cat)}
                                                    >
                                                        {cat}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label>Severity</label>
                                            <div className="help-pills">
                                                {['Low', 'Medium', 'High', 'Critical'].map((prio) => (
                                                    <button
                                                        key={prio}
                                                        type="button"
                                                        className={`help-pill prio-${prio.toLowerCase()} ${probPriority === prio ? 'selected' : ''}`}
                                                        onClick={() => setProbPriority(prio)}
                                                    >
                                                        <FiFlag className="pill-icon" />
                                                        <span>{prio}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="prob-title">Title</label>
                                            <input
                                                id="prob-title"
                                                type="text"
                                                placeholder="Brief summary of the issue"
                                                value={probTitle}
                                                onChange={(e) => setProbTitle(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="prob-desc">Description</label>
                                            <textarea
                                                id="prob-desc"
                                                placeholder="What happened? What did you expect to happen?"
                                                rows={3}
                                                value={probDesc}
                                                onChange={(e) => setProbDesc(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="prob-steps">Steps to Reproduce (Optional)</label>
                                            <textarea
                                                id="prob-steps"
                                                placeholder="1. Click on X... 2. Select Y... 3. See error"
                                                rows={2}
                                                value={probSteps}
                                                onChange={(e) => setProbSteps(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <button 
                                            type="submit" 
                                            className="help-btn primary full"
                                            disabled={status === 'loading'}
                                        >
                                            {status === 'loading' ? 'Submitting...' : (
                                                <>
                                                    <span>Submit Bug Report</span>
                                                    <FiAlertTriangle />
                                                </>
                                            )}
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* TAB 3: FEEDBACK */}
                            {activeTab === 'feedback' && (
                                <div className="help-pane">
                                    <div className="pane-header">
                                        <h1>Share Feedback</h1>
                                        <p>Tell us what you like or what features you would love to see added next.</p>
                                    </div>

                                    <form className="help-form" onSubmit={handleFeedbackSubmit}>
                                        <div className="help-rating-box">
                                            <span className="rating-label">Overall Rating</span>
                                            <div className="stars-row">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <button
                                                        key={star}
                                                        type="button"
                                                        className={`help-star ${(hoverRating || rating) >= star ? 'active' : ''}`}
                                                        onMouseEnter={() => setHoverRating(star)}
                                                        onMouseLeave={() => setHoverRating(0)}
                                                        onClick={() => setRating(star)}
                                                    >
                                                        <FiStar />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label>Feedback Type</label>
                                            <div className="help-pills">
                                                {[
                                                    { id: 'positive', label: 'Positive', icon: FiHeart },
                                                    { id: 'suggestion', label: 'Feature Idea', icon: FiZap },
                                                    { id: 'ui_ux', label: 'UI/UX', icon: FiPenTool },
                                                    { id: 'general', label: 'General', icon: FiMessageSquare }
                                                ].map((t) => {
                                                    const Icon = t.icon;
                                                    return (
                                                        <button
                                                            key={t.id}
                                                            type="button"
                                                            className={`help-pill ${feedbackType === t.id ? 'selected' : ''}`}
                                                            onClick={() => setFeedbackType(t.id)}
                                                        >
                                                            <Icon className="pill-icon" aria-hidden="true" />
                                                            <span>{t.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="fb-comment">Comments</label>
                                            <textarea
                                                id="fb-comment"
                                                placeholder="Write your suggestions or feedback here..."
                                                rows={4}
                                                value={comment}
                                                onChange={(e) => setComment(e.target.value)}
                                                disabled={status === 'loading'}
                                            />
                                        </div>

                                        <button 
                                            type="submit" 
                                            className="help-btn primary full"
                                            disabled={status === 'loading'}
                                        >
                                            {status === 'loading' ? 'Sending...' : (
                                                <>
                                                    <span>Send Feedback</span>
                                                    <FiSend />
                                                </>
                                            )}
                                        </button>
                                    </form>
                                </div>
                            )}

                            {/* TAB 4: SUBMISSIONS */}
                            {activeTab === 'submissions' && (
                                <div className="help-pane">
                                    <div className="pane-header flex-between">
                                        <div>
                                            <h1>My Submissions</h1>
                                            <p>History of your reported issues, support tickets, and feedback.</p>
                                        </div>
                                        <button className="help-refresh-btn" onClick={fetchSubmissions} disabled={loadingSubmissions}>
                                            <FiRefreshCw className={loadingSubmissions ? 'spin' : ''} />
                                            <span>Refresh</span>
                                        </button>
                                    </div>

                                    {loadingSubmissions ? (
                                        <div className="help-empty">
                                            <div className="help-spinner" />
                                            <p>Loading history...</p>
                                        </div>
                                    ) : submissions.length === 0 ? (
                                        <div className="help-empty">
                                            <FiLifeBuoy className="empty-icon" />
                                            <h3>No submissions yet</h3>
                                            <p>Your previous help tickets and problem reports will appear here.</p>
                                        </div>
                                    ) : (
                                        <div className="help-submissions-list">
                                            {submissions.map((sub, idx) => (
                                                <div key={`${sub.type}-${sub.id || idx}`} className="help-submission-card">
                                                    <div className="sub-top">
                                                        <div className="sub-badge-type">
                                                            {sub.type === 'problem' ? <FiAlertTriangle /> : sub.type === 'feedback' ? <FiMessageSquare /> : <FiHelpCircle />}
                                                            <span>{sub.type === 'problem' ? 'Problem Report' : sub.type === 'feedback' ? 'Feedback' : 'Support Ticket'}</span>
                                                        </div>
                                                        {renderStatusBadge(sub.status)}
                                                    </div>
                                                    <h3 className="sub-title">{sub.title || 'Untitled Submission'}</h3>
                                                    <p className="sub-desc">{sub.description}</p>
                                                    <div className="sub-bottom">
                                                        <span className="sub-date">
                                                            {new Date(sub.created_at).toLocaleDateString(undefined, {
                                                                month: 'short', day: 'numeric', year: 'numeric'
                                                            })}
                                                        </span>
                                                        {sub.category && <span className="sub-cat">{sub.category}</span>}
                                                        {sub.rating && <span className="sub-rating">⭐ {sub.rating}/5</span>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default HelpPage;
