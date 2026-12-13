import 'dotenv/config';

process.on('unhandledRejection', (reason, promise) => {
    console.warn('⚠️ [Server] Unhandled Rejection at:', promise, 'reason:', reason);
});
process.on('uncaughtException', (err) => {
    console.error('❌ [Server] Uncaught Exception:', err);
});

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import cors from 'cors';
import compression from 'compression';

import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';

import authRoutes from './routes/authroutes.js';
import chatRoutes from './routes/chatroutes.js';
import billingRoutes from './routes/billingroutes.js';
import uploadRoutes from './routes/uploadroutes.js';
import adminRoutes from './routes/admin/adminroutes.js';
import schemaRoutes from './routes/admin/schemaroutes.js';
import schemaManager from './config/schemaManager.js';

import apiKeyRoutes from './routes/apiKeyroutes.js';
import feedbackRoutes from './routes/feedbackroutes.js';
import usageRoutes from './routes/usageroutes.js';
import helpRoutes from './routes/help.js';
import vfxRoutes from './routes/vfxroutes.js';
import imageRoutes from './features/image/imageroutes.js';
import videoRoutes from './features/video/videoroutes.js';
import videoEditorRoutes from './features/video/editor/routes/editorRoutes.js';
import audioRoutes from './features/audio/audioroutes.js';
import createRoutes from './features/create/createroutes.js';
import flowRoutes from './features/flow/routes/flowRoutes.js';
import storyboardRoutes from './features/storyboard/routes/storyboardRoutes.js';
import v1Routes from './routes/v1/index.js';
import jobRoutes from './routes/jobRoutes.js';
import modelsRoutes from './routes/models.js';
import generationRoutes from './routes/generation.js';
import editorRoutes from './routes/editor.js';

import musicGenRoutes from './routes/musicRoutes.js';
import audioLibraryRoutes from './routes/audiolibraryRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import { initSocket } from './socket/index.js';
import { initQueues } from './workers/queues/queueManager.js';
import { startWorkers, stopWorkers } from './workers/worker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPublicDir = path.join(__dirname, 'public');
const clientPublicDir = path.resolve(__dirname, '../client/public');

