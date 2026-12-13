import crypto from 'crypto';
import bcrypt from 'bcrypt';
import redis from '../config/redis.js';
import pool from '../config/db.js';

// Configuration from environment with defaults
const getOTPConfig = () => ({
    expiresSeconds: parseInt(process.env.OTP_EXPIRES_SECONDS || '600', 10) || 600, // 10 minutes
    cooldownSeconds: parseInt(process.env.OTP_RESEND_COOLDOWN_SECONDS || '60', 10) || 60, // 60 seconds
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS || '5', 10) || 5, // 5 attempts
    secret: process.env.JWT_SECRET || 'otp_salt_secret'
});

// Helper: Normalize email
const normalizeEmail = (email: any) => String(email || '').toLowerCase().trim();

// Helper: Hash OTP using SHA-256 (Never store plaintext)
export const hashOTP = (otp: any, secret: any) => {
    return crypto
        .createHash('sha256')
        .update(`${otp}:${secret}`)
        .digest('hex');
};

// Helper: Generate a cryptographically strong 6-digit numeric OTP
export const generate6DigitOTP = () => {
    const randomBuffer = crypto.randomBytes(4);
    const randomNumber = randomBuffer.readUInt32BE(0);
    const otpNumber = (randomNumber % 900000) + 100000;
    return otpNumber.toString();
};

/**
 * Store generated OTP in Redis with expiry & resend cooldown
 */
export const storeOTPInRedis = async (email: any, otp: any) => {
    const normalized = normalizeEmail(email);
    const { expiresSeconds, cooldownSeconds, secret } = getOTPConfig();
    const otpHash = hashOTP(otp, secret);

    const otpKey = `otp:${normalized}`;
    const cooldownKey = `otp_cooldown:${normalized}`;

    try {
        // Check resend cooldown
        const cooldownActive = await redis.get(cooldownKey);
        if (cooldownActive) {
            const remainingTtl = await redis.ttl(cooldownKey);
            const retryAfterSeconds = remainingTtl > 0 ? remainingTtl : cooldownSeconds;
            return {
                inCooldown: true,
                retryAfterSeconds,
                error: 'otp_resend_cooldown',
                message: `Please wait ${retryAfterSeconds} seconds before requesting another code.`
            };
        }

        // Save hashed OTP & reset attempt count in Redis
        const otpData = JSON.stringify({ hash: otpHash, attempts: 0 });
        await redis.set(otpKey, otpData, 'EX', expiresSeconds);

        // Set resend cooldown key
        await redis.set(cooldownKey, '1', 'EX', cooldownSeconds);

        return { inCooldown: false, success: true, expiresSeconds, cooldownSeconds };
    } catch (err: any) {
        console.warn('[OTP Service] Redis unavailable, falling back to DB storage:', err.message);

        // Fallback to PostgreSQL email_otps table if Redis is down
        const expiresAt = new Date(Date.now() + expiresSeconds * 1000);
        await pool.query(
            "UPDATE email_otps SET used = true WHERE email = $1 AND used = false",
            [normalized]
        );
        await pool.query(
            `INSERT INTO email_otps (email, otp_hash, expires_at) VALUES ($1, $2, $3)`,
            [normalized, otpHash, expiresAt]
        );

        return { inCooldown: false, success: true, fallback: true, expiresSeconds, cooldownSeconds };
    }
};

/**
 * Verify OTP against Redis with max attempt tracking
 */
export const verifyOTPInRedis = async (email: any, candidateOtp: any) => {
    const normalized = normalizeEmail(email);
    const { maxAttempts, secret } = getOTPConfig();
    const candidateHash = hashOTP(candidateOtp, secret);

    const otpKey = `otp:${normalized}`;
    const cooldownKey = `otp_cooldown:${normalized}`;

    try {
        const rawData = await redis.get(otpKey);

        if (!rawData) {
            // Check DB fallback
            return await verifyOTPInDatabase(normalized, candidateHash, maxAttempts);
        }

        const data = JSON.parse(rawData);
        const currentAttempts = Number(data.attempts || 0);

        // Check if maximum attempts reached
        if (currentAttempts >= maxAttempts) {
            await redis.del(otpKey);
            return {
                valid: false,
                error: 'Too many failed attempts. Please request a new code.'
            };
        }

        // Compare hashes
        if (data.hash === candidateHash) {
            // Valid OTP -> remove key so it cannot be reused
            await redis.del(otpKey);
            await redis.del(cooldownKey);
            return { valid: true };
        }

        // Invalid OTP -> increment attempt count in Redis
        const updatedAttempts = currentAttempts + 1;
        const remainingAttempts = maxAttempts - updatedAttempts;

        if (remainingAttempts <= 0) {
            await redis.del(otpKey);
            return {
                valid: false,
                error: 'Too many failed attempts. Please request a new code.'
            };
        }

        // Get remaining TTL to preserve original expiry
        const ttl = await redis.ttl(otpKey);
        if (ttl > 0) {
            const updatedData = JSON.stringify({ hash: data.hash, attempts: updatedAttempts });
            await redis.set(otpKey, updatedData, 'EX', ttl);
        }

        return {
            valid: false,
            error: `Invalid code. ${remainingAttempts} attempt${remainingAttempts > 1 ? 's' : ''} remaining.`
        };
    } catch (err: any) {
        console.warn('[OTP Service] Redis error during verify, falling back to DB:', err.message);
        return await verifyOTPInDatabase(normalized, candidateHash, maxAttempts);
    }
};

/**
 * Database fallback verification for PostgreSQL
 */
const verifyOTPInDatabase = async (email: any, candidateHash: any, maxAttempts: any) => {
    const otpResult = await pool.query(
        `SELECT id, otp_hash, expires_at, attempts FROM email_otps 
         WHERE email = $1 AND used = false AND expires_at > NOW()
         ORDER BY created_at DESC LIMIT 1`,
        [email]
    );

    if (otpResult.rowCount === 0) {
        return { valid: false, error: 'Code expired or not found. Please request a new one.' };
    }

    const otpRecord = otpResult.rows[0];
    const currentAttempts = Number(otpRecord.attempts || 0);

    if (currentAttempts >= maxAttempts) {
        await pool.query("UPDATE email_otps SET used = true WHERE id = $1", [otpRecord.id]);
        return { valid: false, error: 'Too many failed attempts. Please request a new code.' };
    }

    let isMatch = (otpRecord.otp_hash === candidateHash);
    if (!isMatch && otpRecord.otp_hash && otpRecord.otp_hash.startsWith('$2')) {
        try {
            isMatch = await bcrypt.compare(candidateHash, otpRecord.otp_hash);
        } catch {
            isMatch = false;
        }
    }

    if (isMatch) {
        await pool.query("UPDATE email_otps SET used = true WHERE id = $1", [otpRecord.id]);
        return { valid: true };
    }

    const updatedAttempts = currentAttempts + 1;
    await pool.query("UPDATE email_otps SET attempts = $1 WHERE id = $2", [updatedAttempts, otpRecord.id]);

    const remainingAttempts = maxAttempts - updatedAttempts;
    if (remainingAttempts <= 0) {
        await pool.query("UPDATE email_otps SET used = true WHERE id = $1", [otpRecord.id]);
        return { valid: false, error: 'Too many failed attempts. Please request a new code.' };
    }

    return {
        valid: false,
        error: `Invalid code. ${remainingAttempts} attempt${remainingAttempts > 1 ? 's' : ''} remaining.`
    };
};

export default {
    generate6DigitOTP,
    hashOTP,
    storeOTPInRedis,
    verifyOTPInRedis
};
