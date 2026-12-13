import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { FiCheck, FiShield, FiTag, FiArrowLeft } from 'react-icons/fi';
import Select from 'react-select';
import { PRICING_TIERS, PAYG_SERVICES } from '../config/pricing';
import { COUNTRIES } from '../utils/countries';
import { hasAuthSession } from '../services/authStorage';
import { useBillingInfoQuery } from '../hooks/useQueryHooks';
import {
    createOrder,
    verifyRazorpayPayment,
    createPaypalOrder,
    capturePaypalOrder,
    createPaypalSubscriptionPlan,
    verifyPaypalSubscription
} from '../services/billingService';
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import './Checkout.css';
import Logo from '../components/common/Logo';

export default function Checkout() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    
    const type = searchParams.get('type') || 'subscription';
    const isYearly = searchParams.get('isYearly') === 'true';
    const serviceId = searchParams.get('serviceId');
    const customCredits = searchParams.get('customCredits') ? parseInt(searchParams.get('customCredits') || '0', 10) : null;

    const { data: billingData } = useBillingInfoQuery();
    const billingInfo = billingData?.billing;

        const [loading, setLoading] = useState(false);
    const [currency] = useState(searchParams.get('currency') || 'USD');
    const [paypalReady, setPaypalReady] = useState(false);
    const [item, setItem] = useState<any>(null);

    const [formData, setFormData] = useState({
        name: billingInfo?.name || '',
        email: billingInfo?.email || '',
        phone: '',
        company: '',
        address: '',
        city: '',
        state: '',
        postal_code: '',
        country: '',
        tax_id: ''
    });
    
    const [couponCode, setCouponCode] = useState('');
    const [couponStatus, setCouponStatus] = useState<any>(null);
    const [discount, setDiscount] = useState(0);
    useEffect(() => {
        if (!hasAuthSession()) {
            navigate('/auth?mode=login&redirect=' + encodeURIComponent(window.location.pathname + window.location.search));
            return;
        }
    }, [navigate, formData.country]);

    // Resolve Item
    useEffect(() => {
        let resolvedItem = null;
        if (type === 'subscription') {
            resolvedItem = Object.values(PRICING_TIERS).find(t => t.id === id);
        } else if (type === 'payg' && serviceId) {
            const service = Object.values(PAYG_SERVICES).find(s => s.id === serviceId);
            if (service) {
                resolvedItem = service.packages.find(p => p.id === id);
            }
        } else if (type === 'addon' || type === 'custom_credits') {
            // For addons, they might be in a separate config or we just construct a custom item
            resolvedItem = { id, name: type === 'custom_credits' ? 'Custom Credits' : 'Credit Add-on', price: 0 }; // handled below
        }

        if (resolvedItem) {
            setItem(resolvedItem);
        } else if (type === 'custom_credits') {
            setItem({ id: 'custom', name: 'Custom Credits Package' });
        } else {
            // Invalid item, redirect back
            navigate('/pricing');
        }
    }, [id, type, serviceId, navigate]);

    // Calculate initial price
    let amountUSD = 0;
    if (type === 'custom_credits' && customCredits) {
        let rate = 0.005;
        if (customCredits >= 500000) rate = 0.0010;
        else if (customCredits >= 250000) rate = 0.0015;
        else if (customCredits >= 100000) rate = 0.0020;
        else if (customCredits >= 50000) rate = 0.0025;
        else if (customCredits >= 25000) rate = 0.0030;
        else if (customCredits >= 10000) rate = 0.0040;
        else if (customCredits >= 5000) rate = 0.0040;
        else if (customCredits >= 3000) rate = 0.0040;
        else if (customCredits >= 2000) rate = 0.0045;
        amountUSD = customCredits * rate;
    } else if (item && item.price !== undefined) {
        amountUSD = isYearly ? (item.priceYearly || item.price) : item.price;
    }

    const USD_TO_INR = 90;
    const subtotal = currency === 'INR' ? Math.round(amountUSD * USD_TO_INR) : amountUSD;
    
    const subtotalAfterDiscount = Math.max(0, subtotal - discount);
    const total = subtotalAfterDiscount;

    const formatCurrency = (val: any) => {
        return currency === 'INR' 
            ? `₹${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` 
            : `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const handleChange = (e: any) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleApplyCoupon = async () => {
        if (!couponCode) return;
        if (couponCode.toUpperCase() === 'WELCOME50') {
            setDiscount(subtotal * 0.5);
            setCouponStatus('success');
        } else {
            setCouponStatus('error');
            setDiscount(0);
        }
    };

    const loadRazorpay = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleRazorpayCheckout = async () => {
        setLoading(true);
        try {
            const orderType = serviceId ? 'payg' : type;
            const orderId = serviceId ? item.id : item.id;
            const activeCoupon = couponStatus === 'success' ? couponCode : null;

            const orderRes = await createOrder(
                orderType, 
                orderId, 
                isYearly, 
                currency, 
                type === 'custom_credits' ? customCredits : null, 
                formData, 
                activeCoupon
            );

            if (!orderRes.success) throw new Error(orderRes.error || 'Failed to create order');

            const { orderId: razorpayOrderId, subscriptionId, checkoutType, amount, currency: orderCurrency, keyId } = orderRes;

            const res = await loadRazorpay();
            if (!res) throw new Error('Razorpay SDK failed to load');

            const service = serviceId ? Object.values(PAYG_SERVICES).find(s => s.id === serviceId) : null;
            let description = '';
            if (checkoutType === 'subscription') {
                description = `Subscribe to ${item?.name}`;
            } else if (service) {
                description = `${item?.amount} ${service.unitNamePlural} for ${service.name}`;
            } else {
                description = `Purchase ${item?.amount || customCredits} Credits`;
            }

            const options = {
                key: keyId,
                amount: checkoutType === 'subscription' ? undefined : amount,
                currency: orderCurrency,
                name: 'Sceneity',
                description: description,
                order_id: checkoutType === 'subscription' ? undefined : razorpayOrderId,
                subscription_id: checkoutType === 'subscription' ? subscriptionId : undefined,
                prefill: {
                    name: formData.name,
                    email: formData.email,
                    contact: formData.phone
                },
                handler: async function (response: any) {
                    try {
                        const paymentMethod = {
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_subscription_id: response.razorpay_subscription_id || subscriptionId,
                            razorpay_signature: response.razorpay_signature
                        };

                        const result = await verifyRazorpayPayment(paymentMethod);

                        if (result.success) {
                            navigate('/pricing?success=true');
                        } else {
                            throw new Error(result.error || 'Payment verification failed');
                        }
                    } catch (err: any) {
                        console.error('Verification error:', err);
                        alert(err.message || 'Payment verification failed');
                    } finally {
                        setLoading(false);
                    }
                },
                modal: {
                    ondismiss: function () {
                        setLoading(false);
                    }
                }
            };

            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', function (response: any) {
                console.error(response.error);
                alert(response.error.description);
                setLoading(false);
            });
            rzp.open();
        } catch (err: any) {
            console.error('Payment error:', err);
            alert(err.message || 'Something went wrong');
            setLoading(false);
        }
    };

    const handlePaypalReady = (e: any) => {
        e.preventDefault();
        // Just reveals the Paypal buttons after form validation
        if (!formData.name || !formData.email || !formData.country || !formData.city || !formData.state || !formData.postal_code) {
            alert('Please fill out all required billing details first.');
            return;
        }
        setPaypalReady(true);
    };

    if (!item) return <div className="checkout-loading">Loading...</div>;

    const isSubscription = type === 'subscription';

    return (
        <div className="checkout-page">
            <nav className="checkout-nav">
                <button className="back-btn" onClick={() => navigate(-1)}>
                    <FiArrowLeft size={16} />
                    <span>Back</span>
                </button>
                <div className="nav-logo" onClick={() => navigate('/')} role="button" tabIndex={0} aria-label="Sceneity Home">
                    <Logo size="md" height={28} alt="SCENEITY" />
                </div>
                <div className="secure-badge">
                    <FiShield size={16} />
                    <span>Secure Payment</span>
                </div>
            </nav>

            <div className="checkout-container">
                <div className="checkout-main">
                    <form className="checkout-form" onSubmit={currency === 'INR' ? (e) => { e.preventDefault(); handleRazorpayCheckout(); } : handlePaypalReady}>
                        <div className="form-section">
                            <h3>Billing Details</h3>
                            <div className="form-group">
                                <label>Full Name *</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} required disabled={paypalReady} />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Email *</label>
                                    <input type="email" name="email" value={formData.email} onChange={handleChange} required disabled={paypalReady} />
                                </div>
                                <div className="form-group">
                                    <label>Phone</label>
                                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange} disabled={paypalReady} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Company Name (Optional)</label>
                                <input type="text" name="company" value={formData.company} onChange={handleChange} disabled={paypalReady} />
                            </div>
                        </div>
                        
                        <div className="form-section">
                            <h3>Billing Address</h3>
                            <div className="form-group">
                                <label>Street Address *</label>
                                <input type="text" name="address" value={formData.address} onChange={handleChange} required disabled={paypalReady} />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Country *</label>
                                    <select name="country" value={formData.country} onChange={handleChange} required disabled={paypalReady}>
                                        <option value="">Select Country</option>
                                        {COUNTRIES.map(c => (
                                            <option key={c.code} value={c.code}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>State/Province *</label>
                                    <input type="text" name="state" value={formData.state} onChange={handleChange} required disabled={paypalReady} />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>City *</label>
                                    <input type="text" name="city" value={formData.city} onChange={handleChange} required disabled={paypalReady} />
                                </div>
                                <div className="form-group">
                                    <label>Postal/ZIP Code *</label>
                                    <input type="text" name="postal_code" value={formData.postal_code} onChange={handleChange} required disabled={paypalReady} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Tax ID / GSTIN / VAT (Optional)</label>
                                <input type="text" name="tax_id" value={formData.tax_id} onChange={handleChange} disabled={paypalReady} />
                            </div>
                        </div>

                        {!paypalReady && currency === 'USD' && (
                            <div className="checkout-actions">
                                <button type="submit" className="checkout-btn proceed">Continue to Payment <FiArrowLeft style={{transform: 'rotate(180deg)'}} /></button>
                            </div>
                        )}
                        {!paypalReady && currency === 'INR' && (
                            <div className="checkout-actions">
                                <button type="submit" className="checkout-btn proceed" disabled={loading}>
                                    {loading ? 'Processing...' : 'Pay with Razorpay'} <FiShield />
                                </button>
                            </div>
                        )}
                    </form>

                    {paypalReady && currency === 'USD' && (
                        <div className="paypal-container fadeIn">
                            <h3>Select Payment Method</h3>
                            <PayPalScriptProvider options={{
                                clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || "test",
                                currency: "USD",
                                ...(isSubscription ? { vault: true, intent: "subscription" } : { intent: "capture" })
                            } as any}>
                                <PayPalButtons
                                    style={{ layout: "vertical", shape: "rect", color: "gold", label: isSubscription ? "subscribe" : "paypal" }}
                                    createSubscription={isSubscription ? async (_data, actions) => {
                                        setLoading(true);
                                        const activeCoupon = couponStatus === 'success' ? couponCode : null;
                                        const res = await (createPaypalSubscriptionPlan as any)(item.id, isYearly, formData, activeCoupon);
                                        setLoading(false);
                                        if (res.success && res.planId) {
                                            return actions.subscription.create({ 'plan_id': res.planId });
                                        } else {
                                            throw new Error(res.error || 'Failed to initialize subscription plan');
                                        }
                                    } : undefined}
                                    createOrder={!isSubscription ? async () => {
                                        setLoading(true);
                                        const activeCoupon = couponStatus === 'success' ? couponCode : null;
                                        const res = await createPaypalOrder(type, item.id, isYearly, customCredits, formData, activeCoupon);
                                        setLoading(false);
                                        if (res.success && (res.orderId || res.id)) {
                                            return res.orderId || res.id;
                                        } else {
                                            throw new Error(res.error || 'Failed to initialize PayPal order');
                                        }
                                    } : undefined}
                                    onApprove={async (data) => {
                                        setLoading(true);
                                        if (isSubscription) {
                                            const res = await verifyPaypalSubscription(data.subscriptionID || '', item.id, isYearly);
                                            setLoading(false);
                                            if (res.success) {
                                                navigate('/pricing?success=true');
                                            } else {
                                                alert(res.error || 'Subscription verification failed');
                                            }
                                        } else {
                                            const res = await capturePaypalOrder(data.orderID);
                                            setLoading(false);
                                            if (res.success) {
                                                navigate('/pricing?success=true');
                                            } else {
                                                alert(res.error || 'Payment capture failed');
                                            }
                                        }
                                    }}
                                    onError={(err) => {
                                        console.error('PayPal button error:', err);
                                        alert('An error occurred with PayPal payment.');
                                        setLoading(false);
                                    }}
                                />
                            </PayPalScriptProvider>
                            <button className="back-link" onClick={() => setPaypalReady(false)}>Edit Billing Details</button>
                        </div>
                    )}
                </div>

                <div className="checkout-sidebar">
                    <div className="checkout-summary-card">
                        <div className="summary-card-header">
                            <h3>Subscription Plan</h3>
                            {isSubscription && (
                                <span className="subscription-badge">
                                    {isYearly ? 'Annual' : 'Monthly'}
                                </span>
                            )}
                        </div>

                        <div className="plan-detail-card">
                            <div className="plan-detail-header">
                                <div>
                                    <h4 className="plan-name">{item?.name || 'Custom Credits'} {isSubscription ? 'Plan' : ''}</h4>
                                    <p className="plan-cadence">
                                        {isSubscription
                                            ? (isYearly ? 'Billed annually' : 'Billed monthly')
                                            : (serviceId ? 'Pay-as-you-go service' : 'Credit package')}
                                    </p>
                                </div>
                                <div className="plan-price-wrap">
                                    <span className="plan-price-amount">{formatCurrency(subtotal)}</span>
                                    {isSubscription && (
                                        <span className="plan-price-frequency">{isYearly ? '/yr' : '/mo'}</span>
                                    )}
                                </div>
                            </div>
                            {item?.credits && (
                                <div className="plan-perks">
                                    <div className="plan-perk-item">
                                        <FiCheck className="perk-check" size={14} />
                                        <span>{Number(item.credits).toLocaleString()} credits included</span>
                                    </div>
                                    {isYearly && (
                                        <div className="plan-perk-item savings">
                                            <FiCheck className="perk-check" size={14} />
                                            <span>Annual savings applied</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        
                        <div className="coupon-section">
                            <div className="coupon-input-group">
                                <FiTag className="tag-icon" size={15} />
                                <input 
                                    type="text" 
                                    placeholder="Add discount code" 
                                    value={couponCode} 
                                    onChange={(e) => setCouponCode(e.target.value)} 
                                    disabled={paypalReady}
                                />
                                <button 
                                    type="button" 
                                    onClick={handleApplyCoupon} 
                                    disabled={paypalReady || !couponCode.trim()}
                                >
                                    Apply
                                </button>
                            </div>
                            {couponStatus === 'success' && (
                                <div className="coupon-feedback success">
                                    <FiCheck size={14} />
                                    <span>Discount applied successfully</span>
                                </div>
                            )}
                            {couponStatus === 'error' && (
                                <div className="coupon-feedback error">
                                    <span>Invalid discount code</span>
                                </div>
                            )}
                        </div>

                        <div className="summary-calculations">
                            <div className="summary-line">
                                <span>Subtotal</span>
                                <span>{formatCurrency(subtotal)}</span>
                            </div>
                            {discount > 0 && (
                                <div className="summary-line discount">
                                    <span>Discount</span>
                                    <span>-{formatCurrency(discount)}</span>
                                </div>
                            )}
                            <div className="summary-line total">
                                <div>
                                    <span className="total-title">Total Due</span>
                                    {isSubscription && (
                                        <span className="total-recurrence-note">
                                            {isYearly ? 'Auto-renews annually' : 'Auto-renews monthly'}
                                        </span>
                                    )}
                                </div>
                                <span className="total-price">{formatCurrency(total)}</span>
                            </div>
                        </div>
                        
                        <div className="secure-checkout-note">
                            <FiShield size={16} />
                            <div>
                                <span className="secure-note-title">Secure & Encrypted Checkout</span>
                                <span className="secure-note-desc">Cancel anytime from account settings.</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
