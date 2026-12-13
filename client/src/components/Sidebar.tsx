import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { preloadRoute } from '../utils/routePreloader';
import './Sidebar.css';
import { FiPlus, FiSettings, FiX, FiDollarSign, FiImage, FiVideo } from 'react-icons/fi';
import { PanelLeft, WandSparkles, MicVocal, Workflow, Clapperboard } from 'lucide-react';
import Logo from './common/Logo';
import SidebarHistory from './SidebarHistory';

function Sidebar({
  onNewChat,
  history = [],
  onLoadSession,
  onProfileClick,
  isOpen,
  onClose,
  isDesktopOpen = true,
  onToggleDesktop,
  currentSessionId,
  onDeleteChat,
  onRenameChat,
}: any) {
  const navigate = useNavigate();
  const location = useLocation();

  // Active Nav Auto-Scroll
  const activeNavRef = useRef<any>(null);

  useEffect(() => {
    if (activeNavRef.current) {
      activeNavRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }, [location.pathname]);

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'visible' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${isOpen ? 'mobile-open' : ''} ${!isDesktopOpen ? 'collapsed' : ''}`}>
        <div className="sidebar-header-row">
          <div className="app-logo">
            <Logo size="sidebar" onClick={() => navigate('/chat')} />
          </div>
          <button className="mobile-close-btn" onClick={onClose} aria-label="Close menu">
            <FiX size={24} />
          </button>
          <button className="desktop-close-btn" onClick={onToggleDesktop} aria-label="Toggle sidebar">
            <PanelLeft size={20} />
          </button>
        </div>

        <div className="sidebar-nav">
          <button
            ref={location.pathname === '/chat' || location.pathname === '/new' ? activeNavRef : null}
            className={`nav-item new-chat-btn ${location.pathname === '/chat' || location.pathname === '/new' ? 'active' : ''}`}
            onMouseEnter={() => preloadRoute('/chat')}
            onFocus={() => preloadRoute('/chat')}
            onClick={() => {
              navigate('/chat');
              onNewChat?.(true);
              onClose?.();
            }}
          >
            <FiPlus size={20} />
            <span>New Chat</span>
          </button>

          <div className="nav-group">
            <button
              ref={location.pathname === '/create' ? activeNavRef : null}
              className={`nav-item create-btn ${location.pathname === '/create' ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/create')}
              onFocus={() => preloadRoute('/create')}
              onClick={() => {
                navigate('/create');
                onClose?.();
              }}
            >
              <WandSparkles size={18} />
              <span>Create</span>
            </button>

            <button
              ref={location.pathname === '/image' ? activeNavRef : null}
              className={`nav-item ${location.pathname === '/image' ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/image')}
              onFocus={() => preloadRoute('/image')}
              onClick={() => {
                navigate('/image', { state: { tab: 'design' } });
                onClose?.();
              }}
            >
              <FiImage size={18} />
              <span>Image</span>
            </button>

            <button
              ref={location.pathname === '/video' ? activeNavRef : null}
              className={`nav-item ${location.pathname === '/video' ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/video')}
              onFocus={() => preloadRoute('/video')}
              onClick={() => {
                navigate('/video');
                onClose?.();
              }}
            >
              <FiVideo size={18} />
              <span>Video</span>
            </button>

            <button
              ref={location.pathname === '/audio' ? activeNavRef : null}
              className={`nav-item ${location.pathname === '/audio' ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/audio')}
              onFocus={() => preloadRoute('/audio')}
              onClick={() => {
                navigate('/audio');
                onClose?.();
              }}
            >
              <MicVocal size={18} />
              <span>Voice</span>
            </button>

            <button
              ref={location.pathname.startsWith('/flow') ? activeNavRef : null}
              className={`nav-item ${location.pathname.startsWith('/flow') ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/flow')}
              onFocus={() => preloadRoute('/flow')}
              onClick={() => {
                navigate('/flow');
                onClose?.();
              }}
            >
              <Workflow size={18} />
              <span>Flow</span>
            </button>

            <button
              ref={location.pathname.startsWith('/storyboard') ? activeNavRef : null}
              className={`nav-item ${location.pathname.startsWith('/storyboard') ? 'active' : ''}`}
              onMouseEnter={() => preloadRoute('/storyboard')}
              onFocus={() => preloadRoute('/storyboard')}
              onClick={() => {
                navigate('/storyboard');
                onClose?.();
              }}
            >
              <Clapperboard size={18} />
              <span>Storyboard</span>
            </button>
          </div>
        </div>

        {/* Central History Section of Sidebar */}
        <div className="sidebar-central-section">
          <div className="sidebar-divider" />
          <SidebarHistory
            history={history}
            currentSessionId={currentSessionId}
            onLoadSession={onLoadSession}
            onProfileClick={onProfileClick}
            onDeleteChat={onDeleteChat}
            onRenameChat={onRenameChat}
            onClose={onClose}
            isCollapsed={!isDesktopOpen}
          />
        </div>

        <div className="sidebar-footer">
          <button
            className="footer-icon-btn"
            onClick={() => {
              if (onProfileClick) {
                onProfileClick();
              } else {
                navigate('/settings/settings', { state: { from: location.pathname } });
              }
              onClose?.();
            }}
            title="Settings"
          >
            <FiSettings size={18} />
          </button>

          <button
            className="footer-icon-btn"
            onClick={() => {
              navigate('/pricing');
              onClose?.();
            }}
            title="Pricing"
          >
            <FiDollarSign size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

export default React.memo(Sidebar);
