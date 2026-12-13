/**
 * Billing Routes - Razorpay (INR) and PayPal (International) Payments
 */

import express from 'express';
import {
    getPricing,
    getBillingInfo,
    getBillingHistory,
    getCredits,
    createCheckoutSession,
    createPaypalOrder,
    capturePaypalOrder,
    createPaypalSubscriptionPlan,
    verifyPaypalSubscription,
    verifyPayment,
    cancelSubscription,
    handleWebhook
} from '../controllers/billingcontroller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public
router.get('/pricing', getPricing);

// Protected (require login)
router.get('/info', authMiddleware, getBillingInfo);
router.get('/history', authMiddleware, getBillingHistory);
router.get('/credits', authMiddleware, getCredits);
router.post('/create-order', authMiddleware, createCheckoutSession);
router.post('/paypal/create-order', authMiddleware, createPaypalOrder);
router.post('/paypal/capture-order', authMiddleware, capturePaypalOrder);
router.post('/paypal/create-subscription-plan', authMiddleware, createPaypalSubscriptionPlan);
router.post('/paypal/verify-subscription', authMiddleware, verifyPaypalSubscription);
router.post('/subscribe', authMiddleware, verifyPayment);
router.post('/credits/purchase', authMiddleware, verifyPayment);
router.post('/verify-payment', authMiddleware, verifyPayment);
router.post('/subscription/cancel', authMiddleware, cancelSubscription);

// Webhook endpoints
router.post('/webhook', handleWebhook);
router.post('/webhook/paypal', handleWebhook);
router.post('/webhook/razorpay', handleWebhook);

export default router;
