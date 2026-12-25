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
          className="sceneity-brand-icon" 
          viewBox="152 715 840 840" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          style={{ width: '20px', height: '20px', marginRight: '8px', flexShrink: 0 }}
        >
          <g fill="#036C80">
            <path d="M510 761Q537 748 572 748Q608 748 635 761L880 901Q891 907 891 916Q891 926 880 933L630 1072Q603 1086 572 1086Q542 1086 517 1072L266 933Q255 926 255 916Q255 906 266 899Z" />
            <path d="M207 996Q208 982 221 982Q227 982 236 987L486 1128Q540 1159 541 1217V1508Q540 1522 528 1522Q523 1522 513 1516L268 1378Q208 1343 207 1281Z" />
            <path d="M938 996Q937 982 924 982Q918 982 909 987L659 1128Q605 1159 604 1217V1508Q605 1522 617 1522Q622 1522 632 1516L877 1378Q937 1343 938 1281Z" />
          </g>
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