// ═══ SEO: Per-route meta tags for bot injection ═══
const SEO_ROUTE_META = {
    '/': {
        title: 'Create AI Images, Videos & Music Online | Sceneity',
        description: 'Create AI images, videos, music, audio, and websites online with Sceneity. Generate creative content with powerful AI tools in one platform.',
        keywords: 'AI image generator, AI video generator, AI music generator, AI audio generator, AI website builder, Sceneity, creative AI tools',
        image: 'https://sceneity.com/og-image.png',
    },
    '/landing': {
        title: 'Create AI Images, Videos & Music Online | Sceneity',
        description: 'Create AI images, videos, music, audio, and websites online with Sceneity. Generate creative content with powerful AI tools in one platform.',
        keywords: 'AI image generator, AI video generator, AI music generator, AI audio generator, AI website builder, Sceneity, creative AI tools',
        image: 'https://sceneity.com/og-image.png',
    },
    '/chat': {
        title: 'AI Chat Assistant | Sceneity',
        description: 'Chat with advanced AI models including GPT-4, Gemini, and DeepSeek. Get instant answers, creative writing, code generation, and more.',
        keywords: 'AI chat, GPT-4 chat, Gemini chat, AI assistant, AI chatbot, code generation, creative writing AI',
        image: 'https://sceneity.com/og-image.png',
    },
    '/image': {
        title: 'AI Image Generator | Sceneity',
        description: 'Generate stunning AI images from text descriptions. Create Ghibli-style art, photorealistic images, illustrations, and more with DALL-E, Stable Diffusion, and other top AI models.',
        keywords: 'AI image generator, text to image, DALL-E, Stable Diffusion, AI art generator, Ghibli art AI, free AI image generator, AI illustration',
        image: 'https://sceneity.com/og-image.png',
    },
    '/video': {
        title: 'AI Video Generator | Sceneity',
        description: 'Create AI-generated videos from text descriptions. Transform your ideas into stunning video content with advanced AI video generation technology.',
        keywords: 'AI video generator, text to video, AI video creation, AI video maker, video generation AI, free AI video generator',
        image: 'https://sceneity.com/og-image.png',
    },
    '/audio': {
        title: 'AI Audio & Music Generator | Sceneity',
        description: 'Generate AI music, sound effects, and audio content. Create custom songs, background music, and audio clips.',
        keywords: 'AI music generator, AI audio generator, text to music, AI song generator, AI sound effects, free AI music generator',
        image: 'https://sceneity.com/og-image.png',
    },
    '/create': {
        title: 'AI Creative Studio | Sceneity',
        description: 'Your all-in-one AI creative studio. Generate images, videos, and creative content with one unified interface.',
        keywords: 'AI creative studio, AI content creator, AI art studio, creative AI tools, AI design tool',
        image: 'https://sceneity.com/og-image.png',
    },
    '/flow': {
        title: 'AI Flow Studio & Visual Workflow Canvas | Sceneity',
        description: 'Design and execute multi-modal AI pipelines. Connect text, image, video, voice, and enhancement nodes on an infinite visual workflow canvas.',
        keywords: 'AI workflow canvas, AI flow, node-based AI, DAG workflow, ComfyUI alternative, prompt chaining, automated AI pipeline, Sceneity flow',
        image: 'https://sceneity.com/og-image.png',
    },
    '/pricing': {
        title: 'Pricing Plans for AI Image & Video Tools | Sceneity',
        description: 'Simple, transparent pricing for Sceneity. Choose from free, starter, pro, and enterprise plans.',
        keywords: 'Sceneity pricing, AI tools pricing, AI subscription plans, AI credits, affordable AI tools',
        image: 'https://sceneity.com/og-image.png',
    },
    '/credits': {
        title: 'Pricing & Credit System | Sceneity',
        description: 'Transparent pricing and clear credit usage rules for Sceneity. Learn how much each AI operation costs.',
        keywords: 'AI credits, credit usage, cost of AI, Sceneity credits, AI pricing',
        image: 'https://sceneity.com/og-image.png',
    },
    '/credit-consumption': {
        title: 'Pricing & Credit System | Sceneity',
        description: 'Transparent pricing and clear credit usage rules for Sceneity. Learn how much each AI operation costs.',
        keywords: 'AI credits, credit usage, cost of AI, Sceneity credits, AI pricing',
        image: 'https://sceneity.com/og-image.png',
    },
    '/contact': {
        title: 'Contact Us | Sceneity',
        description: 'Get in touch with the Sceneity team. We are here to help with questions about our AI image generator, video creator, and other creative tools.',
        keywords: 'contact Sceneity, AI support, help AI tools',
        image: 'https://sceneity.com/og-image.png',
    },
    '/privacy': {
        title: 'Privacy Policy | Sceneity',
        description: 'Sceneity Privacy Policy. Learn how we collect, use, and protect your personal information.',
        keywords: 'Sceneity privacy policy, data privacy, AI privacy',
        image: 'https://sceneity.com/og-image.png',
    },
    '/terms': {
        title: 'Terms of Service | Sceneity',
        description: 'Sceneity Terms of Service. Read our terms and conditions for using the AI-powered creative platform.',
        keywords: 'Sceneity terms of service, terms and conditions, AI terms',
        image: 'https://sceneity.com/og-image.png',
    },
    '/refund-policy': {
        title: 'Refund Policy | Sceneity',
        description: 'Sceneity Refund Policy. Learn about our terms for refunds on subscriptions and credits.',
        keywords: 'refund policy, Sceneity refund',
        image: 'https://sceneity.com/og-image.png',
    },
    '/subscription-policy': {
        title: 'Subscription Policy | Sceneity',
        description: 'Sceneity Subscription Policy. Understand our billing cycles and cancellation terms.',
        keywords: 'subscription policy, Sceneity subscription',
        image: 'https://sceneity.com/og-image.png',
    },
    '/credit-usage-policy': {
        title: 'Credit Usage Policy | Sceneity',
        description: 'Sceneity Credit Usage Policy. Learn how credits are allocated, consumed, and when they expire.',
        keywords: 'credit usage, Sceneity credits',
        image: 'https://sceneity.com/og-image.png',
    },
    '/content-policy': {
        title: 'Content Policy | Sceneity',
        description: 'Sceneity Content Policy. Guidelines on allowed and restricted AI-generated content.',
        keywords: 'content policy, AI content rules',
        image: 'https://sceneity.com/og-image.png',
    },
    '/copyright-policy': {
        title: 'Copyright Policy & DMCA | Sceneity',
        description: 'Sceneity Copyright Policy and DMCA takedown process.',
        keywords: 'copyright, DMCA, Sceneity copyright',
        image: 'https://sceneity.com/og-image.png',
    },
    '/acceptable-use': {
        title: 'Acceptable Use Policy | Sceneity',
        description: 'Sceneity Acceptable Use Policy.',
        keywords: 'acceptable use, rules, Sceneity rules',
        image: 'https://sceneity.com/og-image.png',
    },
    '/cookie-policy': {
        title: 'Cookie Policy | Sceneity',
        description: 'Sceneity Cookie Policy.',
        keywords: 'cookie policy, cookies, Sceneity cookies',
        image: 'https://sceneity.com/og-image.png',
    },
};

