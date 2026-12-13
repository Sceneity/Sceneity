/**
 * Chat Controller - Production-level AI chat handling
 * Uses the new provider architecture for multi-provider support
 */

import pool from '../config/db.js';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';
import { callAI as providerCallAI, callImage as providerCallImage, callVideo as providerCallVideo, callVoice as providerCallVoice, resolveModel, getAllProviders, getConfiguredProviders } from '../providers/router.js';
import { indexMessage, searchMessages as vectorSearchMessages } from '../services/embeddingService.js';
import { canUseModel, CREDIT_COSTS, getTierById, getDefaultProvider as getDefaultChatProvider, getChatCreditCost, getImageCreditCost, getVideoCreditCost, getAudioCreditCost } from '../config/pricing.js';
import { isSuccessfulGeneration, reserveGenerationCredits, commitGenerationCredits, releaseGenerationCredits } from '../services/generationBillingService.js';
import { getCreditAvailability, hasPaygServiceAccess, hasPremiumApiAccess } from '../services/creditWalletService.js';
import { JWT_SECRET } from '../config/auth.js';

dotenv.config();

const isValidUUID = (uuid: any) => {
    if (typeof uuid !== 'string') return false;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
};

// Admin users get unlimited access - no subscription required
const ADMIN_LIMITS = {
    text_tokens: Infinity,
    image: Infinity,
    video: Infinity
};

const FREE_CHAT_PROVIDER = process.env.DEFAULT_CHAT_PROVIDER || 'deepseek-v4-flash';
const CHAT_IMAGE_PROVIDER = process.env.CHAT_IMAGE_PROVIDER || 'flux-2-pro';

function todayString() {
    const d = new Date();
    return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

async function getDailyUsage(userId: any) {
    const date = todayString();
    try {
        const r = await pool.query(
            `SELECT 
                COALESCE(SUM(CASE WHEN type = 'tokens' THEN amount ELSE 0 END), 0) as text_tokens,
                COALESCE(SUM(CASE WHEN type = 'image' THEN amount ELSE 0 END), 0) as image_count,
                COALESCE(SUM(CASE WHEN type = 'video' THEN amount ELSE 0 END), 0) as video_count
             FROM usage 
             WHERE user_id = $1 AND date = $2`,
            [userId, date]
        );
        return r.rows[0] || { text_tokens: 0, image_count: 0, video_count: 0 };
    } catch (err) {
        console.error('getDailyUsage error:', err);
        return { text_tokens: 0, image_count: 0, video_count: 0 };
    }
}

async function getMonthlyUsage(userId: any) {
    try {
        const r = await pool.query(
            `SELECT 
                COALESCE(SUM(CASE WHEN type = 'image' THEN amount ELSE 0 END), 0) as image_count,
                COALESCE(SUM(CASE WHEN type = 'video' THEN amount ELSE 0 END), 0) as video_count
             FROM usage 
             WHERE user_id = $1 AND date >= date_trunc('month', CURRENT_DATE)::date`,
            [userId]
        );
        return r.rows[0] || { image_count: 0, video_count: 0 };
    } catch (err) {
        console.error('getMonthlyUsage error:', err);
        return { image_count: 0, video_count: 0 };
    }
}

async function trackDailyUsage(userId: any, type: any, amount = 1) {
    try {
        // Map type to correct format for the table
        const usageType = type === 'text' ? 'tokens' : type;

        await pool.query(
            `INSERT INTO usage (user_id, type, amount, date, created_at) VALUES ($1, $2, $3, CURRENT_DATE, NOW())
             ON CONFLICT (user_id, type, date) DO UPDATE SET amount = usage.amount + EXCLUDED.amount, updated_at = NOW()`,
            [userId, usageType, amount]
        );
        return { success: true };
    } catch (err) {
        console.error('trackDailyUsage error:', err);
        return { success: false };
    }
}

async function getGuestDailyUsage(guestId: any) {
    const date = todayString();
    try {
        const r = await pool.query('SELECT * FROM guest_usage WHERE guest_id=$1 AND date=$2', [guestId, date]);
        if (!r.rowCount) return { messages_used: 0, images_used: 0, videos_used: 0 };
        return r.rows[0];
    } catch (err) {
        console.error('getGuestDailyUsage error:', err);
        return { messages_used: 0, images_used: 0, videos_used: 0 };
    }
}

async function trackGuestDailyUsage(guestId: any, type: any, amount = 1) {
    const date = todayString();
    let col = 'count';
    if (type === 'text') col = 'messages_used';
    if (type === 'image') col = 'images_used';
    if (type === 'video') col = 'videos_used';
    if (type === 'audio' || type === 'voice') col = 'messages_used';

    try {
        // Check if record exists
        const existing = await pool.query(
            'SELECT guest_id FROM guest_usage WHERE guest_id=$1 AND date=$2',
            [guestId, date]
        );

        if ((existing.rowCount ?? 0) > 0) {
            // Update existing record
            await pool.query(
                `UPDATE guest_usage SET ${col} = COALESCE(${col}, 0) + $1, last_seen = NOW() WHERE guest_id = $2 AND date = $3`,
                [amount, guestId, date]
            );
        } else {
            // Insert new record
            await pool.query(
                `INSERT INTO guest_usage (guest_id, date, ${col}, last_seen) VALUES ($1, $2, $3, NOW())`,
                [guestId, date, amount]
            );
        }
        return { success: true };
    } catch (err) {
        console.error('trackGuestDailyUsage error:', err);
        return { success: false };
    }
}

/**
 * Unified AI call function using the new provider architecture
 * Supports: DeepSeek, OpenAI, Gemini, and more
 */
async function callAI(provider: any, message: any, type = 'text', customKeys: Record<string, any> = {}, images: any[] = [], history: any[] = []) {
    console.log(`[ChatController] Calling provider: ${provider} (Type: ${type})`);

    try {
        if (type === 'image') {
            let width = 1024;
            let height = 1024;
            let quality = 'standard';
            
            const wMatch = message.match(/\[width:(\d+)\]/i);
            const hMatch = message.match(/\[height:(\d+)\]/i);
            const qMatch = message.match(/\[quality:([^\]]+)\]/i);
            
            if (wMatch) width = parseInt(wMatch[1], 10);
            if (hMatch) height = parseInt(hMatch[1], 10);
            if (qMatch) quality = qMatch[1];
            
            const cleanPrompt = message.replace(/\[IMAGE GENERATION\](\s*\[[^\]]+\])*\s*/gi, '').trim() || message;

            const imageResult = await providerCallImage(provider, cleanPrompt, {
                model: provider, 
                image: images[0]?.data,
                width,
                height,
                quality
            });
            const imageUrl = typeof imageResult === 'string'
                ? imageResult
                : imageResult?.url || imageResult?.image_url || imageResult?.imageUrl;
            if (!imageUrl) throw new Error('Image provider completed without an image URL');
            return {
                reply: 'Generated image',
                media: {
                    type: 'image',
                    url: imageUrl,
                    status: 'completed',
                    mock: Boolean(imageResult?.mock || imageResult?.simulated),
                    provider,
                    prompt: cleanPrompt,
                    width,
                    height,
                    quality
                }
            };
        } else if (type === 'video') {
            const durationMatch = message.match(/\[duration:(\d+)\]/i);
            const qualityMatch = message.match(/\[quality:([^\]]+)\]/i);
            const ratioMatch = message.match(/\[ratio:([^\]]+)\]/i);
            const widthMatch = message.match(/\[width:(\d+)\]/i);
            const heightMatch = message.match(/\[height:(\d+)\]/i);
            const cleanPrompt = message.replace(/\[VIDEO GENERATION\](\s*\[[^\]]+\])*\s*/gi, '').trim() || message;
            const videoResult = await providerCallVideo(provider, cleanPrompt, {
                model: provider,
                duration: durationMatch ? Number(durationMatch[1]) : 5,
                quality: qualityMatch?.[1] || '720',
                aspectRatio: ratioMatch?.[1] || '16:9',
                width: widthMatch ? Number(widthMatch[1]) : 1280,
                height: heightMatch ? Number(heightMatch[1]) : 720
            });
            const videoUrl = typeof videoResult === 'string'
                ? videoResult
                : videoResult?.url || videoResult?.video_url || videoResult?.videoUrl || null;
            const status = videoUrl ? 'completed' : (videoResult?.status || 'processing');
            const jobId = typeof videoResult === 'object'
                ? videoResult?.jobId || videoResult?.job_id || videoResult?.id || null
                : null;
            const media = {
                type: 'video',
                url: videoUrl,
                status,
                jobId,
                mock: Boolean(videoResult?.mock || videoResult?.simulated),
                provider: videoResult?.provider || provider,
                prompt: cleanPrompt,
                duration: durationMatch ? Number(durationMatch[1]) : 5,
                quality: qualityMatch?.[1] || '720',
                aspectRatio: ratioMatch?.[1] || '16:9',
                width: widthMatch ? Number(widthMatch[1]) : 1280,
                height: heightMatch ? Number(heightMatch[1]) : 720
            };
            return {
                reply: videoUrl
                    ? 'Generated video'
                    : `**Video generation ${status}.** Job: ${jobId || 'pending'}`,
                media
            };
        } else if (type === 'audio' || type === 'voice') {
            const audioUrl = await providerCallVoice(provider, message, { model: provider });
            if (!audioUrl) throw new Error('Voice provider completed without audio output');
            return {
                reply: 'Generated voice',
                media: { type: 'audio', url: audioUrl, status: 'completed', provider, prompt: message, audioType: 'voiceover' }
            };
        }

        // Route through the provider factory for text
        const response = await providerCallAI(provider, message, customKeys, images, history);
        return response;
    } catch (error) {
        console.error(`[ChatController] Provider error:`, error);
        throw error;
    }
}

