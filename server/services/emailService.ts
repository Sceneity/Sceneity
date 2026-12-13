import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { Resend } from "resend";
dotenv.config();

const IS_PRODUCTION = process.env.NODE_ENV === "production";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.resend.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = String(process.env.SMTP_SECURE || "true") === "true";
const SMTP_USER = process.env.SMTP_USER || "resend";
const SMTP_PASS = process.env.SMTP_PASS || process.env.RESEND_API_KEY;
const RESEND_API_KEY =
  process.env.RESEND_API_KEY ||
  (SMTP_HOST === "smtp.resend.com" ? SMTP_PASS : "");
const EMAIL_PROVIDER = (process.env.EMAIL_PROVIDER || "resend").toLowerCase();

const APP_NAME = process.env.APP_NAME || "Sceneity";
const APP_LOGO_URL = process.env.APP_LOGO_URL || "";
const SENDER_EMAIL = process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM || "noreply@intellstudio.com";

if (!RESEND_API_KEY && !SMTP_PASS && IS_PRODUCTION) {
  throw new Error("RESEND_API_KEY, SMTP_PASS, or both are required in production");
}

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;
const shouldUseResendApi = EMAIL_PROVIDER !== "smtp" && resend;

if (SMTP_PASS && !shouldUseResendApi) {
  transporter
    .verify()
    .then(() => console.log("SMTP verified"))
    .catch((err: any) => console.error("SMTP verify failed:", err.message));
}

const escapeHtml = (value: any) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const renderBrandHeader = () => {
  const safeAppName = escapeHtml(APP_NAME);

  if (APP_LOGO_URL) {
    return `
      <div style="text-align:center;margin-bottom:28px;">
        <img src="${escapeHtml(APP_LOGO_URL)}" alt="${safeAppName}" style="height:56px;max-width:180px;object-fit:contain;display:inline-block;" />
        <h2 style="margin:14px 0 0;color:#111827;font-size:20px;font-weight:700;">${safeAppName}</h2>
      </div>
    `;
  }

  return `
    <div style="text-align:center;margin-bottom:28px;">
      <h2 style="margin:0;color:#111827;font-size:24px;font-weight:700;">${safeAppName}</h2>
    </div>
  `;
};

export const sendOTPEmail = async (email: any, otp: any, context = "registration") => {
  try {
    if (!RESEND_API_KEY && !SMTP_PASS) {
      console.log(`DEV OTP for ${email}: ${otp}`);
      return true;
    }

    const config = {
      registration: {
        subject: `Welcome! Your Verification Code - ${APP_NAME}`,
        title: "Verify your email to sign up",
        message: "Enter this code to complete your sign up.",
      },
      login: {
        subject: `Your Login Code - ${APP_NAME}`,
        title: "Log in to your account",
        message: "Enter this code to log in to your account.",
      },
      reset: {
        subject: `Password Reset Code - ${APP_NAME}`,
        title: "Reset your password",
        message: "Enter this code to reset your password.",
      },
    };

    const data = (config as Record<string, any>)[context] || config.registration;
    const safeOtp = escapeHtml(otp);
    const expiryMinutes = Math.max(1, Math.round((parseInt(process.env.OTP_EXPIRES_SECONDS || '600', 10) || 600) / 60));

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:30px;color:#111827;">
        ${renderBrandHeader()}
        <h1 style="text-align:center;margin:0 0 14px;font-size:26px;line-height:1.25;">${escapeHtml(data.title)}</h1>
        <p style="text-align:center;color:#555;margin:0 0 25px;font-size:15px;line-height:1.5;">${escapeHtml(data.message)}</p>

        <div style="background:#f4f4f5;border-radius:12px;padding:22px;text-align:center;margin:25px 0;">
          <span style="font-size:34px;font-weight:700;letter-spacing:8px;color:#111827;">${safeOtp}</span>
        </div>

        <p style="text-align:center;color:#888;font-size:13px;line-height:1.5;margin:0;">
          This code will expire in ${expiryMinutes} minutes.<br/>
          If you didn't request this, ignore this email.
        </p>
      </div>
    `;

    const text = `${data.title}

${data.message}

Verification code: ${otp}

This code will expire in ${expiryMinutes} minutes.
If you didn't request this, ignore this email.`;

    const mail = {
      from: `${APP_NAME} <${SENDER_EMAIL}>`,
      to: email,
      subject: data.subject,
      html,
      text,
    };

    if (shouldUseResendApi) {
      const { data: sentEmail, error } = await resend.emails.send(mail);
      if (error) {
        const resendError: any = new Error(error.message || "Resend email delivery failed");
        resendError.code = error.name;
        resendError.responseCode = error.statusCode;
        resendError.response = error;
        throw resendError;
      }

      console.log("OTP email sent via Resend:", sentEmail?.id);
      return true;
    }

    const info = await transporter.sendMail(mail);

    console.log("OTP email sent:", info.messageId);
    return true;
  } catch (err: any) {
    console.error("Email send error:", {
      message: err.message,
      code: err.code,
      responseCode: err.responseCode,
      response: err.response,
      command: err.command,
    });

    if (!IS_PRODUCTION) {
      console.log(`DEV FALLBACK OTP for ${email}: ${otp}`);
      return true;
    }

    err.message = err.message || "Failed to send verification email";
    throw err;
  }
};
