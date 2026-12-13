// Central Route Preloading Engine for Instant Page Transitions
// Pre-fetches route component JS chunks on hover, focus, or idle time

export const pageImporters = {
  chat: () => import('../pages/ChatPage'),
  landing: () => import('../pages/LandingPage'),
  auth: () => import('../pages/AuthPage'),
  pricing: () => import('../pages/Pricing'),
  checkout: () => import('../pages/Checkout'),
  help: () => import('../pages/HelpPage'),
  image: () => import('../features/image/ImagePage'),
  imageEditor: () => import('../features/image/editor/ImageEditor'),
  video: () => import('../features/video/VideoPage'),
  videoProjects: () => import('../features/video/editor/VideoProjects'),
  videoEditor: () => import('../features/video/editor/VideoEditor'),
  audio: () => import('../features/audio/AudioPage'),
  create: () => import('../features/create/CreatePage'),
  flow: () => import('../features/flow/FlowStudioPage'),
  storyboard: () => import('../features/storyboard/StoryboardPage'),
  privacy: () => import('../pages/legal/Privacy'),
  terms: () => import('../pages/legal/Terms'),
  contact: () => import('../pages/legal/Contact'),
  credits: () => import('../pages/legal/CreditConsumption'),
  refundPolicy: () => import('../pages/legal/RefundPolicy'),
  subscriptionPolicy: () => import('../pages/legal/SubscriptionPolicy'),
  creditUsagePolicy: () => import('../pages/legal/CreditUsagePolicy'),
  contentPolicy: () => import('../pages/legal/ContentPolicy'),
  copyrightPolicy: () => import('../pages/legal/CopyrightPolicy'),
  acceptableUse: () => import('../pages/legal/AcceptableUsePolicy'),
  cookiePolicy: () => import('../pages/legal/CookiePolicy'),
  notFound: () => import('../pages/NotFound'),
};

const routeToImporter = {
  '/': pageImporters.chat,
  '/chat': pageImporters.chat,
  '/new': pageImporters.chat,
  '/landing': pageImporters.landing,
  '/image': pageImporters.image,
  '/image-editor': pageImporters.imageEditor,
  '/video': pageImporters.video,
  '/video-editor': pageImporters.videoEditor,
  '/audio': pageImporters.audio,
  '/create': pageImporters.create,
  '/flow': pageImporters.flow,
  '/storyboard': pageImporters.storyboard,
  '/pricing': pageImporters.pricing,
  '/auth': pageImporters.auth,
  '/help': pageImporters.help,
  '/privacy': pageImporters.privacy,
  '/terms': pageImporters.terms,
  '/contact': pageImporters.contact,
  '/credits': pageImporters.credits,
  '/credit-consumption': pageImporters.credits,
  '/refund-policy': pageImporters.refundPolicy,
  '/subscription-policy': pageImporters.subscriptionPolicy,
  '/credit-usage-policy': pageImporters.creditUsagePolicy,
  '/content-policy': pageImporters.contentPolicy,
  '/copyright-policy': pageImporters.copyrightPolicy,
  '/acceptable-use': pageImporters.acceptableUse,
  '/cookie-policy': pageImporters.cookiePolicy,
  '/404': pageImporters.notFound,
};

const preloadedRoutes = new Set<string>();

/**
 * Preload a specific route chunk on hover or focus
 * @param path - Target path e.g. '/image'
 */
export function preloadRoute(path: string | null | undefined): void {
  if (!path) return;
  const cleanPath = (path.split('?')[0] ?? '').split('#')[0] ?? '';
  if (!cleanPath) return;
  
  if (preloadedRoutes.has(cleanPath)) return;
  
  const importer = (routeToImporter as Record<string, (() => Promise<unknown>) | undefined>)[cleanPath];
  if (importer) {
    preloadedRoutes.add(cleanPath);
    importer().catch(() => {
      preloadedRoutes.delete(cleanPath);
    });
  }
}

/**
 * Preload all primary application routes in background during browser idle time
 */
export function preloadAllPrimaryRoutes() {
  const primaryRoutes = ['/image', '/video', '/audio', '/create', '/flow', '/pricing', '/auth', '/landing'];
  
  const runPreload = () => {
    primaryRoutes.forEach((route, index) => {
      setTimeout(() => {
        preloadRoute(route);
      }, index * 200);
    });
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(() => runPreload(), { timeout: 3000 });
  } else {
    setTimeout(runPreload, 1500);
  }
}