import fs from 'fs';
import path from 'path';

export const chat = async (req: any, res: any) => {
    try {
        const {
            message,
            displayMessage,
            messageId,
            assistantMessageId,
            submittedAt,
            provider,
            customKeys,
            images,
            mode,
            chatId
        } = req.body;
        if (!message && (!images || images.length === 0)) return res.status(400).json({ error: 'message or image required' });

        // NEW: Process attachments from message text to include base64 for local files (failsafe for AI)
        let finalImages = images ? [...images] : [];
        const fileRegex = /\[File\]\s*([^\s\n]+)/gi;
        const matches = [...(message || '').matchAll(fileRegex)];

        for (const match of matches) {
            const url = match[1];
            // Check if it's a local upload
            if (url.includes('/uploads/')) {
                try {
                    const filename = url.split('/').pop();
                    const filepath = path.join(process.cwd(), 'uploads', filename);
                    if (fs.existsSync(filepath)) {
                        const ext = path.extname(filepath).toLowerCase();
                        const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
                        if (imageExtensions.includes(ext)) {
                            const data = fs.readFileSync(filepath).toString('base64');
                            const mimeType = `image/${ext.replace('.', '')}`.replace('jpg', 'jpeg');
                            // Avoid duplicates (by data comparison)
                            if (!finalImages.some(img => img.data === data)) {
                                finalImages.push({ data, mimeType });
                            }
                        }
                    }
                } catch (err) {
                    console.error("Error loading local file for AI:", err);
                }
            }
        }

        // Server-side intent auto-detection
        const detectServerIntent = (text: any) => {
            if (!text) return null;
            const lower = text.toLowerCase().trim();

            // Check for client-side mode prefixes first

            if (lower.startsWith('[video generation]')) return 'video';
            if (lower.startsWith('[image generation]')) return 'imagen';
            if (lower.startsWith('[image edit]')) return 'image-edit';
            if (lower.startsWith('[voice generation]') || lower.startsWith('[audio generation]')) return 'voice';

            // Natural language detection (fallback if no prefix)

            const videoRe = /\b(generate|create|make|produce)\b.*\b(video|animation|clip|movie|reel)\b/;
            const imageRe = /\b(generate|create|make|draw|design|paint|illustrate)\b.*\b(image|picture|photo|illustration|art|artwork|poster|logo|icon|banner)\b/;
            const editRe = /\b(edit|modify|change|fix|enhance|retouch|remove|replace)\b.*\b(image|picture|photo)\b/;
            const voiceRe = /\b(generate|create|make|speak|say|read|voice|narrate|tts)\b.*\b(voice|audio|speech|voiceover|narration|sound)\b/;

            if (videoRe.test(lower)) return 'video';
            if (editRe.test(lower)) return 'image-edit';
            if (imageRe.test(lower)) return 'imagen';
            if (voiceRe.test(lower)) return 'voice';

            return null;
        };

        // Determine effective mode: client-sent mode > server detection > default
        const detectedMode = mode || detectServerIntent(message) || 'chat';

        // Identify request type based on mode
        let type = 'text';
        if (detectedMode === 'video') type = 'video';
        else if (['imagen', 'image-edit', 'stability'].includes(detectedMode)) type = 'image';
        else if (['voice', 'audio'].includes(detectedMode)) type = 'audio';
        else if (provider === 'videobot') type = 'video';
        else if (provider && provider.includes('image')) type = 'image';

        // Auth logic for limits
        let authUser = null;
        const auth = req.headers.authorization;
        if (auth) {
            const parts = auth.split(' ');
            if (parts.length === 2 && parts[1]) {
                try {
                    const decoded = jwt.verify(parts[1], JWT_SECRET) as Record<string, any>;
                    // Include free_images_remaining in query
                    const r = await pool.query('SELECT id, subscription_tier as plan, credits, role, free_images_remaining FROM users WHERE id=$1', [decoded.id]);
                    if (r.rowCount) authUser = r.rows[0];
                } catch (e) { }
            }
        }

        const userTier = authUser?.plan || 'free';
        const tierDefault = getDefaultChatProvider(userTier, 'chat');
        let requestedProvider = provider || tierDefault || FREE_CHAT_PROVIDER;
        if (detectedMode === 'imagen') {
            requestedProvider = (provider && provider !== 'imagen') ? provider : CHAT_IMAGE_PROVIDER;
        } else if (detectedMode === 'video') {
            requestedProvider = provider || 'gemini-2.0-flash-exp';
        } else if (detectedMode === 'image-edit') {
            requestedProvider = 'gemini-3-flash-preview';
        } else if (detectedMode === 'voice' || detectedMode === 'audio') {
            requestedProvider = provider || 'elevenlabs';
        }
        const imageGenerationCost = getImageCreditCost({ quality: 'standard', action: 'generate' });
        const isImageGenerationRequest = type === 'image' && detectedMode !== 'image-edit';
        const requestCreditCost = isImageGenerationRequest
            ? imageGenerationCost
            : type === 'video'
                ? getVideoCreditCost({ duration: 5 })
                : type === 'audio'
                    ? getAudioCreditCost({ type: 'tts' })
                    : getChatCreditCost({ mode: detectedMode, message, provider: requestedProvider });
        const defaultCreditService = type === 'image'
            ? 'image_generation'
            : type === 'video'
                ? 'video_generation'
                : type === 'audio'
                    ? 'audio_generation'
                    : 'chat';
        let paygRequestAccess = false;
        let paygPremiumAccess = false;
        if (authUser && authUser.role !== 'admin') {
            if (type === 'text' && provider && !canUseModel(userTier, requestedProvider)) {
                paygPremiumAccess = await hasPremiumApiAccess(authUser.id, requestedProvider, requestCreditCost);
                paygRequestAccess = paygPremiumAccess;
            } else if (type !== 'text') {
                paygRequestAccess = await hasPaygServiceAccess(authUser.id, defaultCreditService, requestCreditCost);
            }
        }
        const requestCreditService = paygPremiumAccess ? 'chat_premium' : defaultCreditService;
        const isFreeTextChat = userTier === 'free' && type === 'text' && !paygPremiumAccess;
        const effectiveProvider = isFreeTextChat ? FREE_CHAT_PROVIDER : requestedProvider;
        const canAccessModel = (plan: any, modelId: any) => canUseModel(plan, modelId);

        // Estimate cost

        // Estimate cost
        let cost = 1;
        if (type === 'text') {
            cost = Math.ceil((message || "").length / 4);
        }

        if (!authUser) {
            return res.status(401).json({ error: 'unauthorized', message: 'Authentication required. Please log in or register.' });
        }

        if (authUser) {
            const dbUser = authUser;
            const isAdmin = dbUser.role === 'admin';

            // Admins get unlimited access - no subscription required
            if (isAdmin) {
                console.log(`[Admin Access] User ${dbUser.id} is admin - bypassing all limits`);
                // Skip all limit checks for admin users
            } else {
                const userPlan = dbUser.plan || 'free';
                const creditAvailability = await getCreditAvailability(dbUser.id, requestCreditService as any);
                if (!creditAvailability.unlimited && creditAvailability.available < requestCreditCost) {
                    return res.status(402).json({
                        success: false,
                        error: 'Insufficient credits',
                        creditsNeeded: requestCreditCost,
                        creditsAvailable: creditAvailability.available,
                        purchaseUrl: '/pricing'
                    });
                }

                const limits = getTierById(userPlan).limits || {};
                const usage = await getDailyUsage(dbUser.id);
                // Fix: Fetch monthly usage
                const usageMonthly = await getMonthlyUsage(dbUser.id);

                const checkLimit = (current: any, add: any, limit: any) => {
                    if (limit === Infinity) return true;
                    return (current || 0) + add <= limit;
                };

                // Skip limits if custom key is provided
                const hasCustomKey = customKeys?.gemini;

                // Validate Model Access
                if (!hasCustomKey && !paygRequestAccess && !canAccessModel(userPlan, effectiveProvider)) {
                    return res.status(403).json({
                        error: 'Upgrade required',
                        message: `The ${effectiveProvider} model requires the ${userPlan === 'free' ? 'Basic' : 'Pro'} plan.`
                    });
                }

                if (!hasCustomKey && !paygRequestAccess) {
                    // Text is typically daily limit for all plans
                    if (type === 'text' && !checkLimit(usage.text_tokens, cost, limits.text_tokens)) {
                        return res.status(429).json({ error: 'daily_text_limit_reached', limit: limits.text_tokens });
                    }

                    if (type === 'video') {
                        // Check monthly if defined
                        if (limits.video_monthly !== undefined) {
                            if (!checkLimit(usageMonthly.video_count, 1, limits.video_monthly)) {
                                return res.status(429).json({ error: 'monthly_video_limit_reached', limit: limits.video_monthly });
                            }
                        } else {
                            // Default daily check
                            if (!checkLimit(usage.video_count, 1, limits.video)) {
                                return res.status(429).json({ error: 'daily_video_limit_reached', limit: limits.video });
                            }
                        }
                    }

                    if (type === 'image') {
                        // Special logic for Free Tier
                        if (userPlan === 'free') {
                            if ((dbUser.free_images_remaining || 0) < 1) {
                                return res.status(429).json({
                                    error: 'free_image_limit_reached',
                                    message: 'You have used your free image for this 28-day period.',
                                    limit: 1
                                });
                            }
                        } else {
                            // Paid tiers
                            // Check monthly if defined
                            if (limits.image_monthly !== undefined) {
                                if (!checkLimit(usageMonthly.image_count, 1, limits.image_monthly)) {
                                    return res.status(429).json({ error: 'monthly_image_limit_reached', limit: limits.image_monthly });
                                }
                            } else {
                                // Default daily check
                                if (!checkLimit(usage.image_count, 1, limits.image)) {
                                    return res.status(429).json({ error: 'daily_image_limit_reached', limit: limits.image });
                                }
                            }
                        }
                    }

                }
            }
        }

        let history: any[] = [];
        if (authUser && chatId && isValidUUID(chatId)) {
            try {
                await prepareChatSchema();
                // Fetch the last 20 messages for context
                const historyRes = await pool.query(
                    `SELECT role, content
                     FROM (
                         SELECT m.id, m.role, m.content, m.created_at
                         FROM chat_messages m
                         JOIN chats c ON c.id = m.chat_id
                         WHERE m.chat_id = $1
                           AND c.user_id = $2
                           AND ($3::uuid IS NULL OR m.id <> $3::uuid)
                         ORDER BY m.created_at DESC, m.id DESC
                         LIMIT 20
                     ) sub
                     ORDER BY created_at ASC, id ASC`,
                    [chatId, authUser.id, isValidUUID(messageId) ? messageId : null]
                );
                history = historyRes.rows.map(r => ({
                    role: r.role === 'me' || r.role === 'user' ? 'user' : 'assistant',
                    content: r.content
                }));
                history = historyRes.rows.map(r => ({
                    role: r.role === 'me' || r.role === 'user' ? 'user' : 'assistant',
                    content: r.content
                }));
            } catch (historyErr) {
                console.error('Error fetching chat history:', historyErr);
            }
        }

        const safeAssistantMessageId = isValidUUID(assistantMessageId) ? assistantMessageId : randomUUID();
        const hasCustomKeyUsed = customKeys?.gemini;
        const isAdminUser = authUser && authUser.role === 'admin';
        
        let reservationTxId = null;
        let chargedCredits = 0;

        if (!hasCustomKeyUsed && !isAdminUser && authUser) {
            const creditCost = requestCreditCost;
            const reservation = await reserveGenerationCredits({
                req, userId: authUser.id, amount: creditCost,
                reason: `api_call:${requestCreditService}:${effectiveProvider}`,
                service: requestCreditService, model: effectiveProvider,
                operationId: safeAssistantMessageId,
                metadata: { mode: detectedMode, paygAccess: paygRequestAccess }
            });
            if (!reservation.success) {
                return res.status(402).json({
                    success: false,
                    error: 'Insufficient credits',
                    creditsNeeded: creditCost,
                    purchaseUrl: '/pricing'
                });
            }
            reservationTxId = (reservation as any).transactionId;
        }

        console.log(`[ChatController] Mode: ${detectedMode} | Provider: ${effectiveProvider} | Type: ${type}`);

        let aiOutput;
        let reply = '';
        let generatedMedia = null;
        let generationOutcome;
        let generationCompleted = false;

        try {
            aiOutput = await callAI(effectiveProvider, message, type, customKeys, finalImages, history);
            reply = typeof aiOutput === 'string'
                ? aiOutput
                : String(aiOutput?.reply || '');
            generatedMedia = aiOutput?.media
                ? {
                    ...aiOutput.media,
                    provider: aiOutput.media.provider || effectiveProvider,
                    prompt: aiOutput.media.prompt || displayMessage || message || ''
                }
                : null;
            generationOutcome = {
                success: true,
                kind: type === 'text' ? 'text' : type,
                output: type === 'text' ? reply : generatedMedia?.url,
                status: generatedMedia?.status || 'completed',
                mock: Boolean(generatedMedia?.mock)
            };
            generationCompleted = isSuccessfulGeneration(generationOutcome);
            const generationPending = type === 'video'
                && Boolean(generatedMedia?.jobId)
                && ['processing', 'pending', 'queued'].includes(String(generatedMedia?.status || '').toLowerCase());
            
            if (!generationCompleted && !generationPending) {
                throw new Error('Generation provider returned no usable output');
            }

            if (reservationTxId) {
                await commitGenerationCredits(reservationTxId);
                chargedCredits = requestCreditCost;

                if (generationCompleted) {
                    const usageAmount = type === 'text' ? cost + Math.ceil(reply.length / 4) : 1;
                    await trackDailyUsage(authUser.id, type, usageAmount);

                    if (type === 'image' && authUser.plan === 'free') {
                        await pool.query('UPDATE users SET free_images_remaining = free_images_remaining - 1 WHERE id = $1', [authUser.id]);
                    }
                }
            }

        } catch (callError: any) {
            console.error('[ChatController] Generation failed:', callError);
            if (reservationTxId) {
                await releaseGenerationCredits(reservationTxId);
            }
            return res.status(502).json({
                success: false,
                error: callError.message || 'Generation provider failed',
                creditsCharged: 0
            });
        }

        if (generatedMedia) generatedMedia.generationId = safeAssistantMessageId;
        let persisted = false;
        if (authUser && chatId && isValidUUID(chatId)) {
            try {
                await persistChatExchange({
                    userId: authUser.id,
                    chatId,
                    userMessageId: messageId,
                    assistantMessageId: safeAssistantMessageId,
                    userContent: displayMessage ?? message ?? '',
                    assistantContent: typeof reply === 'string' ? reply : String(reply ?? ''),
                    submittedAt,
                    provider: effectiveProvider,
                    mode: detectedMode,
                    media: generatedMedia
                });
                persisted = true;
            } catch (persistenceError: any) {
                // The client also performs queued idempotent autosaves, so return
                // the generated result and let that path retry persistence.
                console.error('Chat exchange persistence failed:', persistenceError.message);
            }
        }

        const responsePayload = {
            reply,
            provider: effectiveProvider,
            mode: detectedMode,
            creditsCharged: chargedCredits,
            assistantMessageId: safeAssistantMessageId,
            persisted,
            media: generatedMedia
        };
        res.json(responsePayload);

    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: 'server_error', creditsCharged: 0 });
    }
};

