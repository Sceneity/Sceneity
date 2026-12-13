import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  MessageSquare,
  LogOut,
  Image,
  AudioLines,
  Video,
  ShieldAlert,
  CreditCard,
  Puzzle,
  HardDrive,
  Database,
  Coins,
  Headphones,
  Bell,
  ClipboardList,
  UserCog
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { logout } = useAuth();
  
  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/' },
    { icon: <Users size={20} />, label: 'Users', path: '/users' },
    { icon: <CreditCard size={20} />, label: 'Billing', path: '/billing' },
    { icon: <Coins size={20} />, label: 'Credits', path: '/credits' },
    { icon: <MessageSquare size={20} />, label: 'AI Models', path: '/ai-chat' },
    { icon: <Image size={20} />, label: 'Images', path: '/image-gen' },
    { icon: <AudioLines size={20} />, label: 'Voice & Audio', path: '/audio-gen' },
    { icon: <Video size={20} />, label: 'Videos', path: '/video-gen' },
    { icon: <BarChart3 size={20} />, label: 'Analytics', path: '/analytics' },
    { icon: <ShieldAlert size={20} />, label: 'Moderation', path: '/moderation' },
    { icon: <Headphones size={20} />, label: 'Support', path: '/support' },
    { icon: <Bell size={20} />, label: 'Notifications', path: '/notifications' },
    { icon: <HardDrive size={20} />, label: 'Storage', path: '/storage' },
    { icon: <ClipboardList size={20} />, label: 'Audit Logs', path: '/audit-logs' },
    { icon: <UserCog size={20} />, label: 'Admins', path: '/admins' },
    { icon: <Puzzle size={20} />, label: 'Plugins', path: '/plugins' },
    { icon: <Database size={20} />, label: 'Schema', path: '/schema' },
    { icon: <Settings size={20} />, label: 'Settings', path: '/settings' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <svg 
          className="sceneity-sparkle-icon" 
          viewBox="0 0 24 24" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          style={{ width: '18px', height: '18px', marginRight: '8px', flexShrink: 0 }}
        >
          <path 
            d="M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z" 
            fill="url(#adminSceneityTealGradient)" 
          />
          <defs>
            <linearGradient id="adminSceneityTealGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#096872" />
              <stop offset="35%" stopColor="#0e7d8a" />
              <stop offset="70%" stopColor="#149c97" />
              <stop offset="100%" stopColor="#00b4d8" />
            </linearGradient>
          </defs>
        </svg>
        <span className="logo-text">SCENEITY</span>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item, index) => (
          <NavLink 
            key={index}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button onClick={logout} className="logout-btn">
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
