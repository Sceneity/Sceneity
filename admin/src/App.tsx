import type { ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard/Dashboard';
import UsersPage from './pages/Users/Users';
import AnalyticsPage from './pages/Analytics/Analytics';
import SettingsPage from './pages/Settings/Settings';
import FeedbackPage from './pages/Feedback/Feedback';
import AIModelsPage from './pages/AIModels/AIModels';
import ImageAdminPage from './pages/ImageAdmin/ImageAdmin';
import AudioAdminPage from './pages/AudioAdmin/AudioAdmin';
import VideoAdminPage from './pages/VideoAdmin/VideoAdmin';
import ModerationPage from './pages/Moderation/Moderation';
import BillingPage from './pages/Billing/BillingWorkspace';
import PluginsPage from './pages/Plugins/Plugins';
import FileStoragePage from './pages/FileStorage/FileStorage';
import SchemaManagementPage from './pages/SchemaManagement/SchemaManagement';
import CreditsPage from './pages/Credits/Credits';
import SupportPage from './pages/Support/Support';
import NotificationsPage from './pages/Notifications/Notifications';
import AuditLogsPage from './pages/AuditLogs/AuditLogs';
import AdminsPage from './pages/Admins/Admins';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styles/global.css';

const AdminLayout = ({ children }: { children: ReactNode }) => {
  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="layout-main">
        <Header />
        <main className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <AdminLayout>
            <Dashboard />
          </AdminLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/users" element={
        <ProtectedRoute>
          <AdminLayout>
            <UsersPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      
      <Route path="/analytics" element={
        <ProtectedRoute>
          <AdminLayout>
            <AnalyticsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/feedback" element={
        <ProtectedRoute>
          <AdminLayout>
            <FeedbackPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/settings" element={
        <ProtectedRoute>
          <AdminLayout>
            <SettingsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/ai-chat" element={
        <ProtectedRoute>
          <AdminLayout>
            <AIModelsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/chat" element={<Navigate to="/ai-chat" replace />} />
      <Route path="/models" element={<Navigate to="/ai-chat" replace />} />

      <Route path="/image-gen" element={
        <ProtectedRoute>
          <AdminLayout>
            <ImageAdminPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/image-generations" element={<Navigate to="/image-gen" replace />} />

      <Route path="/audio-gen" element={
        <ProtectedRoute>
          <AdminLayout>
            <AudioAdminPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/audio-generations" element={<Navigate to="/audio-gen" replace />} />

      <Route path="/video-gen" element={
        <ProtectedRoute>
          <AdminLayout>
            <VideoAdminPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/video-generations" element={<Navigate to="/video-gen" replace />} />

      <Route path="/moderation" element={
        <ProtectedRoute>
          <AdminLayout>
            <ModerationPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/billing" element={
        <ProtectedRoute>
          <AdminLayout>
            <BillingPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/credits" element={
        <ProtectedRoute>
          <AdminLayout>
            <CreditsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/plugins" element={
        <ProtectedRoute>
          <AdminLayout>
            <PluginsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/storage" element={
        <ProtectedRoute>
          <AdminLayout>
            <FileStoragePage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/support" element={
        <ProtectedRoute>
          <AdminLayout>
            <SupportPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/notifications" element={
        <ProtectedRoute>
          <AdminLayout>
            <NotificationsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/audit-logs" element={
        <ProtectedRoute>
          <AdminLayout>
            <AuditLogsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />

      <Route path="/admins" element={
        <ProtectedRoute>
          <AdminLayout>
            <AdminsPage />
          </AdminLayout>
        </ProtectedRoute>
      } />



      <Route path="/schema" element={
        <ProtectedRoute>
          <AdminLayout>
            <SchemaManagementPage />
          </AdminLayout>
        </ProtectedRoute>
      } />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <ToastContainer 
          position="bottom-right"
          autoClose={2000}
          hideProgressBar={true}
          newestOnTop={false}
          closeOnClick
          closeButton={false}
          rtl={false}
          pauseOnFocusLoss={false}
          draggable={false}
          pauseOnHover={false}
          theme="light"
          toastClassName="clean-toast"
          limit={3}
        />
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