export const getChats = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        await prepareChatSchema();
        const r = await pool.query(
            `SELECT c.*, 
                    COALESCE(
                        (SELECT json_agg(json_build_object(
                            'id', m.id,
                            'role', m.role,
                            'content', m.content,
                            'model', m.model,
                            'tokens_used', m.tokens_used,
                            'metadata',
                                COALESCE(m.metadata, '{}'::jsonb) ||
                                CASE
                                    WHEN ig.id IS NOT NULL THEN jsonb_build_object(
                                        'media', jsonb_build_object(
                                            'type', 'image',
                                            'generationId', ig.id,
                                            'url', ig.image_url,
                                            'status', 'completed',
                                            'prompt', ig.prompt,
                                            'provider', ig.provider,
                                            'width', ig.width,
                                            'height', ig.height
                                        )
                                    )
                                    WHEN vg.id IS NOT NULL THEN jsonb_build_object(
                                        'media', jsonb_build_object(
                                            'type', 'video',
                                            'generationId', vg.id,
                                            'url', vg.video_url,
                                            'status', vg.status,
                                            'jobId', vg.job_id,
                                            'prompt', vg.prompt,
                                            'provider', vg.provider,
                                            'duration', vg.duration,
                                            'width', vg.width,
                                            'height', vg.height,
                                            'quality', vg.quality,
                                            'aspectRatio', vg.aspect_ratio,
                                            'thumbnailUrl', vg.thumbnail_url
                                        )
                                    )
                                    WHEN ag.id IS NOT NULL THEN jsonb_build_object(
                                        'media', jsonb_build_object(
                                            'type', 'audio',
                                            'generationId', ag.id,
                                            'url', ag.audio_url,
                                            'status', ag.status,
                                            'prompt', ag.prompt,
                                            'provider', ag.provider,
                                            'title', ag.title,
                                            'coverUrl', ag.cover_url,
                                            'duration', ag.duration,
                                            'genre', ag.genre,
                                            'audioType', ag.audio_type
                                        )
                                    )
                                    ELSE '{}'::jsonb
                                END,
                            'created_at', m.created_at
                         ) ORDER BY m.created_at ASC, m.id ASC) 
                         FROM chat_messages m
                         LEFT JOIN image_generations ig ON ig.message_id = m.id
                         LEFT JOIN video_generations vg ON vg.message_id = m.id
                         LEFT JOIN audio_generations ag ON ag.message_id = m.id
                         WHERE m.chat_id = c.id), 
                        '[]'::json
                    ) as messages
             FROM chats c 
             WHERE c.user_id=$1 
             ORDER BY c.updated_at DESC 
             LIMIT 50`, 
            [userId]
        );
        res.json(r.rows);





    } catch (err) {
        console.error('get chats', err);
        res.status(500).json({ error: 'server_error' });
    }
};

