import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import dotenv from 'dotenv';
import otpGenerator from 'otp-generator';
import { sendOTPEmail } from '../services/emailService.js';
import otpService from '../services/otpService.js';
import { OAuth2Client } from 'google-auth-library';
import { PRICING_TIERS } from '../config/pricing.js';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config/auth.js';
dotenv.config();

// Constants
const FREE_IMAGE_PERIOD_DAYS = 28;
const WEEKLY_CREDITS = 50;
const INITIAL_CREDITS = 50;
const OTP_EXPIRY_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 60000; // 60 seconds

const normalizeEmail = (email: any) => String(email || '').toLowerCase().trim();

const getClientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

const sanitizeReturnTo = (returnTo: any) => {
    if (typeof returnTo !== 'string') return '/';
    return returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/';
};

const encodeOAuthState = (state: any) => Buffer.from(JSON.stringify(state)).toString('base64url');

const decodeOAuthState = (state: any) => {
    if (!state) return {};
    try {
        return JSON.parse(Buffer.from(String(state), 'base64url').toString('utf8'));
    } catch {
        return {};
    }
};

const generateOTP = () => {
    return otpGenerator.generate(6, { upperCaseAlphabets: false, specialChars: false, lowerCaseAlphabets: false });
};

const sendTokenResponse = (res: any, user: any, extra: Record<string, any> = {}) => {
    const isVerified = Boolean(user.email_verified ?? extra.email_verified ?? extra.emailVerified ?? true);
    const token = jwt.sign(
        { id: user.id, email: user.email, plan: user.plan || user.subscription_tier, role: user.role || 'user', email_verified: isVerified },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN as any }
    );

    res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.sceneity.com' : undefined,
        maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });

    res.json({
        token,
        user: {
            id: user.id,
            email: user.email,
            plan: user.plan || user.subscription_tier,
            name: user.name,
            role: user.role || 'user',
            email_verified: isVerified,
            emailVerified: isVerified,
            ...extra
        }
    });
};

// Helper: Calculate the next Sunday at 05:53 UTC
const getNextRefreshDate = () => {
    const now = new Date();
    const d = new Date(now.getTime());
    const currentDay = d.getUTCDay();
    
    let daysUntilSunday = 7 - currentDay;
    if (currentDay === 0 && (d.getUTCHours() < 5 || (d.getUTCHours() === 5 && d.getUTCMinutes() < 53))) {
        daysUntilSunday = 0; // Today is Sunday but before 05:53 UTC
    } else if (currentDay === 0) {
        daysUntilSunday = 7; // Today is Sunday and past 05:53 UTC
    }
    
    d.setUTCDate(d.getUTCDate() + daysUntilSunday);
    d.setUTCHours(5, 53, 0, 0);
    return d;
};

// Helper: Run weekly credit refresh for a user
const refreshCredits = async (user: any) => {
    let credits = user.credits || 0;
    let freeImages = user.free_images_remaining || 0;
    const now = new Date();
    
    const lastImageReset = user.free_images_reset_at ? new Date(user.free_images_reset_at) : null;
    const daysSinceImageReset = lastImageReset ? Math.floor((now.getTime() - lastImageReset.getTime()) / (1000 * 60 * 60 * 24)) : 999;
    
    let nextCreditReset = user.next_credit_reset_at ? new Date(user.next_credit_reset_at) : new Date(0);

    if (daysSinceImageReset >= FREE_IMAGE_PERIOD_DAYS) {
        freeImages = 1;
    }

    // Check if we've passed the threshold for the weekly reset
    if (now >= nextCreditReset) {
        credits = WEEKLY_CREDITS;
        nextCreditReset = getNextRefreshDate();
        
        await pool.query(
            `UPDATE users SET credits = $1, last_login = NOW(), free_images_remaining = $2,
             free_images_reset_at = CASE
                 WHEN free_images_reset_at IS NULL OR (NOW() - free_images_reset_at) > INTERVAL '28 days'
                 THEN NOW() ELSE free_images_reset_at END,
             next_credit_reset_at = $3
             WHERE id = $4`,
            [credits, freeImages, nextCreditReset.toISOString(), user.id]
        );
    } else {
        await pool.query("UPDATE users SET last_login = NOW() WHERE id = $1", [user.id]);
    }

    return { 
        credits, 
        freeImages, 
        freeImagesResetIn: Math.max(0, FREE_IMAGE_PERIOD_DAYS - daysSinceImageReset),
        nextCreditReset: nextCreditReset.toISOString() 
    };
};