const BOT_USER_AGENTS = /googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|applebot|discordbot|pinterest|redditbot/i;
const NOINDEX_PATHS = /^\/(?:api|admin|uploads|c\/|new$|auth(?:\/|$)|help$|image-editor(?:\/|$)|video-editor(?:\/|$))/;

function escapeHtml(value = '') {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function injectMetaTags(html: any, routePath: any) {
    const meta = (SEO_ROUTE_META as Record<string, any>)[routePath];
    if (!meta) return html;

    const canonical = `https://sceneity.com${routePath === '/' ? '' : routePath}`;
    const title = escapeHtml(meta.title);
    const description = escapeHtml(meta.description);
    const keywords = escapeHtml(meta.keywords || '');

    html = html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
    html = html.replace(/<meta name="description"[^>]*\/>/, `<meta name="description" content="${description}" />`);
    html = html.replace(/<meta name="title"[^>]*\/>/, `<meta name="title" content="${title}" />`);
    if (keywords) {
        html = html.replace(/<meta name="keywords"[^>]*\/>/, `<meta name="keywords" content="${keywords}" />`);
    }

    html = html.replace(/<meta property="og:title"[^>]*\/>/, `<meta property="og:title" content="${title}" />`);
    html = html.replace(/<meta property="og:description"[^>]*\/>/, `<meta property="og:description" content="${description}" />`);
    html = html.replace(/<meta property="og:url"[^>]*\/>/, `<meta property="og:url" content="${canonical}" />`);
    html = html.replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${meta.image}"`);

    html = html.replace(/<meta name="twitter:title"[^>]*\/>/, `<meta name="twitter:title" content="${title}" />`);
    html = html.replace(/<meta name="twitter:description"[^>]*\/>/, `<meta name="twitter:description" content="${description}" />`);
    html = html.replace(/<meta name="twitter:url"[^>]*\/>/, `<meta name="twitter:url" content="${canonical}" />`);
    html = html.replace(/<meta name="twitter:image" content="[^"]*"/, `<meta name="twitter:image" content="${meta.image}"`);

    html = html.replace(/<link rel="canonical"[^>]*\/>/, `<link rel="canonical" href="${canonical}" />`);
    html = html.replace(/<link rel="alternate" hreflang="en"[^>]*\/>/, `<link rel="alternate" hreflang="en" href="${canonical}" />`);

    return html;
}
import pool from './config/db.js';

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const corsOrigins = Array.from(new Set([
    'http://localhost',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5174',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://10.0.2.2',
    'http://10.0.2.2:8000',
    'capacitor://localhost',
    'ionic://localhost',
    'app://localhost',
    'https://sceneity.com',
    'https://www.sceneity.com',
    clientUrl,
    ...(process.env.CORS_ORIGINS || '').split(',')
])).map(origin => origin.trim()).filter(Boolean);

// Database connection check
pool.query('SELECT NOW()', (err) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
    } else {
        console.log('✅ PostgreSQL connected');
    }
});

const ensureAuthCompatibility = async () => {
    await pool.query(`
        DO $$
        BEGIN
            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'users'
                  AND column_name = 'password_hash'
            ) THEN
                ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
            END IF;
        END $$;
    `);
};

// Initialize schema manager
ensureAuthCompatibility().then(() => schemaManager.initializeAll()).then(results => {
    console.log('📊 Schema manager initialized:');
    results.forEach(result => {
        if (result.success) {
            console.log(`  ✅ ${result.tableName}: ${result.message}`);
        } else {
            console.log(`  ❌ ${result.tableName}: ${result.error}`);
        }
    });
}).catch(err => {
    console.error('❌ Schema manager initialization failed:', err);
});

const app = express();
app.set('trust proxy', 1);
const server = createServer(app);

// Socket.IO Setup
const io = initSocket(server);
io.on("connection", (socket: any) => {
    socket.on("join-project", (projectId: any) => {
        socket.join(projectId);
    });

    socket.on("update", ({ projectId, data }: Record<string, any>) => {
        socket.to(projectId).emit("receive-update", data);
    });
});

