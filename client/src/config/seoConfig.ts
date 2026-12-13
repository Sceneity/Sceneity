/**
 * Centralized SEO Configuration & Structured Data Hub
 * Complete metadata, OpenGraph, Twitter cards, Breadcrumb generators,
 * Organization, WebSite, SoftwareApplication, Product, LocalBusiness, FAQ, and Legal schemas.
 */

export const SITE_NAME = 'Sceneity';
export const SITE_URL = 'https://sceneity.com';
export const SITE_LOGO = 'https://sceneity.com/logo.png';
export const SITE_OG_IMAGE = 'https://sceneity.com/og-image.png';
export const SITE_DESCRIPTION = 'Create AI images, videos, music, and audio with Sceneity. Explore creative tools and models in one online workspace.';

export interface BreadcrumbItem {
    name: string;
    path: string;
}

/**
 * Generate standard breadcrumb structured data
 */
export function generateBreadcrumbs(items: BreadcrumbItem[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: item.path.startsWith('http') ? item.path : `${SITE_URL}${item.path}`,
        })),
    };
}

/**
 * Common Organization & Publisher schema (used across all structured data graphs)
 */
export const organizationSchema = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Sceneity',
    alternateName: 'Sceneity AI',
    url: SITE_URL,
    logo: {
        '@type': 'ImageObject',
        url: SITE_LOGO,
        width: 512,
        height: 512,
    },
    description: 'Online workspace for AI-assisted image, video, music, and audio creation.',
    email: 'support@sceneity.com',
    sameAs: [
        'https://twitter.com/Sceneity',
        'https://facebook.com/Sceneity',
        'https://linkedin.com/company/sceneity',
        'https://instagram.com/sceneity',
    ],
};

/**
 * WebSite schema with Sitelinks SearchBox
 */
export const webSiteSchema = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ['Sceneity AI', 'Sceneity', 'Sceneity.com'],
    description: SITE_DESCRIPTION,
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
        '@type': 'SearchAction',
        target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/chat?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
    },
};

/**
 * Generator for legal policy structured data
 */
function legalStructuredData({ name, path, description }: { name: string; path: string; description: string }) {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organizationSchema,
            webSiteSchema,
            generateBreadcrumbs([
                { name: 'Home', path: '/' },
                { name: 'Legal', path: '/privacy' },
                { name, path },
            ]),
            {
                '@type': 'WebPage',
                '@id': `${SITE_URL}${path}/#webpage`,
                url: `${SITE_URL}${path}`,
                name: `${name} - ${SITE_NAME}`,
                description,
                inLanguage: 'en-US',
                publisher: { '@id': `${SITE_URL}/#organization` },
            },
        ],
    };
}

/**
 * Generator for feature and tool application structured data
 */
export function featureStructuredData({
    name,
    path,
    description,
    category = 'MultimediaApplication',
    featureList = [],
}: {
    name: string;
    path: string;
    description: string;
    category?: string;
    featureList?: string[];
}) {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organizationSchema,
            webSiteSchema,
            generateBreadcrumbs([
                { name: 'Home', path: '/' },
                { name, path },
            ]),
            {
                '@type': 'WebApplication',
                '@id': `${SITE_URL}${path}/#app`,
                url: `${SITE_URL}${path}`,
                name: `${name} - ${SITE_NAME}`,
                description,
                applicationCategory: category,
                operatingSystem: 'All',
                browserRequirements: 'Requires JavaScript. Requires HTML5.',
                featureList,
                publisher: { '@id': `${SITE_URL}/#organization` },
            },
        ],
    };
}

/**
 * Per-page SEO metadata configuration
 */
