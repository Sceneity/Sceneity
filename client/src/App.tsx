import React, { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import SEOHead from './components/SEOHead'
import { SEO_PAGES } from './config/seoConfig'
import { TOAST_AUTO_CLOSE_MS } from './config/toastConfig'
import ProtectedRoute, { PublicOnlyRoute } from './components/ProtectedRoute'
import authService from './services/authService'
import { ToastContainer, type IconProps } from 'react-toastify'
import { CheckCircle2, CircleAlert, Info } from 'lucide-react'
import ScrollToTop from './components/common/ScrollToTop'
import { PageLoadingFallback } from './components/common/TopLoadingBar'
import { pageImporters, preloadAllPrimaryRoutes } from './utils/routePreloader'
import 'react-toastify/dist/ReactToastify.css'
import './App.css'

// ─── Lazy-loaded page components using shared route importers ───
const LandingPage = lazy(pageImporters.landing)
const ChatPage = lazy(pageImporters.chat)
const AuthPage = lazy(pageImporters.auth)
const Pricing = lazy(pageImporters.pricing)
const Checkout = lazy(pageImporters.checkout)
const HelpPage = lazy(pageImporters.help)
const NotFound = lazy(pageImporters.notFound)

// Feature pages (heavy — editors, canvas, etc.)
const ImagePage = lazy(pageImporters.image)
const ImageEditor = lazy(pageImporters.imageEditor)
const VideoPage = lazy(pageImporters.video)
const VideoProjects = lazy(pageImporters.videoProjects)
const VideoEditor = lazy(pageImporters.videoEditor)
const AudioPage = lazy(pageImporters.audio)
const CreatePage = lazy(pageImporters.create)
const FlowStudioPage = lazy(pageImporters.flow)
const StoryboardPage = lazy(pageImporters.storyboard)

// Legal pages (lightweight)
const Privacy = lazy(pageImporters.privacy)
const Terms = lazy(pageImporters.terms)
const Contact = lazy(pageImporters.contact)
const RefundPolicy = lazy(pageImporters.refundPolicy)
const SubscriptionPolicy = lazy(pageImporters.subscriptionPolicy)
const CreditUsagePolicy = lazy(pageImporters.creditUsagePolicy)
const ContentPolicy = lazy(pageImporters.contentPolicy)
const CopyrightPolicy = lazy(pageImporters.copyrightPolicy)
const AcceptableUsePolicy = lazy(pageImporters.acceptableUse)
const CookiePolicy = lazy(pageImporters.cookiePolicy)
const CreditConsumption = lazy(pageImporters.credits)

interface SEOHeadProps {
  title?: string
  description?: string
  keywords?: string
  canonical?: string
  ogType?: string
  ogImage?: string
  ogImageAlt?: string
  ogImageWidth?: string
  ogImageHeight?: string
  twitterCard?: string
  noindex?: boolean
  jsonLd?: unknown
  revisitAfter?: string
  fbAppId?: string
  articlePublishedTime?: string
  articleModifiedTime?: string
  children?: React.ReactNode
}

const TypedSEOHead = SEOHead as React.ComponentType<SEOHeadProps>

const ToastIcon = ({ type }: IconProps) => {
  if (type === 'success') {
    return <CheckCircle2 className="toast-lucide-icon toast-lucide-icon--success" aria-hidden="true" />
  }

  if (type === 'error') {
    return <CircleAlert className="toast-lucide-icon toast-lucide-icon--error" aria-hidden="true" />
  }

  if (type === 'info') {
    return <Info className="toast-lucide-icon toast-lucide-icon--info" aria-hidden="true" />
  }

  return null
}

function App() {
  useEffect(() => {
    preloadAllPrimaryRoutes();
  }, []);

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoadingFallback />}>
      <ToastContainer 
        position="bottom-right"
        autoClose={TOAST_AUTO_CLOSE_MS}
        hideProgressBar={true}
        newestOnTop={false}
        closeOnClick
        closeButton={false}
        rtl={false}
        pauseOnFocusLoss={false}
        draggable={false}
        pauseOnHover={false}
        theme="dark"
        toastClassName="clean-toast"
        icon={ToastIcon}
        limit={3}
      />
      <Routes>
        {/* Public homepage for guests; logged-in users are redirected to app workspace */}
        <Route path="/" element={
          authService.isAuthenticated() ? (
            <Navigate to="/chat" replace />
          ) : (
            <><TypedSEOHead {...SEO_PAGES.home} canonical="/" /><LandingPage /></>
          )
        } />

        {/* Public SEO Landing Page */}
        <Route path="/landing" element={
          authService.isAuthenticated() ? (
            <Navigate to="/chat" replace />
          ) : (
            <Navigate to="/" replace />
          )
        } />

        {/* ─── AI Chat (Main App) ─── */}
        <Route path="/chat" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.chat} noindex />
            <ChatPage />
          </ProtectedRoute>
        } />
        <Route path="/new" element={
          <ProtectedRoute>
            <TypedSEOHead title="New Chat" description="Start a new AI chat conversation" canonical="/new" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />

        {/* ─── AI Image Generation ─── */}
        <Route path="/image" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.image} noindex />
            <ImagePage />
          </ProtectedRoute>
        } />
        <Route path="/image-editor/:id" element={
          <ProtectedRoute>
            <TypedSEOHead title="AI Image Editor" description="Edit, upscale, and adjust images with AI" canonical="/image-editor" noindex={true} />
            <ImageEditor />
          </ProtectedRoute>
        } />
        <Route path="/image-editor" element={
          <ProtectedRoute>
            <TypedSEOHead title="AI Image Editor" description="Edit, upscale, and adjust images with AI" canonical="/image-editor" noindex={true} />
            <ImageEditor />
          </ProtectedRoute>
        } />

        {/* ─── AI Video Generation ─── */}
        <Route path="/video" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.video} noindex />
            <VideoPage />
          </ProtectedRoute>
        } />
        <Route path="/video-editor/:id" element={
          <ProtectedRoute>
            <TypedSEOHead title="Edit Video" description="Edit your AI-generated video" canonical="/video-editor" noindex={true} />
            <VideoEditor />
          </ProtectedRoute>
        } />
        <Route path="/video-editor" element={
          <ProtectedRoute>
            <TypedSEOHead title="AI Video Projects" description="Your video editor projects" canonical="/video-editor" noindex={true} />
            <VideoProjects />
          </ProtectedRoute>
        } />

        {/* ─── AI Audio Generation ─── */}
        <Route path="/audio" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.audio} noindex />
            <AudioPage />
          </ProtectedRoute>
        } />

        {/* ─── AI Creative Studio ─── */}
        <Route path="/create" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.create} noindex />
            <CreatePage />
          </ProtectedRoute>
        } />

        {/* ─── AI Flow Studio (Workflow Canvas) ─── */}
        <Route path="/flow" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.flow} noindex />
            <FlowStudioPage />
          </ProtectedRoute>
        } />
        <Route path="/flow/new" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.flow} noindex />
            <FlowStudioPage />
          </ProtectedRoute>
        } />
        <Route path="/flow/:id" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.flow} noindex />
            <FlowStudioPage />
          </ProtectedRoute>
        } />

        {/* ─── AI Storyboard Studio (Cinematic Breakdown & Continuity) ─── */}
        <Route path="/storyboard" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.storyboard} noindex />
            <StoryboardPage />
          </ProtectedRoute>
        } />
        <Route path="/storyboard/:id" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.storyboard} noindex />
            <StoryboardPage />
          </ProtectedRoute>
        } />

        {/* ─── Public Pages (SEO-indexed) ─── */}
        <Route path="/checkout/:id" element={<ProtectedRoute><TypedSEOHead title="Checkout" description="Secure checkout on Sceneity" noindex /><Suspense fallback={<PageLoadingFallback />}><Checkout /></Suspense></ProtectedRoute>} />
        <Route path="/pricing" element={
          <>
            <TypedSEOHead {...SEO_PAGES.pricing} />
            <Pricing />
          </>
        } />
        <Route path="/privacy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.privacy} />
            <Privacy />
          </>
        } />
        <Route path="/terms" element={
          <>
            <TypedSEOHead {...SEO_PAGES.terms} />
            <Terms />
          </>
        } />
        <Route path="/contact" element={
          <>
            <TypedSEOHead {...SEO_PAGES.contact} />
            <Contact />
          </>
        } />
        
        {/* ─── Legal & Policy Pages ─── */}
        <Route path="/refund-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.refundPolicy} />
            <RefundPolicy />
          </>
        } />
        <Route path="/subscription-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.subscriptionPolicy} />
            <SubscriptionPolicy />
          </>
        } />
        <Route path="/credit-usage-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.creditUsagePolicy} />
            <CreditUsagePolicy />
          </>
        } />
        <Route path="/content-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.contentPolicy} />
            <ContentPolicy />
          </>
        } />
        <Route path="/copyright-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.copyrightPolicy} />
            <CopyrightPolicy />
          </>
        } />
        <Route path="/acceptable-use" element={
          <>
            <TypedSEOHead {...SEO_PAGES.acceptableUse} />
            <AcceptableUsePolicy />
          </>
        } />
        <Route path="/cookie-policy" element={
          <>
            <TypedSEOHead {...SEO_PAGES.cookiePolicy} />
            <CookiePolicy />
          </>
        } />

        {/* ─── Credit Consumption ─── */}
        <Route path="/credits" element={
          <>
            <TypedSEOHead {...SEO_PAGES.credits} canonical="/credits" />
            <CreditConsumption />
          </>
        } />
        <Route path="/credit-consumption" element={
          <>
            <TypedSEOHead {...SEO_PAGES.credits} canonical="/credits" />
            <CreditConsumption />
          </>
        } />
        
        {/* ─── Help Page ─── */}
        <Route path="/help" element={
          <ProtectedRoute>
            <TypedSEOHead {...SEO_PAGES.help} />
            <HelpPage />
          </ProtectedRoute>
        } />

        {/* ─── Authentication ─── */}
        <Route path="/auth" element={
          <PublicOnlyRoute>
            <TypedSEOHead {...SEO_PAGES.auth} noindex />
            <AuthPage />
          </PublicOnlyRoute>
        } />
        <Route path="/auth/success" element={
          <>
            <TypedSEOHead title="Login Success" description="Authentication successful" noindex={true} />
            <AuthPage />
          </>
        } />

        {/* ─── Settings Routes ─── */}
        <Route path="/settings" element={
          <ProtectedRoute>
            <TypedSEOHead title="Settings" description="Account and platform settings on Sceneity" canonical="/settings" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />
        <Route path="/settings/:tab" element={
          <ProtectedRoute>
            <TypedSEOHead title="Settings" description="Account and platform settings on Sceneity" canonical="/settings" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />
        <Route path="/setting" element={
          <ProtectedRoute>
            <TypedSEOHead title="Settings" description="Account and platform settings on Sceneity" canonical="/settings" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />
        <Route path="/setting/:tab" element={
          <ProtectedRoute>
            <TypedSEOHead title="Settings" description="Account and platform settings on Sceneity" canonical="/settings" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />

        {/* ─── Dynamic Chat Route (MUST BE LAST before catch-all) ─── */}
        <Route path="/c/:chatId" element={
          <ProtectedRoute>
            <TypedSEOHead title="Chat" description="AI conversation on Sceneity" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />

        {/* ─── Legacy redirect: /:chatId → /c/:chatId ─── */}
        <Route path="/:chatId" element={
          <ProtectedRoute>
            <TypedSEOHead title="Chat" description="AI conversation on Sceneity" noindex={true} />
            <ChatPage />
          </ProtectedRoute>
        } />

        {/* ─── 404 Not Found ─── */}
        <Route path="*" element={<><TypedSEOHead {...SEO_PAGES.notFound} noindex /><NotFound /></>} />
      </Routes>
    </Suspense>
    </>
  )
}

export default App