const ensureChatSchema = async (db: any) => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS chats (
                id UUID PRIMARY KEY,
                user_id UUID,
                title VARCHAR(255),
                project_id UUID,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );
            ALTER TABLE chats ADD COLUMN IF NOT EXISTS project_id UUID;
            ALTER TABLE chats ADD COLUMN IF NOT EXISTS title VARCHAR(255);
            ALTER TABLE chats ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
            ALTER TABLE chats ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

            CREATE TABLE IF NOT EXISTS chat_messages (
                id UUID PRIMARY KEY,
                chat_id UUID REFERENCES chats(id) ON DELETE CASCADE,
                user_id UUID,
                role VARCHAR(50),
                content TEXT,
                model VARCHAR(255),
                tokens_used INTEGER DEFAULT 0,
                metadata JSONB DEFAULT '{}',
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS user_id UUID;
            ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS model VARCHAR(255);
            ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS tokens_used INTEGER DEFAULT 0;
            ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';
            ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
            UPDATE chat_messages m
            SET user_id = c.user_id
            FROM chats c
            WHERE m.chat_id = c.id AND m.user_id IS NULL;
            CREATE INDEX IF NOT EXISTS idx_chats_user_updated
                ON chats (user_id, updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_created
                ON chat_messages (chat_id, created_at ASC, id ASC);
            CREATE INDEX IF NOT EXISTS idx_chat_messages_user_chat
                ON chat_messages (user_id, chat_id);

            CREATE TABLE IF NOT EXISTS image_generations (
                id UUID PRIMARY KEY,
                user_id UUID NOT NULL,
                chat_id UUID,
                message_id UUID,
                prompt TEXT NOT NULL,
                image_url TEXT NOT NULL,
                style VARCHAR(100),
                provider VARCHAR(100) NOT NULL,
                width INTEGER,
                height INTEGER,
                negative_prompt TEXT,
                generation_time_ms INTEGER,
                reference_image_url TEXT,
                reference_type VARCHAR(32),
                reference_source VARCHAR(32),
                reference_strength NUMERIC(4, 3),
                is_favorite BOOLEAN DEFAULT FALSE NOT NULL,
                cache_key TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
            );
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS chat_id UUID;
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS message_id UUID;
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS reference_image_url TEXT;
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS reference_type VARCHAR(32);
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS reference_source VARCHAR(32);
            ALTER TABLE image_generations ADD COLUMN IF NOT EXISTS reference_strength NUMERIC(4, 3);

            CREATE TABLE IF NOT EXISTS video_generations (
                id UUID PRIMARY KEY,
                user_id UUID NOT NULL,
                chat_id UUID,
                message_id UUID,
                prompt TEXT NOT NULL,
                style VARCHAR(100),
                provider VARCHAR(100) NOT NULL,
                video_url TEXT,
                duration NUMERIC,
                width INTEGER,
                height INTEGER,
                status VARCHAR(50) DEFAULT 'completed' NOT NULL,
                job_id VARCHAR(255),
                negative_prompt TEXT,
                quality VARCHAR(50),
                generation_time_ms INTEGER,
                aspect_ratio VARCHAR(20),
                include_audio BOOLEAN DEFAULT FALSE,
                thumbnail_url TEXT,
                is_favorite BOOLEAN DEFAULT FALSE,
                cache_key TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            ALTER TABLE video_generations ADD COLUMN IF NOT EXISTS chat_id UUID;
            ALTER TABLE video_generations ADD COLUMN IF NOT EXISTS message_id UUID;
            ALTER TABLE video_generations ALTER COLUMN video_url DROP NOT NULL;

            CREATE TABLE IF NOT EXISTS audio_generations (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL,
                chat_id UUID,
                message_id UUID,
                prompt TEXT NOT NULL,
                title VARCHAR(500),
                genre VARCHAR(100),
                audio_url TEXT,
                cover_url TEXT,
                duration VARCHAR(20),
                provider VARCHAR(100),
                lyrics TEXT,
                status VARCHAR(50) DEFAULT 'completed' NOT NULL,
                generation_time_ms INTEGER,
                audio_type VARCHAR(80) DEFAULT 'music',
                voice_id VARCHAR(255),
                settings JSONB DEFAULT '{}',
                metadata JSONB DEFAULT '{}',
                parent_id UUID,
                download_count INTEGER DEFAULT 0 NOT NULL,
                last_downloaded_at TIMESTAMPTZ,
                created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
            );
            ALTER TABLE audio_generations ADD COLUMN IF NOT EXISTS chat_id UUID;
            ALTER TABLE audio_generations ADD COLUMN IF NOT EXISTS message_id UUID;

            CREATE UNIQUE INDEX IF NOT EXISTS idx_image_generations_message
                ON image_generations (message_id) WHERE message_id IS NOT NULL;
            CREATE INDEX IF NOT EXISTS idx_image_generations_chat
                ON image_generations (chat_id, created_at DESC);
            CREATE INDEX IF NOT EXISTS idx_image_generations_user_reference_created
                ON image_generations (user_id, reference_type, created_at DESC)
                WHERE reference_image_url IS NOT NULL;
            CREATE UNIQUE INDEX IF NOT EXISTS idx_video_generations_message
                ON video_generations (message_id) WHERE message_id IS NOT NULL;
            CREATE INDEX IF NOT EXISTS idx_video_generations_chat
                ON video_generations (chat_id, created_at DESC);
            CREATE UNIQUE INDEX IF NOT EXISTS idx_audio_generations_message
                ON audio_generations (message_id) WHERE message_id IS NOT NULL;
            CREATE INDEX IF NOT EXISTS idx_audio_generations_chat
                ON audio_generations (chat_id, created_at DESC);
        `);
    } catch (e: any) {
        console.error('ensureChatSchema error:', e.message);
        throw e;
    }
};

let chatSchemaReadyPromise: any = null;
const prepareChatSchema = () => {
    if (!chatSchemaReadyPromise) {
        chatSchemaReadyPromise = ensureChatSchema(pool).catch((error: any) => {
            chatSchemaReadyPromise = null;
            throw error;
        });
    }
    return chatSchemaReadyPromise;
};

const getChatTitle = (content: any) => String(content || 'New Chat')
    .replace(/\[File\]\s*\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'New Chat';

const toOptionalNumber = (value: any) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const upsertGeneratedMedia = async (client: any, {
    userId,
    chatId,
    messageId,
    media,
    fallbackPrompt = '',
    fallbackProvider = null
}: any) => {
    if (!media || !['image', 'video', 'audio'].includes(media.type) || !isValidUUID(messageId)) return null;
    const generationId = isValidUUID(media.generationId) ? media.generationId : messageId;
    const prompt = String(media.prompt || fallbackPrompt || 'Generated media');
    const provider = String(media.provider || fallbackProvider || 'unknown');

    if (media.type === 'image') {
        if (!media.url) return null;
        const result = await client.query(
            `INSERT INTO image_generations
                (id, user_id, chat_id, message_id, prompt, image_url, provider, width, height, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
             ON CONFLICT (message_id) WHERE message_id IS NOT NULL DO UPDATE SET
                 prompt = EXCLUDED.prompt,
                 image_url = EXCLUDED.image_url,
                 provider = EXCLUDED.provider,
                 width = EXCLUDED.width,
                 height = EXCLUDED.height
             RETURNING id`,
            [
                generationId,
                userId,
                chatId,
                messageId,
                prompt,
                String(media.url),
                provider,
                toOptionalNumber(media.width),
                toOptionalNumber(media.height)
            ]
        );
        return result.rows[0]?.id || generationId;
    }

    if (media.type === 'audio') {
        if (!media.url) return null;
        const result = await client.query(
            `INSERT INTO audio_generations
                (id, user_id, chat_id, message_id, prompt, title, genre, audio_url, cover_url,
                 duration, provider, status, audio_type, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
             ON CONFLICT (id) DO UPDATE SET
                 chat_id = EXCLUDED.chat_id,
                 message_id = EXCLUDED.message_id,
                 prompt = EXCLUDED.prompt,
                 title = COALESCE(EXCLUDED.title, audio_generations.title),
                 genre = COALESCE(EXCLUDED.genre, audio_generations.genre),
                 audio_url = EXCLUDED.audio_url,
                 cover_url = COALESCE(EXCLUDED.cover_url, audio_generations.cover_url),
                 duration = COALESCE(EXCLUDED.duration, audio_generations.duration),
                 provider = COALESCE(EXCLUDED.provider, audio_generations.provider),
                 status = EXCLUDED.status,
                 audio_type = COALESCE(EXCLUDED.audio_type, audio_generations.audio_type)
             RETURNING id`,
            [
                generationId,
                userId,
                chatId,
                messageId,
                prompt,
                media.title ? String(media.title) : null,
                media.genre ? String(media.genre) : null,
                String(media.url),
                media.coverUrl ? String(media.coverUrl) : null,
                media.duration ? String(media.duration) : null,
                provider,
                String(media.status || 'completed'),
                String(media.audioType || 'music')
            ]
        );
        return result.rows[0]?.id || generationId;
    }

    const result = await client.query(
        `INSERT INTO video_generations
            (id, user_id, chat_id, message_id, prompt, provider, video_url, duration, width, height,
             status, job_id, quality, aspect_ratio, thumbnail_url, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
         ON CONFLICT (message_id) WHERE message_id IS NOT NULL DO UPDATE SET
             prompt = EXCLUDED.prompt,
             provider = EXCLUDED.provider,
             video_url = COALESCE(EXCLUDED.video_url, video_generations.video_url),
             duration = EXCLUDED.duration,
             width = EXCLUDED.width,
             height = EXCLUDED.height,
             status = EXCLUDED.status,
             job_id = COALESCE(EXCLUDED.job_id, video_generations.job_id),
             quality = EXCLUDED.quality,
             aspect_ratio = EXCLUDED.aspect_ratio,
             thumbnail_url = COALESCE(EXCLUDED.thumbnail_url, video_generations.thumbnail_url)
         RETURNING id`,
        [
            generationId,
            userId,
            chatId,
            messageId,
            prompt,
            provider,
            media.url ? String(media.url) : null,
            toOptionalNumber(media.duration),
            toOptionalNumber(media.width),
            toOptionalNumber(media.height),
            String(media.status || (media.url ? 'completed' : 'processing')),
            media.jobId ? String(media.jobId) : null,
            media.quality ? String(media.quality) : null,
            media.aspectRatio ? String(media.aspectRatio) : null,
            media.thumbnailUrl ? String(media.thumbnailUrl) : null
        ]
    );
    return result.rows[0]?.id || generationId;
};

const parseMessageMetadata = (metadata: any) => {
    if (!metadata) return {};
    if (typeof metadata === 'object' && !Array.isArray(metadata)) return metadata;
    if (typeof metadata !== 'string') return {};
    try {
        const parsed = JSON.parse(metadata);
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
};

const compactMessageMetadata = (metadata: any) => {
    const parsed = parseMessageMetadata(metadata);
    if (!parsed.media || typeof parsed.media !== 'object') return parsed;
    const {
        url,
        image_url,
        imageUrl,
        video_url,
        videoUrl,
        audio_url,
        audioUrl,
        ...mediaDescriptor
    } = parsed.media;
    return { ...parsed, media: mediaDescriptor };
};

const persistChatExchange = async ({
    userId,
    chatId,
    userMessageId,
    assistantMessageId,
    userContent,
    assistantContent,
    submittedAt,
    provider,
    mode,
    media
}: any) => {
    await prepareChatSchema();
    const safeUserMessageId = isValidUUID(userMessageId) ? userMessageId : randomUUID();
    const safeAssistantMessageId = isValidUUID(assistantMessageId) ? assistantMessageId : randomUUID();
    const parsedSubmittedAt = submittedAt ? new Date(submittedAt) : new Date();
    const userCreatedAt = Number.isNaN(parsedSubmittedAt.getTime()) ? new Date() : parsedSubmittedAt;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const chatResult = await client.query(
            `INSERT INTO chats (id, user_id, title, created_at, updated_at)
             VALUES ($1, $2, $3, NOW(), NOW())
             ON CONFLICT (id) DO UPDATE SET
                 title = CASE
                     WHEN chats.title IS NULL OR chats.title IN ('New Chat', 'New chat')
                         THEN EXCLUDED.title
                     ELSE chats.title
                 END,
                 updated_at = NOW()
             WHERE chats.user_id = EXCLUDED.user_id
             RETURNING id`,
            [chatId, userId, getChatTitle(userContent)]
        );
        if (chatResult.rowCount !== 1) {
            const ownershipError: any = new Error('Chat does not belong to the authenticated user');
            ownershipError.code = 'CHAT_OWNERSHIP_MISMATCH';
            throw ownershipError;
        }

        const messageQuery = `
            INSERT INTO chat_messages
                (id, chat_id, user_id, role, content, model, tokens_used, metadata, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8)
            ON CONFLICT (id) DO UPDATE SET
                user_id = EXCLUDED.user_id,
                role = EXCLUDED.role,
                content = EXCLUDED.content,
                model = EXCLUDED.model,
                metadata = EXCLUDED.metadata
            WHERE chat_messages.chat_id = EXCLUDED.chat_id
              AND (chat_messages.user_id = EXCLUDED.user_id OR chat_messages.user_id IS NULL)
            RETURNING id
        `;
        const userResult = await client.query(messageQuery, [
            safeUserMessageId,
            chatId,
            userId,
            'user',
            String(userContent || ''),
            null,
            JSON.stringify({ source: 'chat', mode }),
            userCreatedAt
        ]);
        const assistantMetadata = compactMessageMetadata({
            source: 'chat',
            mode,
            provider,
            ...(media ? { media: { ...media, generationId: safeAssistantMessageId } } : {})
        });
        const assistantResult = await client.query(messageQuery, [
            safeAssistantMessageId,
            chatId,
            userId,
            'assistant',
            String(assistantContent || ''),
            provider || null,
            JSON.stringify(assistantMetadata),
            new Date()
        ]);
        if (userResult.rowCount !== 1 || assistantResult.rowCount !== 1) {
            throw new Error('A message ID is already assigned to another chat');
        }
        if (media) {
            await upsertGeneratedMedia(client, {
                userId,
                chatId,
                messageId: safeAssistantMessageId,
                media: { ...media, generationId: safeAssistantMessageId },
                fallbackPrompt: userContent,
                fallbackProvider: provider
            });
        }

        await client.query('COMMIT');
        return { userMessageId: safeUserMessageId, assistantMessageId: safeAssistantMessageId };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

const performSaveChat = async (userId: any, id: any, title: any, messages: any, projectId: any, replaceMessages = false) => {
    const safeChatId = isValidUUID(id) ? id : randomUUID();
    let finalProjectId = projectId === undefined ? null : projectId;
    if (finalProjectId && !isValidUUID(finalProjectId)) {
        finalProjectId = null;
    }
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const qChat = `
            INSERT INTO chats (id, user_id, title, project_id, created_at, updated_at)
            VALUES ($1, $2, $3, $4, NOW(), NOW())
            ON CONFLICT (id) DO UPDATE SET
                title = EXCLUDED.title,
                updated_at = NOW(),
                project_id = COALESCE(EXCLUDED.project_id, chats.project_id)
            WHERE chats.user_id = EXCLUDED.user_id
            RETURNING id
        `;
        const chatResult = await client.query(qChat, [safeChatId, userId, String(title || 'New Chat').slice(0, 255), finalProjectId]);
        if (chatResult.rowCount !== 1) {
            const ownershipError: any = new Error('Chat does not belong to the authenticated user');
            ownershipError.code = 'CHAT_OWNERSHIP_MISMATCH';
            throw ownershipError;
        }

        if (Array.isArray(messages)) {
            const qMsg = `
                INSERT INTO chat_messages (id, chat_id, user_id, role, content, model, tokens_used, metadata, created_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, NOW()))
                ON CONFLICT (id) DO UPDATE SET
                    user_id = EXCLUDED.user_id,
                    role = EXCLUDED.role,
                    content = EXCLUDED.content,
                    model = EXCLUDED.model,
                    tokens_used = EXCLUDED.tokens_used,
                    metadata = EXCLUDED.metadata
                WHERE chat_messages.chat_id = EXCLUDED.chat_id
                  AND (chat_messages.user_id = EXCLUDED.user_id OR chat_messages.user_id IS NULL)
                RETURNING id
            `;
            const normalizedMessages = messages
                .map((msg) => ({
                    ...msg,
                    id: isValidUUID(msg.id) ? msg.id : randomUUID(),
                    role: ['system', 'user', 'assistant', 'tool'].includes(msg.role) ? msg.role : 'user',
                    content: msg.content || msg.text || '',
                    metadata: parseMessageMetadata(msg.metadata)
                }))
                .filter((msg, index, list) => {
                    const prev = list[index - 1];
                    return !(prev && prev.role === msg.role && prev.content === msg.content);
                });
            const savedMessageIds: any[] = [];
            let lastUserContent = '';

            for (const msg of normalizedMessages) {
                const msgId = isValidUUID(msg.id) ? msg.id : randomUUID();
                const tokensUsed = parseInt(msg.tokens_used) || 0;
                savedMessageIds.push(msgId);
                
                const messageResult = await client.query(qMsg, [
                    msgId,
                    safeChatId,
                    userId,
                    msg.role,
                    msg.content,
                    msg.model || null,
                    tokensUsed >= 0 ? tokensUsed : 0,
                    JSON.stringify(compactMessageMetadata(msg.metadata)),
                    msg.created_at ? new Date(msg.created_at) : null
                ]);
                if (messageResult.rowCount !== 1) {
                    throw new Error('A message ID is already assigned to another chat');
                }
                if (msg.role === 'user') lastUserContent = msg.content;
                if (msg.role === 'assistant' && msg.metadata?.media) {
                    await upsertGeneratedMedia(client, {
                        userId,
                        chatId: safeChatId,
                        messageId: msgId,
                        media: msg.metadata.media,
                        fallbackPrompt: msg.metadata.media.prompt || lastUserContent,
                        fallbackProvider: msg.model
                    });
                }
            }

            // Autosaves are additive by default. Deleting rows omitted by an
            // older in-flight snapshot is what caused assistant replies to
            // disappear after refresh. Full replacement must be explicit.
            if (replaceMessages && savedMessageIds.length > 0) {
                await client.query(
                    'DELETE FROM chat_messages WHERE chat_id = $1 AND user_id = $2 AND id <> ALL($3::uuid[])',
                    [safeChatId, userId, savedMessageIds]
                );
            } else if (replaceMessages && savedMessageIds.length === 0) {
                await client.query('DELETE FROM chat_messages WHERE chat_id = $1 AND user_id = $2', [safeChatId, userId]);
            }
        }
        await client.query('COMMIT');
        return safeChatId;
    } catch (e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
};

export const saveChat = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { id, title, messages, projectId, replaceMessages = false } = req.body;

        const safeChatId = isValidUUID(id) ? id : randomUUID();
        let finalProjectId = projectId === undefined ? null : projectId;

        try {
            await prepareChatSchema();
            await performSaveChat(userId, safeChatId, title, messages, finalProjectId, replaceMessages === true);
        } catch (initialErr: any) {
            if (initialErr.code === 'CHAT_OWNERSHIP_MISMATCH') throw initialErr;
            console.log('Initial saveChat error, auto-migrating tables and retrying...', initialErr.message);
            await ensureChatSchema(pool);
            await performSaveChat(userId, safeChatId, title, messages, finalProjectId, replaceMessages === true);
        }

        // Background indexing for the last message
        if (messages && messages.length > 0) {
            const lastMsg = messages[messages.length - 1];
            if (lastMsg.content && lastMsg.id) {
                indexMessage(userId, safeChatId, lastMsg.id, lastMsg.content).catch(err => 
                    console.error('Indexing background error:', err.message)
                );
            }
        }

        res.json({ ok: true, id: safeChatId });
    } catch (err: any) {
        console.error('save chat error after retries:', err.message);
        if (err.code === 'CHAT_OWNERSHIP_MISMATCH') {
            return res.status(403).json({ ok: false, error: 'chat_access_denied' });
        }
        res.status(500).json({ ok: false, error: 'chat_save_failed' });
    }
};

export const deleteChat = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const chatId = req.params.id;
        await pool.query('DELETE FROM chats WHERE id=$1 AND user_id=$2', [chatId, userId]);
        res.json({ ok: true });
    } catch (err) {
        console.error('delete chat', err);
        res.status(500).json({ error: 'server_error' });
    }
};

export const updateChat = async (req: any, res: any) => {
    const chatId = req.params.id;
    const userId = req.user.id;
    const { title, projectId } = req.body;

    const executeUpdate = async (pId: any) => {
        const updates: any[] = [];
        const values: any[] = [];
        let queryIndex = 1;

        if (title !== undefined) {
            updates.push(`title = $${queryIndex++}`);
            values.push(title);
        }

        if (pId !== undefined) {
            updates.push(`project_id = $${queryIndex++}`);
            values.push(pId);
        }

        updates.push(`updated_at = NOW()`);

        if (updates.length === 1) { // Only updated_at
            return { nothing: true };
        }

        values.push(chatId);
        values.push(userId);

        const q = `
            UPDATE chats 
            SET ${updates.join(', ')} 
            WHERE id = $${queryIndex++} AND user_id = $${queryIndex++}
            RETURNING *
        `;

        return await pool.query(q, values);
    };

    try {
        const r: any = await executeUpdate(projectId);

        if (r.nothing) {
            return res.json({ ok: true });
        }

        if (r.rowCount === 0) {
            return res.status(404).json({ error: 'Chat not found' });
        }

        const chat = r.rows[0];
        const msgRes = await pool.query(
            'SELECT id, role, content, model, tokens_used, metadata, created_at FROM chat_messages WHERE chat_id = $1 ORDER BY created_at ASC, id ASC',
            [chatId]
        );
        chat.messages = msgRes.rows;
        res.json(chat);
    } catch (err: any) {
        // Auto-fix for missing project_id column
        if (err.code === '42703') { // UndefinedColumn
            try {
                console.log('Auto-migrating chats table from updateChat: adding project_id column...');
                await pool.query('ALTER TABLE chats ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE SET NULL');
                // Retry
                const r: any = await executeUpdate(projectId);
                if (r.rowCount === 0) return res.status(404).json({ error: 'Chat not found' });
                const chat = r.rows[0];
                const msgRes = await pool.query(
                    'SELECT id, role, content, model, tokens_used, metadata, created_at FROM chat_messages WHERE chat_id = $1 ORDER BY created_at ASC, id ASC',
                    [chatId]
                );
                chat.messages = msgRes.rows;
                return res.json(chat);
            } catch (migrationErr) {
                console.error('Failed to auto-migrate chats table in updateChat:', migrationErr);
            }
        }

        if (err.code === '22P02') { // Postgres invalid input syntax for type uuid
            console.warn('Invalid UUID format in updateChat:', req.params.id);
            return res.status(400).json({ error: 'invalid_id_format' });
        }
        console.error('update chat error:', err.message, err.code);
        res.status(500).json({ error: 'server_error', details: err.message });
    }
};

export const clearHistory = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        await pool.query('DELETE FROM chats WHERE user_id=$1', [userId]);
        res.json({ ok: true });
    } catch (err) {
        console.error('clear history', err);
        res.status(500).json({ error: 'server_error' });
    }
};

export const searchConversations = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { query, limit = 10 } = req.query;

        if (!query) return res.status(400).json({ error: 'Query required' });

        const results = await vectorSearchMessages(userId, query, parseInt(limit));
        
        // Enhance results with chat title if possible
        // (Optional performance optimization: join in SQL instead)
        res.json(results);
    } catch (err) {
        console.error('Search error:', err);
        res.status(500).json({ error: 'search_failed' });
    }
};

