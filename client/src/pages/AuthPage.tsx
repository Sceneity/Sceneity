import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';
import './AuthPage.css';
import { FiArrowLeft, FiMail, FiUser, FiLock } from 'react-icons/fi';
import Logo from '../components/common/Logo';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../config/toastConfig';

const AUTH_TOAST_OPTIONS = DEFAULT_TOAST_OPTIONS;

export default function AuthPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const query = new URLSearchParams(location.search);
    const stateFrom = location.state?.from
        ? `${location.state.from.pathname || '/chat'}${location.state.from.search || ''}`
        : null;
    const queryRedirect = query.get('redirect') || query.get('returnTo');
    const sanitizeRedirect = (value: any) => (
        typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && value !== '/' ? value : null
    );
    const from = sanitizeRedirect(queryRedirect) || sanitizeRedirect(stateFrom) || '/chat';
    const promoMessage = location.state?.message;

    // Steps: email, password, otp
    const [step, setStep] = useState('email');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [otp, setOtp] = useState(['', '', '', '', '', '']);

    // UI state
    const [isLoading, setIsLoading] = useState(false);
    const [otpVerified, setOtpVerified] = useState(false);
    const [isNewUser, setIsNewUser] = useState(false);
    const [hasPassword, setHasPassword] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

    useEffect(() => {
        let timer = null;
        if (resendCooldown > 0) {
            timer = setInterval(() => {
                setResendCooldown(prev => (prev > 0 ? prev - 1 : 0));
            }, 1000);
        }
        return () => {
            if (timer) clearInterval(timer);
        };
    }, [resendCooldown]);

    useEffect(() => {
        if (promoMessage) {
            const isGiftOrPromo = promoMessage.includes('🎁') || promoMessage.toLowerCase().includes('free credits') || promoMessage.toLowerCase().includes('gift') || promoMessage.toLowerCase().includes('bonus');
            const cleanText = promoMessage.replace(/^🎁\s*/, '').trim();
            
            if (isGiftOrPromo) {
                toast.success(`🎁 ${cleanText}`, {
                    ...AUTH_TOAST_OPTIONS,
                    toastId: 'auth-promo-toast'
                });
            } else {
                toast.info(cleanText, {
                    ...AUTH_TOAST_OPTIONS,
                    toastId: 'auth-info-toast'
                });
            }
            window.history.replaceState({}, document.title);
        }
    }, [promoMessage]);

    // Handle Google OAuth callback params (?token= or ?error=)
    useEffect(() => {
        const callbackQuery = new URLSearchParams(location.search);
        const urlError = callbackQuery.get('error');
        const callbackReturnTo = callbackQuery.get('returnTo') || callbackQuery.get('redirect');
        const returnTo = sanitizeRedirect(callbackReturnTo) || from;

        if (urlError) {
            let errorText = 'Authentication failed';
            if (urlError === 'google_init_failed') errorText = 'Failed to initialize Google Login';
            if (urlError === 'google_callback_failed') errorText = 'Google login was not completed';
            if (urlError === 'email_not_provided') errorText = 'Google login requires email access';
            if (urlError === 'account_deactivated') errorText = 'This account has been deactivated';
            toast.error(errorText, AUTH_TOAST_OPTIONS);
            window.history.replaceState({}, '', '/auth');
        }

        const googleSuccess = callbackQuery.get('google');

        if (googleSuccess === 'success') {
            setIsLoading(true);
            window.history.replaceState({}, '', '/auth');

            authService.fetchCurrentUser().then(user => {
                setIsLoading(false);

                if (user) {
                    window.location.href = returnTo;
                } else {
                    toast.error('Failed to complete Google login. Please try again.', AUTH_TOAST_OPTIONS);
                }
            });

            return;
        }

        if (authService.isAuthenticated()) {
            window.location.href = returnTo;
        }
    }, [from, location.search]);

    // Step 1: Check Email
    const handleEmailSubmit = async () => {
        if (!email.trim() || !email.includes('@')) {
            toast.error('Please enter a valid email address', AUTH_TOAST_OPTIONS);
            return;
        }

        setIsLoading(true);

        try {
            const normalizedEmail = email.toLowerCase().trim();
            setEmail(normalizedEmail);

            const res = await authService.checkEmail(normalizedEmail);

            setIsNewUser(!res.exists);
            setHasPassword(!!res.hasPassword);
            setStep('password');
        } catch (err: any) {
            toast.error(err?.response?.data?.error || err?.message || 'Failed to check email', AUTH_TOAST_OPTIONS);
        } finally {
            setIsLoading(false);
        }
    };

    // Step 2: Password and Name
    const handlePasswordSubmit = async () => {
        if (!password.trim()) {
            toast.error('Please enter a password', AUTH_TOAST_OPTIONS);
            return;
        }

        if (password.length < 6) {
            toast.error('Password must be at least 6 characters', AUTH_TOAST_OPTIONS);
            return;
        }

        if (isNewUser && !name.trim()) {
            toast.error('Please enter your name', AUTH_TOAST_OPTIONS);
            return;
        }

        setIsLoading(true);

        try {
            if (isNewUser || !hasPassword) {
                const res = await authService.sendOTP(
                    email,
                    password,
                    isNewUser ? 'registration' : 'login',
                    name
                );

                setStep('otp');
                if (res?.cooldownSeconds) {
                    setResendCooldown(res.cooldownSeconds);
                } else {
                    setResendCooldown(60);
                }

                toast.success('Verification code sent to your email', AUTH_TOAST_OPTIONS);
            } else {
                const res = await authService.login(email, password);

                if (res.user) {
                    toast.success('Logged in successfully!', AUTH_TOAST_OPTIONS);
                    setTimeout(() => {
                        window.location.href = from;
                    }, 800);
                }
            }
        } catch (err: any) {
            const errData = err?.response?.data;
            if (errData?.retryAfterSeconds) {
                setResendCooldown(errData.retryAfterSeconds);
            }
            toast.error(errData?.message || errData?.error || err?.message || 'Authentication failed', AUTH_TOAST_OPTIONS);
        } finally {
            setIsLoading(false);
        }
    };

    // Step 3: Verify OTP
    const handleVerifyOTP = async (overrideOtp: any) => {
        const currentOtp = Array.isArray(overrideOtp) ? overrideOtp : otp;
        const otpCode = currentOtp.join('');
        if (otpCode.length !== 6) {
            toast.error('Please enter the complete code', AUTH_TOAST_OPTIONS);
            return;
        }

        if (isLoading || otpVerified) return;

        setIsLoading(true);

        try {
            const res = await authService.verifyOTP(email, otpCode, password, name);
            if (res.token || res.user) {
                setOtpVerified(true);
                toast.success(isNewUser ? 'Account created successfully!' : 'Logged in successfully!', AUTH_TOAST_OPTIONS);
                setTimeout(() => { window.location.href = from; }, 800);
            }
        } catch (err: any) {
            const errData = err?.response?.data;
            toast.error(errData?.error || errData?.message || err?.message || 'Invalid code', AUTH_TOAST_OPTIONS);
            setOtp(['', '', '', '', '', '']);
            setTimeout(() => otpRefs.current[0]?.focus(), 100);
        } finally {
            setIsLoading(false);
        }
    };

    // Resend OTP
    const handleResendOTP = async () => {
        if (resendCooldown > 0 || isLoading || otpVerified) return;
        setIsLoading(true);
        try {
            const type = isNewUser ? 'registration' : 'login';
            const res = await authService.sendOTP(email, password, type, name);
            setOtp(['', '', '', '', '', '']);
            setResendCooldown(res?.cooldownSeconds || 60);
            toast.success('Code sent successfully!', AUTH_TOAST_OPTIONS);
        } catch (err: any) {
            const errData = err?.response?.data;
            if (errData?.retryAfterSeconds) {
                setResendCooldown(errData.retryAfterSeconds);
            }
            toast.error(errData?.message || errData?.error || err?.message || 'Failed to send code', AUTH_TOAST_OPTIONS);
        } finally {
            setIsLoading(false);
        }
    };

    // OTP input handlers
    const handleOtpChange = (index: any, value: any) => {
        if (otpVerified || isLoading) return;
        if (value.length > 1) value = value.slice(-1);
        if (!/^\d*$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        if (value && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }

        if (value && index === 5) {
            const isAllFilled = newOtp.every(d => d !== '');
            if (isAllFilled) setTimeout(() => handleVerifyOTP(newOtp), 100);
        }
    };

    const handleOtpKeyDown = (index: any, e: any) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (e: any) => {
        e.preventDefault();
        const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (pasteData) {
            const newOtp = [...otp];
            for (let i = 0; i < pasteData.length; i++) {
                newOtp[i] = pasteData[i];
            }
            setOtp(newOtp);
            const focusIndex = Math.min(pasteData.length, 5);
            setTimeout(() => otpRefs.current[focusIndex]?.focus(), 10);
        }
    };

    // Back button
    const handleBack = () => {
        if (step === 'otp') {
            setStep('password');
            setOtp(['', '', '', '', '', '']);
            setOtpVerified(false);
        } else if (step === 'password') {
            setStep('email');
            setPassword('');
        } else {
            navigate('/');
        }
    };

    const getStepContent = () => {
        switch (step) {
            case 'email':
                return { title: 'Welcome to Sceneity', subtitle: 'Sign in or create an account to continue' };
            case 'password':
                return { title: isNewUser ? 'Create an account' : 'Welcome back', subtitle: isNewUser ? 'Set your name and password' : 'Enter your password to continue' };
            case 'otp':
                return { title: isNewUser ? 'Verify your email' : 'Enter login code', subtitle: `We sent a 6-digit code to ${email}` };
            default:
                return { title: 'Sceneity', subtitle: '' };
        }
    };

    const { title, subtitle } = getStepContent();

    return (
        <div className="auth-page">
            <button className="back-btn" onClick={handleBack} aria-label="Go back">
                <FiArrowLeft size={18} />
                <span className="back-btn-text">Back</span>
            </button>
            <div className="auth-container">
                <div className="auth-card">
                    <div className="auth-header">
                        <div className="logo-box">
                            <Logo size="lg" className="logo--center" onClick={() => navigate('/')} />
                        </div>
                        <h1>{title}</h1>
                        <p>{subtitle}</p>
                    </div>

                    <div className="auth-form-container">
                        {/* Email Step */}
                        {step === 'email' && (
                            <form onSubmit={(e) => { e.preventDefault(); handleEmailSubmit(); }}>
                                <div className="input-group">
                                    <label>Email Address</label>
                                    <div className="input-wrapper">
                                        <FiMail className="input-icon" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@example.com"
                                            autoFocus
                                            required
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="submit-btn" disabled={isLoading}>
                                    {isLoading ? <span className="spinner"></span> : 'Continue'}
                                </button>

                                <div className="divider">
                                    <span>or continue with</span>
                                </div>

                                <button type="button" className="social-btn" onClick={() => authService.googleLogin(from)}>
                                    <svg viewBox="0 0 24 24" width="20" height="20">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    Google
                                </button>
                            </form>
                        )}

                        {/* Password Step */}
                        {step === 'password' && (
                            <form onSubmit={(e) => { e.preventDefault(); handlePasswordSubmit(); }}>
                                {isNewUser && (
                                    <div className="input-group">
                                        <label>Your Name</label>
                                        <div className="input-wrapper">
                                            <FiUser className="input-icon" />
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="John Doe"
                                                required={isNewUser}
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                )}
                                <div className="input-group">
                                    <label>Password</label>
                                    <div className="input-wrapper">
                                        <FiLock className="input-icon" />
                                        <input
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            required
                                            autoFocus={!isNewUser}
                                        />
                                    </div>
                                </div>
                                <button type="submit" className="submit-btn" disabled={isLoading}>
                                    {isLoading ? <span className="spinner"></span> : 'Continue'}
                                </button>
                            </form>
                        )}

                        {/* OTP Step */}
                        {step === 'otp' && (
                            <div className="otp-section">
                                <div className="otp-inputs">
                                    {otp.map((digit, index) => (
                                        <input
                                            key={index}
                                            ref={(el) => { otpRefs.current[index] = el; }}
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={1}
                                            value={digit}
                                            onChange={(e) => handleOtpChange(index, e.target.value)}
                                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                            onPaste={handleOtpPaste}
                                            className={`${digit ? 'filled' : ''} ${otpVerified ? 'verified' : ''}`}
                                            disabled={otpVerified || isLoading}
                                            autoFocus={index === 0}
                                        />
                                    ))}
                                </div>
                                <div className="resend-box">
                                    <button 
                                        onClick={handleResendOTP} 
                                        className="link-btn" 
                                        disabled={isLoading || otpVerified || resendCooldown > 0}
                                    >
                                        {resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                                    </button>
                                </div>
                                <button onClick={() => handleVerifyOTP(otp)} className={`submit-btn ${otpVerified ? 'success' : ''}`} disabled={isLoading || otpVerified}>
                                    {isLoading ? <span className="spinner"></span> : (otpVerified ? 'Verified ✓' : 'Verify & Continue')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <p className="auth-footer">
                    By continuing, you agree to our Terms of Service and Privacy Policy.
                </p>
            </div>
        </div>
    );
}