// Helper: Find or create user, and link auth provider
const findOrCreateUser = async (email: any, providerName: any, providerUserId = null, name = null, password = null) => {
    email = normalizeEmail(email);

    let userResult = await pool.query(
        `SELECT id, email, subscription_tier, name, role, credits,
                DATE(last_login) as last_login_date,
                free_images_remaining, free_images_reset_at, email_verified, deleted_at, password_hash, next_credit_reset_at
         FROM users WHERE LOWER(email) = LOWER($1)`,
        [email]
    );

    let user;
    let isNewUser = false;

    if (userResult.rowCount === 0) {
        // Create new user
        let hashedPassword = null;
        if (password) {
            hashedPassword = await bcrypt.hash(password, 10);
        }
        const defaultName = name || email.split('@')[0];
        const insertResult = await pool.query(
            `INSERT INTO users (email, password_hash, subscription_tier, created_at, name, role, credits, free_images_remaining, free_images_reset_at, email_verified, last_login, next_credit_reset_at)
             VALUES ($1, $2, 'free', now(), $3, 'user', $4, 1, now(), true, now(), $5)
             RETURNING id, email, subscription_tier, name, role, credits, free_images_remaining, next_credit_reset_at, email_verified`,
            [email, hashedPassword, defaultName, INITIAL_CREDITS, getNextRefreshDate().toISOString()]
        );
        user = insertResult.rows[0];
        user.plan = user.subscription_tier;
        user.email_verified = true;
        isNewUser = true;
    } else {
        user = userResult.rows[0];

        if (user.deleted_at) {
            throw new Error('account_deactivated');
        }

        user.plan = user.subscription_tier;

        if (password && !user.password_hash) {
            const hashedPassword = await bcrypt.hash(password, 10);

            await pool.query(
                `UPDATE users 
                 SET password_hash = $1, email_verified = true 
                 WHERE id = $2`,
                [hashedPassword, user.id]
            );

            user.password_hash = hashedPassword;
        }

        if (!user.email_verified) {
            await pool.query("UPDATE users SET email_verified = true WHERE id = $1", [user.id]);
            user.email_verified = true;
        }
    }

    // Upsert auth provider safely
    try {
        await pool.query(
            `INSERT INTO user_auth_providers (user_id, provider, provider_user_id)
             VALUES ($1, $2, $3)`,
            [user.id, providerName, providerUserId || email]
        );
    } catch (authErr) {
        // Ignore duplicate insertion or table constraint warnings
    }

    return { user, isNewUser };
};

// ─────────────────────────────────────────────
// CHECK EMAIL
// ─────────────────────────────────────────────
export const checkEmail = async (req: any, res: any) => {
  try {
    const email = normalizeEmail(req.body.email);
    if (!email) return res.status(400).json({ error: "Email required" });

    const result = await pool.query(
      `SELECT id, name, password_hash, email_verified 
       FROM users 
       WHERE LOWER(email) = LOWER($1) AND deleted_at IS NULL`,
      [email]
    );

    if (result.rowCount === 0) {
      return res.json({ exists: false, hasPassword: false, name: null });
    }

    res.json({
      exists: true,
      hasPassword: !!result.rows[0].password_hash,
      email_verified: !!result.rows[0].email_verified,
      emailVerified: !!result.rows[0].email_verified,
      name: result.rows[0].name || null
    });
  } catch (err) {
    console.error("checkEmail error:", err);
    res.status(500).json({ error: "server_error" });
  }
};

