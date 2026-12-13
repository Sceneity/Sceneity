import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../utils/adminApi';
import './Header.css';

const Header = () => {
  const { user, token } = useAuth();
  const [status, setStatus] = useState('System Online');
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let mounted = true;
    const checkHealth = async () => {
      if (!token) return;
      try {
        await adminApi('/admin/health', token);
        if (mounted) {
          setStatus('System Online');
          setIsOnline(true);
        }
      } catch {
        if (mounted) {
          setStatus('Degraded Service');
          setIsOnline(false);
        }
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [token]);

  return (
    <header className="header">
      <div className="header-status" style={{ color: isOnline ? 'inherit' : '#ef4444' }}>
        <span className="status-dot" style={{ background: isOnline ? '#10b981' : '#ef4444', boxShadow: isOnline ? '0 0 8px #10b981' : '0 0 8px #ef4444' }}></span>
        {status}
      </div>

      <div className="header-actions">
        <button className="header-icon-btn">
          <Bell size={18} />
        </button>
        
        <div className="user-profile">
          <div className="user-avatar-mini">
            {user?.name?.[0]?.toUpperCase() || 'A'}
          </div>
          <span className="user-name-text">{user?.name || 'Admin'}</span>
        </div>
      </div>
    </header>
  );
};

export default Header;