// Initialize BullMQ Queues and Background Workers (if Redis is active)
initQueues().catch(err => console.warn('⚠️ [QueueManager] Queue init skipped:', err.message));
startWorkers().catch(err => console.warn('⚠️ [Workers] Worker init skipped:', err.message));

// Enable gzip/brotli compression for all responses
app.use(compression({
    level: 6,
    threshold: 1024, // Only compress responses > 1KB
    filter: (req: any, res: any) => {
        if (req.headers['x-no-compression']) return false;
        
        // Disable compression for media files as they are already compressed natively.
        if (req.path && (req.path.startsWith('/uploads') || req.path.match(/\.(mp4|webm|ogg|mp3|wav|png|jpg|jpeg)$/i))) {
            return false;
        }

        return compression.filter(req, res);
    }
}));

// Security headers (SEO-safe configuration)
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for SPA compatibility
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// SEO & Performance response headers
app.use((req: any, res: any, next: any) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // Prevent API responses from being indexed
    if (req.path.startsWith('/api')) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
});

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || corsOrigins.includes(origin)) return callback(null, true);
    if (process.env.NODE_ENV !== 'production') {
      if (/^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
    }
    console.warn(`CORS blocked origin: ${origin}`);
    return callback(null, false);
  },
  credentials: true
}));

app.use(express.json({
    limit: process.env.JSON_BODY_LIMIT || '100mb',
    verify: (req: any, _res: any, buffer: Buffer) => {
        if (req.originalUrl?.startsWith('/api/billing/webhook')) {
            req.rawBody = Buffer.from(buffer);
        }
    }
}));
app.use(express.urlencoded({ limit: process.env.JSON_BODY_LIMIT || '100mb', extended: true }));

const publicAssetOptions = {
    maxAge: '7d',
    headers: {
        'Cache-Control': 'public, max-age=604800',
    },
};

app.get([
    '/logo.png',
    '/favicon.ico',
    '/favicon.png',
    '/favicon-16x16.png',
    '/favicon-32x32.png',
    '/icon-192x192.png',
    '/icon-512x512.png',
    '/apple-touch-icon.png',
    '/og-image.png',
    '/twitter-image.png',
    '/screenshot-wide.png',
    '/screenshot-mobile.png',
], (req: any, res: any) => {
    const filename = path.basename(req.path);
    const clientAsset = path.join(clientPublicDir, filename);
    const serverAsset = path.join(serverPublicDir, filename);
    const assetPath = fs.existsSync(clientAsset) ? clientAsset : serverAsset;

    res.type(path.extname(filename).toLowerCase() === '.ico' ? 'image/x-icon' : 'image/png');
    res.sendFile(assetPath, publicAssetOptions);
});

app.get('/robots.txt', (req: any, res: any) => {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type('text/plain').sendFile(path.join(clientPublicDir, 'robots.txt'));
});

app.get('/sitemap.xml', (req: any, res: any) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/xml').sendFile(path.join(clientPublicDir, 'sitemap.xml'));
});

app.get('/site.webmanifest', (req: any, res: any) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.type('application/manifest+json').sendFile(path.join(clientPublicDir, 'site.webmanifest'));
});

app.use((err: any, req: any, res: any, next: any) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
        return res.status(413).json({
            error: 'payload_too_large',
            message: 'Image payload is too large. Export or save a smaller image.',
        });
    }

    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: 'invalid_json', message: 'Invalid JSON request body.' });
    }

    return next(err);
});

app.use(cookieParser());

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.API_RATE_LIMIT || 600),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, slow down and try again.' }
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.AUTH_RATE_LIMIT || 30),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many auth attempts, try again later.' }
});

const expensiveAiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: Number(process.env.AI_RATE_LIMIT || 30),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'AI request limit reached, try again shortly.' }
});