// ─────────────────────────────────────────────
// DIRECT LOGIN (Password only)
// ─────────────────────────────────────────────
export const login = async (req: any, res: any) => {
    try {
        const email = normalizeEmail(req.body.email);
        const { password } = req.body;
        if (!email || !password) return res.status(400).json({ error: "Email and password required" });

        const userExists = await pool.query("SELECT * FROM users WHERE LOWER(email) = LOWER($1)", [email]);
        if (userExists.rowCount === 0) return res.status(404).json({ error: "User not found" });

        const user = userExists.rows[0];
        if (user.deleted_at) return res.status(403).json({ error: "Account deactivated" });
        if (!user.password_hash) return res.status(400).json({ error: "Please login with Google or reset password." });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(401).json({ error: "Invalid password" });

        const refreshData = await refreshCredits(user);
        sendTokenResponse(res, user, refreshData);
    } catch (err) {
        console.error('login error:', err);
        res.status(500).json({ error: "server_error" });
    }
};

// ─────────────────────────────────────────────
// SEND OTP (for both login and registration)
// ─────────────────────────────────────────────
export const sendOTP = async (req: any, res: any) => {
    try {
        const email = normalizeEmail(req.body.email);
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: "Valid email required" });
        }

        // Generate 6-digit numeric OTP
        const otp = otpService.generate6DigitOTP();

        // Hash OTP and store in Redis with resend cooldown
        const storeResult = await otpService.storeOTPInRedis(email, otp);

        if (storeResult.inCooldown) {
            return res.status(429).json({
                error: storeResult.error,
                message: storeResult.message,
                retryAfterSeconds: storeResult.retryAfterSeconds
            });
        }

        const userExists = await pool.query("SELECT id FROM users WHERE LOWER(email) = LOWER($1)", [email]);
        const context = (userExists.rowCount ?? 0) > 0 ? 'login' : 'registration';

        try {
            await sendOTPEmail(email, otp, context);
        } catch (mailErr: any) {
            console.error('sendOTPEmail failed:', {
                message: mailErr.message,
                code: mailErr.code,
                responseCode: mailErr.responseCode,
                response: mailErr.response,
                command: mailErr.command
            });
            return res.status(502).json({ error: "email_delivery_failed", message: "Failed to send verification email. Please try again shortly." });
        }

        res.json({
            success: true,
            message: "Verification code sent to your email",
            isNewUser: userExists.rowCount === 0,
            cooldownSeconds: storeResult.cooldownSeconds || 60
        });
    } catch (err) {
        console.error('sendOTP error:', err);
        res.status(500).json({ error: "server_error" });
    }
};

// ─────────────────────────────────────────────
// VERIFY OTP (handles both login and registration)
// ─────────────────────────────────────────────
export const verifyOTP = async (req: any, res: any) => {
    try {
        const email = normalizeEmail(req.body.email);
        const { otp, password, name } = req.body;
        const cleanOtp = String(otp || '').trim();

        if (!email || !cleanOtp) {
            return res.status(400).json({ error: "Email and code required", message: "Email and code required" });
        }

        // Verify OTP against Redis (hashed comparison & max attempts check)
        const verification = await otpService.verifyOTPInRedis(email, cleanOtp);

        if (!verification.valid) {
            return res.status(400).json({
                error: verification.error,
                message: verification.error
            });
        }

        // Find or create user and set email_verified in PostgreSQL
        const { user, isNewUser } = await (findOrCreateUser as any)(email, 'email', email, name, password);

        // Refresh credits for existing users
        let creditInfo = { credits: user.credits || INITIAL_CREDITS, freeImages: user.free_images_remaining || 1 };
        if (!isNewUser) {
            try {
                creditInfo = await refreshCredits(user);
            } catch (refErr: any) {
                console.warn('refreshCredits warning:', refErr.message);
            }
        }

        return sendTokenResponse(res, user, {
            credits: creditInfo.credits,
            freeImages: creditInfo.freeImages,
            email_verified: true,
            emailVerified: true,
            isNewUser
        });
    } catch (err: any) {
        if (err.message === 'account_deactivated') {
            return res.status(403).json({ error: "account_deactivated", message: "This account has been deactivated." });
        }
        console.error('verifyOTP internal error:', err);
        res.status(500).json({ error: "server_error", message: err.message || "An error occurred during verification." });
    }
};

