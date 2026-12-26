import {
  Bell,
  Bookmark,
  Compass,
  Home,
  MessageCircle,
  PenLine,
  Settings,
  User
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

export const LeftSidebar = ({ onComposeClick = null }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const unreadNotifs = user?.unreadNotifications || 0;
  const unreadMsgs = user?.unreadMessages || 0;

  const handleCreate = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (location.pathname === '/' && onComposeClick) {
      onComposeClick();
    } else {
      navigate('/', { state: { focusComposer: true } });
    }
  };

  return (
    <aside className="left-sidebar" aria-label="Sidebar navigation">
      <nav className="card left-nav-card">
        <NavLink to="/" end className={({ isActive }) => `left-nav-item ${isActive ? 'active' : ''}`}>
          <Home size={19} />
          <span>Home</span>
        </NavLink>

        <NavLink to="/explore" className={({ isActive }) => `left-nav-item ${isActive ? 'active' : ''}`}>
          <Compass size={19} />
          <span>Explore</span>
        </NavLink>

        <NavLink
          to={isAuthenticated ? '/notifications' : '/login'}
          className={({ isActive }) => `left-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
        >
          <Bell size={19} />
          <span>Notifications</span>
          {isAuthenticated && unreadNotifs > 0 && (
            <span className="left-nav-badge">{unreadNotifs > 99 ? '99+' : unreadNotifs}</span>
          )}
        </NavLink>

        <NavLink
          to={isAuthenticated ? '/messages' : '/login'}
          className={({ isActive }) => `left-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
        >
          <MessageCircle size={19} />
          <span>Messages</span>
          {isAuthenticated && unreadMsgs > 0 && (
            <span className="left-nav-badge">{unreadMsgs > 99 ? '99+' : unreadMsgs}</span>
          )}
        </NavLink>

        <NavLink
          to={isAuthenticated ? '/bookmarks' : '/login'}
          className={({ isActive }) => `left-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
        >
          <Bookmark size={19} />
          <span>Bookmarks</span>
        </NavLink>

        <NavLink
          to={isAuthenticated ? `/profile/${user.username}` : '/login'}
          className={({ isActive }) => `left-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
        >
          <User size={19} />
          <span>Profile</span>
        </NavLink>

        <NavLink
          to={isAuthenticated ? '/settings' : '/login'}
          className={({ isActive }) => `left-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
        >
          <Settings size={19} />
          <span>Settings</span>
        </NavLink>

        <button type="button" className="left-create-btn" onClick={handleCreate}>
          <PenLine size={17} />
          <span>Create Post</span>
        </button>
      </nav>

      <div className="brand-promo-card">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <BrandLogo size={42} />
        </div>
        <div className="brand-promo-title">3W Social</div>
        <div className="brand-promo-sub">Connect • Share • Engage</div>
        <svg className="brand-promo-wave" viewBox="0 0 280 54" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0 24C52 44 102 4 156 26C204 46 244 14 280 28V54H0V24Z"
            fill="rgba(124, 58, 237, 0.22)"
          />
          <path
            d="M0 34C64 12 128 52 192 28C232 14 260 32 280 38V54H0V34Z"
            fill="rgba(124, 58, 237, 0.34)"
          />
        </svg>
      </div>
    </aside>
  );
};