app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);
app.use(['/api/image', '/api/video', '/api/audio', '/api/create/generate', '/api/vfx', '/api/generate', '/api/editor', '/api/flow', '/api/storyboard', '/api/v1/generation'], expensiveAiLimiter);

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
    maxAge: '7d',
    etag: true,
    lastModified: true,
    immutable: false,
    setHeaders: (res: any, filePath: string) => {
        if (filePath.includes('exports') || filePath.includes('video-editor\\exports') || filePath.includes('video-editor/exports')) {
            const filename = path.basename(filePath);
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        }
    }
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', chatRoutes);
app.use('/api/music', musicGenRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/schema', schemaRoutes);
app.use('/api/api-keys', apiKeyRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/usage', usageRoutes);
app.use('/api/help', helpRoutes);
app.use('/api/vfx', vfxRoutes);
app.use('/api/image', imageRoutes);
app.use('/api/video', videoRoutes);
app.use('/api/video/editor', videoEditorRoutes);
app.use('/api/audio/library', audioLibraryRoutes);
app.use('/api/audio', audioRoutes);
app.use('/api/create', createRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/models', modelsRoutes);
app.use('/api/generate', generationRoutes);
app.use('/api/editor', editorRoutes);
app.use('/api/flow', flowRoutes);
app.use(['/api/storyboard', '/api/storyboards'], storyboardRoutes);
app.use('/api/v1', v1Routes);

// Health check for monitoring and uptime
app.get(['/health', '/api/health'], (req: any, res: any) => {
    res.status(200).json({ status: 'healthy', app: 'Sceneity Server', timestamp: new Date().toISOString() });
});


// ═══ Fast Client Serving: Serve static compiled dist assets with HTTP caching ═══
const clientDistDir = path.resolve(__dirname, '../client/dist');
const indexHtmlPath = path.join(clientDistDir, 'index.html');
let cachedIndexHtml: string | null = null;

app.use('/assets', express.static(path.join(clientDistDir, 'assets'), {
    maxAge: '1y',
    immutable: true,
    etag: true,
}));

app.use(express.static(clientDistDir, {
    maxAge: '1d',
    etag: true,
    index: false, // Handled by SPA catch-all route below for SEO injection
}));

function getIndexHtml() {
    if (cachedIndexHtml) return cachedIndexHtml;
    try {
        cachedIndexHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
        return cachedIndexHtml;
    } catch {
        return null;
    }
}

if (process.env.NODE_ENV !== 'production') {
    try {
        fs.watchFile(indexHtmlPath, () => { cachedIndexHtml = null; });
    } catch { /* ignore */ }
}

// Express 5 compatible regex catch-all route for SPA & crawler SEO injection
app.get(/^(.*)$/, (req: any, res: any, next: any) => {
    // Skip API and upload routes
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
    }

    const html = getIndexHtml();
    if (!html) {
        return res.status(200).send('Sceneity Server is running');
    }

    const isNoindexPath = NOINDEX_PATHS.test(req.path);
    const isBot = BOT_USER_AGENTS.test(req.headers['user-agent'] || '');
    if (isBot) {
        const injectedHtml = injectMetaTags(html, req.path);
        if (!isNoindexPath) {
            res.setHeader('X-Robots-Tag', 'all');
        }
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
        return res.type('html').send(injectedHtml);
    }

    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.type('html').send(html);
});

// ═══ 404 Handler for API & Uploads ═══
app.use((req: any, res: any, next: any) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return res.status(404).json({
            error: 'not_found',
            message: `Resource not found: ${req.method} ${req.originalUrl}`
        });
    }
    return next();
});

// ═══ Global Server Error Handler ═══
app.use((err: any, req: any, res: any, next: any) => {
    console.error('❌ [Server Error]:', err);
    if (res.headersSent) {
        return next(err);
    }
    const statusCode = err.status || err.statusCode || 500;
    res.status(statusCode).json({
        error: err.name || 'InternalServerError',
        message: err.message || 'An unexpected error occurred'
    });
});

const PORT = process.env.PORT || 8000;
server.on('error', (error: any) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error(`💡 Tip: Stop existing node processes using: Get-Process node | Stop-Process -Force`);
        process.exit(1);
    }

    console.error('❌ Server failed to start:', error);
    process.exit(1);
});

server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    if (process.env.PORT) console.log(`ℹ️ Port ${PORT} loaded from environment`);
    else console.log(`ℹ️ Port ${PORT} using default fallback`);
    console.log(`🔌 WebSocket enabled`);
});

// Graceful shutdown handlers for clean nodemon restarts and process termination
const gracefulShutdown = (signal: any) => {
    console.log(`\nℹ️ Received ${signal}. Shutting down HTTP server cleanly...`);
    stopWorkers().catch(() => {});
    server.close(() => {
        console.log('✅ HTTP server closed.');
        pool.end().then(() => {
            console.log('✅ Database connections closed.');
            process.exit(0);
        }).catch(() => process.exit(0));
    });

    // Force shutdown if graceful close takes longer than 3 seconds
    setTimeout(() => {
        console.warn('⚠️ Forcing process termination after timeout.');
        process.exit(1);
    }, 3000).unref();
};

process.once('SIGUSR2', () => {
    gracefulShutdown('SIGUSR2');
});
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