// ─────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────
export const logout = (req: any, res: any) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        domain: process.env.NODE_ENV === 'production' ? '.sceneity.com' : undefined,
    });
    res.json({ success: true, message: 'Logged out successfully' });
};

// ─────────────────────────────────────────────
// UPDATE PROFILE
// ─────────────────────────────────────────────
export const updateProfile = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { name } = req.body;

        const result = await pool.query(
            "UPDATE users SET name = $1 WHERE id = $2 RETURNING id, email, subscription_tier, name, role, email_verified",
            [name, userId]
        );

        if (result.rowCount === 0) return res.status(404).json({ error: "User not found" });

        const user = result.rows[0];
        user.plan = user.subscription_tier;

        const creditsResult = await pool.query("SELECT credits FROM users WHERE id = $1", [userId]);
        const credits = creditsResult.rows[0]?.credits || 0;

        res.json({
            user: {
                id: user.id,
                email: user.email,
                plan: user.plan,
                name: user.name,
                role: user.role || 'user',
                credits,
                email_verified: user.email_verified ?? true,
                emailVerified: user.email_verified ?? true
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
};

// ─────────────────────────────────────────────
// GOOGLE OAUTH: Redirect to Google
// ─────────────────────────────────────────────
export const googleAuth = async (req: any, res: any) => {
    const clientUrl = getClientUrl();
    try {
        const callbackUrl = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:8000/api/auth/google/callback';
        const returnTo = sanitizeReturnTo(req.query.returnTo);

        const client = new OAuth2Client(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            callbackUrl
        );

        const url = client.generateAuthUrl({
            access_type: 'offline',
            scope: ['profile', 'email'],
            prompt: 'select_account',
            redirect_uri: callbackUrl,
            state: encodeOAuthState({ returnTo })
        });

        res.redirect(url);
    } catch (err) {
        console.error('Google Auth Error:', err);
        res.redirect(`${clientUrl}/auth?error=google_init_failed`);
    }
};

// ─────────────────────────────────────────────
// GOOGLE OAUTH: Handle callback
// ─────────────────────────────────────────────
export const googleCallback = async (req: any, res: any) => {
    const clientUrl = getClientUrl();
    const { code, state } = req.query;
    const { returnTo: stateReturnTo = '/' } = decodeOAuthState(state);
    const returnTo = sanitizeReturnTo(stateReturnTo);
    const authRedirect = (params: any) => {
        const search = new URLSearchParams({ ...params, returnTo });
        return `${clientUrl}/auth?${search.toString()}`;
    };

    if (!code) {
        return res.redirect(authRedirect({ error: 'no_code' }));
    }

    const callbackUrl = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:8000/api/auth/google/callback';

    const client = new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        callbackUrl
    );

    try {
        const { tokens } = await client.getToken(code);
        client.setCredentials(tokens);

        const ticket: any = await client.verifyIdToken({
            idToken: tokens.id_token || '',
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload() || {};
        const { email, name, sub: googleId, picture } = payload;

        if (!email) {
            return res.redirect(authRedirect({ error: 'email_not_provided' }));
        }

        // Find or create user and link Google provider
        let result;
        try {
            result = await findOrCreateUser(email, 'google', googleId, name);
        } catch (err: any) {
            if (err.message === 'account_deactivated') {
                return res.redirect(authRedirect({ error: 'account_deactivated' }));
            }
            throw err;
        }

        const { user, isNewUser } = result;

        // Ensure email_verified is marked true in Postgres & on user during Google login
        if (!user.email_verified) {
            await pool.query("UPDATE users SET email_verified = true WHERE id = $1", [user.id]);
            user.email_verified = true;
        }

        // Update name from Google profile if it's a new user or name is missing
        if (isNewUser || !user.name || user.name === email.split('@')[0]) {
            if (name) {
                await pool.query("UPDATE users SET name = $1 WHERE id = $2", [name, user.id]);
                user.name = name;
            }
        }

        // Refresh credits for existing users
        if (!isNewUser) {
            await refreshCredits(user);
        }

        // Generate JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, plan: user.plan || user.subscription_tier, role: user.role || 'user', email_verified: true },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN as any }
        );

        // Set HttpOnly cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            domain: process.env.NODE_ENV === 'production' ? '.sceneity.com' : undefined,
            maxAge: 30 * 24 * 60 * 60 * 1000
        });

        // Redirect to client
        res.redirect(authRedirect({ google: 'success' }));

    } catch (err) {
        console.error('Google Callback Error:', err);
        res.redirect(authRedirect({ error: 'google_callback_failed' }));
    }
};