export const SEO_PAGES = {
    home: {
        title: 'AI Image, Video & Audio Creation',
        description: SITE_DESCRIPTION,
        keywords: 'Sceneity AI, AI image generator, AI video generator, AI music generator, AI audio generator, creative AI tools',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/',
        jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
                organizationSchema,
                webSiteSchema,
                {
                    '@type': 'WebApplication',
                    '@id': `${SITE_URL}/#app`,
                    name: SITE_NAME,
                    url: SITE_URL,
                    description: SITE_DESCRIPTION,
                    applicationCategory: 'MultimediaApplication',
                    operatingSystem: 'All',
                    browserRequirements: 'Requires JavaScript. Requires HTML5.',
                    featureList: ['AI image generation', 'AI video generation', 'AI music and audio generation', 'AI Website Building'],
                    offers: {
                        '@type': 'Offer',
                        price: '0',
                        priceCurrency: 'USD',
                    },
                },
            ],
        },
    },

    chat: {
        title: 'AI Chat Assistant',
        description: 'Chat with advanced AI models including GPT-4, Gemini, DeepSeek, and Claude. Get instant answers, code generation, creative writing, and complex problem solving.',
        keywords: 'AI chat assistant, GPT-4 chat, Gemini chat, DeepSeek AI, Claude coding, multi-model AI chatbot, AI writing assistant',
        twitterCard: 'summary_large_image',
        canonical: '/chat',
        jsonLd: featureStructuredData({
            name: 'AI Chat Assistant',
            path: '/chat',
            description: 'Chat with top AI models including GPT-4, Gemini Pro, and DeepSeek for coding, reasoning, and creative writing.',
            category: 'CommunicationApplication',
            featureList: ['Multi-model AI chat', 'Code generation and execution', 'Document analysis', 'Real-time search', 'Saved conversation history'],
        }),
    },

    image: {
        title: 'AI Image Generator',
        description: 'Generate stunning AI images from text descriptions. Create photorealistic art, Ghibli illustrations, 3D renders, and digital artwork with DALL-E 3, FLUX, and SDXL.',
        keywords: 'AI image generator, text to image, DALL-E 3, FLUX Pro, Stable Diffusion XL, AI art generator, anime AI generator, free AI photo generator',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/image',
        jsonLd: featureStructuredData({
            name: 'AI Image Generator',
            path: '/image',
            description: 'Generate breathtaking images, illustrations, and digital art from text prompts with Sceneity.',
            category: 'MultimediaApplication',
            featureList: ['Text-to-image synthesis', 'Style presets & reference matching', 'High-definition upscaling', 'Inpainting & background removal', 'Prompt optimizer'],
        }),
    },

    video: {
        title: 'AI Video Generator',
        description: 'Create high-definition AI videos from text and image prompts. Transform ideas into cinematic motion with Kling, Wan 2.1, Hailuo, and camera motion controls.',
        keywords: 'AI video generator, text to video, image to video, AI video maker, cinematic AI video, camera motion AI, Kling AI, Wan 2.1 video generator',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/video',
        jsonLd: featureStructuredData({
            name: 'AI Video Generator',
            path: '/video',
            description: 'Generate cinematic AI videos from text descriptions and images with advanced motion controls.',
            category: 'VideoApplication',
            featureList: ['Text-to-video generation', 'Image-to-video animation', 'Camera motion presets (Drone, Orbit, Zoom)', 'Multi-resolution rendering (1080p, 2K)', 'Video timeline editor integration'],
        }),
    },

    audio: {
        title: 'AI Audio & Music Generator',
        description: 'Generate custom AI music, sound effects, voiceovers, and voice clones. Compose soundtracks, podcasts, and audio clips with Sceneity Audio Studio.',
        keywords: 'AI music generator, AI audio generator, text to speech AI, voice cloning AI, sound effects generator, AI song maker, background music AI',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/audio',
        jsonLd: featureStructuredData({
            name: 'AI Audio & Music Generator',
            path: '/audio',
            description: 'Generate custom music tracks, sound effects, and voice clones with state-of-the-art AI models.',
            category: 'AudioApplication',
            featureList: ['Text-to-music generation', 'Text-to-speech voiceovers', 'Instant AI voice cloning', 'Sound effects generation', '4-Track stem mixer & audio cleanup'],
        }),
    },

    create: {
        title: 'AI Creative Studio',
        description: 'All-in-one AI creative hub. Build websites, generate images, videos, audio, and explore trending community creations with multi-model AI tools.',
        keywords: 'AI creative studio, AI content creation platform, AI website generator, creative AI suite, generative AI studio',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/create',
        jsonLd: featureStructuredData({
            name: 'AI Creative Studio',
            path: '/create',
            description: 'Unified studio for generating websites, graphics, videos, and music with multi-modal AI.',
            category: 'DesignApplication',
            featureList: ['Multi-modal AI creative feed', 'AI website builder', 'Integrated media workflows', 'Community inspiration feed'],
        }),
    },

    flow: {
        title: 'AI Flow Studio & Visual Workflow Canvas',
        description: 'Design and execute multi-modal AI pipelines on an infinite visual canvas. Connect text, image, video, audio, and enhancement nodes with real-time streaming.',
        keywords: 'AI workflow canvas, AI flow, node-based AI, DAG workflow, ComfyUI alternative, prompt chaining, automated AI pipeline, Sceneity flow',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/flow',
        jsonLd: featureStructuredData({
            name: 'AI Flow Studio',
            path: '/flow',
            description: 'Visual DAG workflow canvas for orchestrating and automating multi-modal generative AI pipelines.',
            category: 'DesignApplication',
            featureList: ['Node-based workflow canvas', 'Prompt chaining & dynamic variables', 'Multi-modal AI pipeline execution', 'Real-time Socket.IO streaming', 'Automated video editor handoff'],
        }),
    },

    storyboard: {
        title: 'AI Storyboard Studio & Continuity Engine',
        description: 'Decompose scripts into cinematic scenes and shots with Hollywood camera direction, maintain character & wardrobe continuity, and export straight to Timeline.',
        keywords: 'AI storyboard studio, AI cinematography, script breakdown, camera direction, character continuity engine, scene generator, video editor handoff, Sceneity storyboard',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/storyboard',
        jsonLd: featureStructuredData({
            name: 'AI Storyboard Studio',
            path: '/storyboard',
            description: 'Cinematic storyboard creation and continuity auditing studio with automated Flow and Timeline handoffs.',
            category: 'DesignApplication',
            featureList: ['AI Script Breakdown & Cinematography', 'Continuity Engine (wardrobe, lighting, style locks)', 'Shot Media Generation (Images & Video)', 'Direct Video Editor Timeline Handoff', 'Convert to Flow DAG automation'],
        }),
    },

    pricing: {
        title: 'AI Creation Plans & Credits',
        description: 'Compare Sceneity AI plans for image, video, music, and audio creation. Review subscription options and credit add-ons.',
        keywords: 'Sceneity pricing, AI creation plans, AI tool subscription, AI credits, pay as you go AI',
        twitterCard: 'summary_large_image',
        ogImage: SITE_OG_IMAGE,
        ogImageWidth: '1200',
        ogImageHeight: '630',
        canonical: '/pricing',
        jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
                organizationSchema,
                webSiteSchema,
                generateBreadcrumbs([
                    { name: 'Home', path: '/' },
                    { name: 'Pricing', path: '/pricing' },
                ]),
                {
                    '@type': 'WebPage',
                    '@id': `${SITE_URL}/pricing/#webpage`,
                    url: `${SITE_URL}/pricing`,
                    name: 'Sceneity Pricing & Subscription Plans',
                    description: 'Compare Sceneity subscription plans and credit add-ons.',
                    publisher: { '@id': `${SITE_URL}/#organization` },
                },
            ],
        },
    },

    credits: {
        title: 'Pricing & Credit System Rates',
        description: 'Review Sceneity credit allowances and usage rates for AI chat, image, video, audio, and editing tools.',
        keywords: 'Sceneity credit costs, AI credit rates, credit usage, AI tool pricing',
        twitterCard: 'summary_large_image',
        canonical: '/credits',
        jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
                organizationSchema,
                webSiteSchema,
                generateBreadcrumbs([
                    { name: 'Home', path: '/' },
                    { name: 'Credits & Pricing', path: '/credits' },
                ]),
                {
                    '@type': 'WebPage',
                    name: 'Sceneity Credit Rates & Usage',
                    description: 'Credit allowances and usage rates for Sceneity AI tools.',
                    url: `${SITE_URL}/credits`,
                    publisher: { '@id': `${SITE_URL}/#organization` },
                },
            ],
        },
    },

    contact: {
        title: 'Contact Us & Customer Support',
        description: 'Contact Sceneity support for account, billing, product, or general questions.',
        keywords: 'contact Sceneity, AI customer support, Sceneity email, help desk, enterprise AI inquiries',
        twitterCard: 'summary_large_image',
        canonical: '/contact',
        jsonLd: {
            '@context': 'https://schema.org',
            '@graph': [
                organizationSchema,
                webSiteSchema,
                generateBreadcrumbs([
                    { name: 'Home', path: '/' },
                    { name: 'Contact Us', path: '/contact' },
                ]),
                {
                    '@type': 'ContactPage',
                    '@id': `${SITE_URL}/contact/#contactpage`,
                    name: 'Contact Sceneity',
                    url: `${SITE_URL}/contact`,
                    description: 'Contact Sceneity support for account, billing, and product questions.',
                    mainEntity: { '@id': `${SITE_URL}/#organization` },
                },
            ],
        },
    },

    privacy: {
        title: 'Privacy Policy',
        description: 'Sceneity Privacy Policy. Learn how we securely collect, use, encrypt, and protect your personal information when using our AI creative platform.',
        keywords: 'privacy policy, Sceneity privacy, user data protection, GDPR compliance, CCPA compliance',
        twitterCard: 'summary_large_image',
        canonical: '/privacy',
        jsonLd: legalStructuredData({
            name: 'Privacy Policy',
            path: '/privacy',
            description: 'Learn how Sceneity collects, uses, and safeguards user data and generated media.',
        }),
    },

    terms: {
        title: 'Terms of Service',
        description: 'Sceneity Terms of Service. Review the conditions, user rights, intellectual property rules, and terms governing the use of Sceneity platform.',
        keywords: 'terms of service, Sceneity terms, user agreement, legal conditions',
        twitterCard: 'summary_large_image',
        canonical: '/terms',
        jsonLd: legalStructuredData({
            name: 'Terms of Service',
            path: '/terms',
            description: 'Terms and conditions governing the use of Sceneity AI software and services.',
        }),
    },

    refundPolicy: {
        title: 'Refund Policy',
        description: 'Sceneity Refund Policy. Understand our policies regarding subscription billing, credit purchases, and exceptional circumstance refunds.',
        keywords: 'refund policy, Sceneity refund, subscription cancellation refund',
        canonical: '/refund-policy',
        jsonLd: legalStructuredData({
            name: 'Refund Policy',
            path: '/refund-policy',
            description: 'Conditions and terms governing refunds on subscriptions and credit add-ons.',
        }),
    },

    subscriptionPolicy: {
        title: 'Subscription Policy',
        description: 'Sceneity Subscription Policy. Information on billing cycles, auto-renewals, plan upgrades, downgrades, and cancellation terms.',
        keywords: 'subscription policy, recurring billing, cancel subscription Sceneity',
        canonical: '/subscription-policy',
        jsonLd: legalStructuredData({
            name: 'Subscription Policy',
            path: '/subscription-policy',
            description: 'Details regarding subscription cycles, renewals, plan tiers, and cancellation.',
        }),
    },

    creditUsagePolicy: {
        title: 'Credit Usage Policy',
        description: 'Sceneity Credit Usage Policy. Detailed guidelines on how monthly credits and pay-as-you-go credits are allocated, consumed, and preserved.',
        keywords: 'credit usage policy, credit expiration, AI model credit deduction',
        canonical: '/credit-usage-policy',
        jsonLd: legalStructuredData({
            name: 'Credit Usage Policy',
            path: '/credit-usage-policy',
            description: 'Guidelines on credit allocation, expiration rules, deduction timings, and non-consumable actions.',
        }),
    },

    contentPolicy: {
        title: 'Content Policy',
        description: 'Sceneity Content Policy. Guidelines and safety standards for acceptable content generation and user-created material.',
        keywords: 'content policy, AI content guidelines, prohibited AI content, acceptable content',
        canonical: '/content-policy',
        jsonLd: legalStructuredData({
            name: 'Content Policy',
            path: '/content-policy',
            description: 'Rules and ethical guidelines governing AI-generated content on Sceneity.',
        }),
    },

    copyrightPolicy: {
        title: 'Copyright Policy & DMCA',
        description: 'Sceneity Copyright Policy and DMCA takedown procedure. Respecting intellectual property rights and handling infringement notices.',
        keywords: 'copyright policy, DMCA notice, intellectual property, takedown request',
        canonical: '/copyright-policy',
        jsonLd: legalStructuredData({
            name: 'Copyright & DMCA Policy',
            path: '/copyright-policy',
            description: 'DMCA notice guidelines, counter-notice procedure, and intellectual property terms.',
        }),
    },

    acceptableUse: {
        title: 'Acceptable Use Policy',
        description: 'Sceneity Acceptable Use Policy. Clear rules ensuring platform security, fair API access, and preventing abuse.',
        keywords: 'acceptable use policy, platform rules, API rate limits, security guidelines',
        canonical: '/acceptable-use',
        jsonLd: legalStructuredData({
            name: 'Acceptable Use Policy',
            path: '/acceptable-use',
            description: 'Rules regarding system security, lawful usage, and prohibition of automated abuse.',
        }),
    },

    cookiePolicy: {
        title: 'Cookie Policy',
        description: 'Sceneity Cookie Policy. Learn about essential, preference, and analytics cookies used to power your experience.',
        keywords: 'cookie policy, tracking cookies, website cookies, session management',
        canonical: '/cookie-policy',
        jsonLd: legalStructuredData({
            name: 'Cookie Policy',
            path: '/cookie-policy',
            description: 'Explanation of essential cookies, session storage, and analytics.',
        }),
    },

    auth: {
        title: 'Sign In & Register',
        description: 'Sign in or create a free Sceneity account to start generating AI images, videos, audio, and code.',
        keywords: 'Sceneity login, create account, sign up AI',
        canonical: '/auth',
        noindex: true,
    },

    help: {
        title: 'Help Center & Support',
        description: 'Get help with Sceneity features, troubleshoot common issues, submit feedback, and view user guides.',
        keywords: 'help center, user support, troubleshoot AI tools, FAQ',
        canonical: '/help',
        noindex: true,
    },

    notFound: {
        title: '404 - Page Not Found',
        description: 'The page you are looking for does not exist or has been moved. Explore Sceneity AI tools or return home.',
        canonical: '/404',
        noindex: true,
    },
};
