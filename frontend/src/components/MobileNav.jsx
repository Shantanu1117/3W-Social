import { Compass, Home, MessageCircle, PlusSquare, User } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const MobileNav = ({ onComposeClick = null }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <NavLink to="/" end className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
        <Home size={20} />
        <span>Home</span>
      </NavLink>

      <NavLink to="/explore" className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}>
        <Compass size={20} />
        <span>Explore</span>
      </NavLink>

      <button type="button" className="mobile-nav-item" onClick={handleCreate}>
        <PlusSquare size={22} color="var(--accent-primary)" />
        <span>Create</span>
      </button>

      <NavLink
        to={isAuthenticated ? '/messages' : '/login'}
        className={({ isActive }) => `mobile-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
      >
        <MessageCircle size={20} />
        {isAuthenticated && unreadMsgs > 0 && <span className="notif-dot">{unreadMsgs}</span>}
        <span>Inbox</span>
      </NavLink>

      <NavLink
        to={isAuthenticated ? `/profile/${user.username}` : '/login'}
        className={({ isActive }) => `mobile-nav-item ${isActive && isAuthenticated ? 'active' : ''}`}
      >
        <User size={20} />
        <span>Profile</span>
      </NavLink>
    </nav>
  );
};