// ─────────────────────────────────────────────
// GOOGLE OAUTH: Handle Mobile ID Token
// ─────────────────────────────────────────────
export const googleToken = async (req: any, res: any) => {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'idToken is required' });

    try {
        const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
        const ticket: any = await client.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload() || {};
        const { email, name, sub: googleId } = payload;

        if (!email) {
            return res.status(400).json({ error: 'email_not_provided' });
        }

        let result;
        try {
            result = await findOrCreateUser(email, 'google', googleId, name);
        } catch (err: any) {
            if (err.message === 'account_deactivated') {
                return res.status(403).json({ error: 'account_deactivated' });
            }
            throw err;
        }

        const { user, isNewUser } = result;

        if (!user.email_verified) {
            await pool.query("UPDATE users SET email_verified = true WHERE id = $1", [user.id]);
            user.email_verified = true;
        }

        if (isNewUser || !user.name || user.name === email.split('@')[0]) {
            if (name) {
                await pool.query("UPDATE users SET name = $1 WHERE id = $2", [name, user.id]);
                user.name = name;
            }
        }

        let creditInfo = { credits: user.credits || INITIAL_CREDITS, freeImages: user.free_images_remaining || 1 };
        if (!isNewUser) {
            creditInfo = await refreshCredits(user);
        }

        return sendTokenResponse(res, user, {
            credits: creditInfo.credits,
            freeImages: creditInfo.freeImages,
            email_verified: true,
            emailVerified: true,
            isNewUser
        });

    } catch (err) {
        console.error('Google Token Error:', err);
        res.status(401).json({ error: 'invalid_token', message: 'Failed to authenticate with Google' });
    }
};

// ─────────────────────────────────────────────
// ADMIN: Update user plan
// ─────────────────────────────────────────────
export const updateUserPlan = async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { plan } = req.body;

        const tiers = PRICING_TIERS as Record<string, any>;
        if (!plan || !tiers[plan.toUpperCase()]) {
            return res.status(400).json({ error: "Invalid plan tier" });
        }

        const tier = tiers[plan.toUpperCase()];
        const credits = tier.credits || tier.monthlyCredits || tier.dailyCredits || 0;

        const result = await pool.query(
            `UPDATE users 
             SET subscription_tier = $1, credits = $2 
             WHERE id = $3 
             RETURNING id, email, name, subscription_tier as plan, credits, role`,
            [plan.toLowerCase(), credits, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({
            success: true,
            message: `User plan updated to ${plan} and credits reset to ${credits}`,
            user: result.rows[0]
        });
    } catch (err) {
        console.error('Update Plan Error:', err);
        res.status(500).json({ error: "server_error" });
    }
};
