/**
 * Billing Service - Razorpay Payment Functions
 * Only essential functions for Pricing page
 */

import apiClient from './apiClient';
import { hasAuthSession } from './authStorage';

const getErrorStatus = (error: unknown): number | undefined => {
    const err = error as { status?: number; response?: { status?: number } };
    return err?.status || err?.response?.status;
};
const getErrorMessage = (error: unknown): string => {
    const err = error as { response?: { data?: { error?: string } }; message?: string };
    return err?.response?.data?.error || err?.message || 'Request failed';
};

/**
 * Get user billing info (tier, credits, limits, usage)
 */
export async function getBillingInfo() {
    try {
        if (!hasAuthSession()) {
            return { success: false, error: 'Not authenticated' };
        }
        const response = await apiClient.get('/billing/info');
        const data = response.data;
        return {
            success: true,
            billing: data.billing || {
                tier: 'free',
                credits: 0,
                limits: {},
                usage: {}
            }
        };
    } catch (error) {
        if (getErrorStatus(error) === 401) {
            
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
            return { success: false, error: 'Not authenticated' };
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

export async function getBillingHistory(page = 1, limit = 20) {
    try {
        const response = await apiClient.get('/billing/history', { params: { page, limit } });
        return response.data;
    } catch (error) {
        return { success: false, error: getErrorMessage(error), payments: [] };
    }
}

export async function cancelSubscription() {
    try {
        const response = await apiClient.post('/billing/subscription/cancel');
        return response.data;
    } catch (error) {
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Create Razorpay Order
 * @param {string} type - 'subscription', 'credits', or 'payg'
 * @param {string} id - tier id or package id
 * @param {boolean} yearly - for subscription yearly billing
 * @param {string} currency - 'USD' or 'INR' for international payment support
 */
export async function createOrder(
    type: string,
    id: string,
    yearly = false,
    currency = 'INR',
    amount: number | null = null,
    billingAddress: Record<string, unknown> | null = null,
    couponCode: string | null = null
) {
    try {
        const response = await apiClient.post('/billing/create-order', { type, id, yearly, currency, amount, billingAddress, couponCode });
        return response.data;
    } catch (error) {
        console.error('Create order error:', error);
        if (getErrorStatus(error) === 401) {
            
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Subscribe to a plan (verify Razorpay payment)
 */
export async function subscribe(tier: string, yearly = false, paymentMethod: Record<string, unknown> | null = null) {
    try {
        const body = { tier, yearly, ...paymentMethod };
        const response = await apiClient.post('/billing/subscribe', body);
        return response.data;
    } catch (error) {
        console.error('Subscribe error:', error);
        if (getErrorStatus(error) === 401) {
            
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Purchase credits (verify Razorpay payment)
 */
export async function purchaseCredits(packageId: string, paymentMethod: Record<string, unknown> | null = null) {
    try {
        const body = { packageId, ...paymentMethod };
        const response = await apiClient.post('/billing/credits/purchase', body);
        return response.data;
    } catch (error) {
        console.error('Purchase credits error:', error);
        if (getErrorStatus(error) === 401) {
            
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Verify a Razorpay payment and apply the stored order metadata server-side.
 */
export async function verifyRazorpayPayment(paymentMethod = {}) {
    try {
        const response = await apiClient.post('/billing/verify-payment', paymentMethod);
        return response.data;
    } catch (error) {
        console.error('Razorpay verify payment error:', error);
        if (getErrorStatus(error) === 401) {
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}
/**
 * Get credit balance
 */
export async function getCredits() {
    try {
        const response = await apiClient.get('/billing/credits');
        return response.data;
    } catch (error) {
        if (getErrorStatus(error) === 401) {
            
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * @deprecated Legacy support
 */
export async function getUsage() {
    return { success: true, usage: { daily: {} } };
}

/**
 * Create PayPal Order
 */
export async function createPaypalOrder(
    type: string,
    id: string,
    yearly = false,
    amount: number | null = null,
    billingAddress: Record<string, unknown> | null = null,
    couponCode: string | null = null
) {
    try {
        const response = await apiClient.post('/billing/paypal/create-order', { type, id, yearly, amount, billingAddress, couponCode });
        return response.data;
    } catch (error) {
        console.error('PayPal create order error:', error);
        if (getErrorStatus(error) === 401) {
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Capture PayPal Order
 */
export async function capturePaypalOrder(orderID: string) {
    try {
        const response = await apiClient.post('/billing/paypal/capture-order', { orderID });
        return response.data;
    } catch (error) {
        console.error('PayPal capture error:', error);
        if (getErrorStatus(error) === 401) {
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Create PayPal Subscription Plan
 */
export async function createPaypalSubscriptionPlan(tierId: string, isYearly = false, couponCode: string | null = null) {
    try {
        const response = await apiClient.post('/billing/paypal/create-subscription-plan', { tierId, isYearly, couponCode });
        return response.data;
    } catch (error) {
        console.error('PayPal create subscription plan error:', error);
        if (getErrorStatus(error) === 401) {
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

/**
 * Verify PayPal Subscription
 */
export async function verifyPaypalSubscription(subscriptionId: string, tierId: string, isYearly = false) {
    try {
        const response = await apiClient.post('/billing/paypal/verify-subscription', { subscriptionId, tierId, isYearly });
        return response.data;
    } catch (error) {
        console.error('PayPal verify subscription error:', error);
        if (getErrorStatus(error) === 401) {
            if (!window.location.pathname.includes('/auth')) {
                window.location.href = '/auth?mode=login&redirect=/pricing';
            }
        }
        return { success: false, error: getErrorMessage(error) };
    }
}

export default {
    getBillingInfo,
    getBillingHistory,
    cancelSubscription,
    createOrder,
    subscribe,
    purchaseCredits,
    verifyRazorpayPayment,
    getCredits,
    getUsage,
    createPaypalOrder,
    capturePaypalOrder,
    createPaypalSubscriptionPlan,
    verifyPaypalSubscription
};
