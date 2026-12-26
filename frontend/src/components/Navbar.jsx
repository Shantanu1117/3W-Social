import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Hash,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  User,
  X
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { searchAllRequest } from '../services/socialService';
import { BrandLogo } from './BrandLogo';
import { UserAvatar } from './UserAvatar';

export const Navbar = ({ onComposeClick = null }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchWrapRef = useRef(null);
  const menuWrapRef = useRef(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onOutside = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (menuWrapRef.current && !menuWrapRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      return undefined;
    }
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchAllRequest(trimmed);
        setResults(data);
        setSearchOpen(true);
      } catch {
        setResults(null);
      }
    }, 260);
    return () => window.clearTimeout(timer);
  }, [query]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    if (trimmed) {
      navigate(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/explore');
    }
  };

  const handleCreate = () => {
    if (location.pathname === '/' && onComposeClick) {
      onComposeClick();
    } else {
      navigate('/', { state: { focusComposer: true } });
    }
  };

  const unreadNotifs = user?.unreadNotifications || 0;
  const unreadMsgs = user?.unreadMessages || 0;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="3W Social Home">
          <BrandLogo size={34} />
          <span className="navbar-brand-text">3W Social</span>
        </Link>

        <form ref={searchWrapRef} className="navbar-search" onSubmit={handleSearchSubmit}>
          <Search size={17} className="navbar-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="navbar-search-input"
            placeholder="Search for posts, people, or hashtags..."
            value={query}
            onFocus={() => results && setSearchOpen(true)}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search for posts, people, or hashtags"
          />
          {query && (
            <button
              type="button"
              className="navbar-search-clear"
              onClick={() => {
                setQuery('');
                setResults(null);
                setSearchOpen(false);
              }}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}

          {searchOpen && results && (
            <div className="search-dropdown">
              {results.users?.length > 0 && (
                <div className="search-dropdown-section">
                  <div className="search-dropdown-label">People</div>
                  {results.users.slice(0, 4).map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      className="search-dropdown-item"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery('');
                        navigate(`/profile/${person.username}`);
                      }}
                    >
                      <UserAvatar username={person.displayName || person.username} src={person.avatar} size="sm" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                          {person.displayName || person.username}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          @{person.username}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.hashtags?.length > 0 && (
                <div className="search-dropdown-section">
                  <div className="search-dropdown-label">Hashtags</div>
                  {results.hashtags.slice(0, 4).map((item) => (
                    <button
                      key={item.tag}
                      type="button"
                      className="search-dropdown-item"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery('');
                        navigate(`/explore?tag=${encodeURIComponent(item.tag)}`);
                      }}
                    >
                      <Hash size={16} color="var(--accent-primary)" />
                      <span style={{ fontWeight: 600 }}>#{item.tag}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {item.count} posts
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.posts?.length === 0 &&
                results.users?.length === 0 &&
                results.hashtags?.length === 0 && (
                  <div style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                    No matches for "{query}"
                  </div>
                )}

              <button
                type="submit"
                className="search-dropdown-item"
                style={{ justifyContent: 'center', color: 'var(--accent-primary)', fontWeight: 700 }}
              >
                View all results for "{query}"
              </button>
            </div>
          )}
        </form>

        <div className="navbar-actions">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="navbar-create-btn"
                onClick={handleCreate}
                title="Create post"
                aria-label="Create post"
              >
                <Plus size={20} strokeWidth={2.5} />
              </button>

              <Link
                to="/notifications"
                className="navbar-icon-btn navbar-desktop-only"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={20} />
                {unreadNotifs > 0 && (
                  <span className="notif-dot">{unreadNotifs > 9 ? '9+' : unreadNotifs}</span>
                )}
              </Link>

              <Link
                to="/messages"
                className="navbar-icon-btn navbar-desktop-only"
                aria-label="Messages"
                title="Messages"
              >
                <MessageCircle size={20} />
                {unreadMsgs > 0 && (
                  <span className="notif-dot">{unreadMsgs > 9 ? '9+' : unreadMsgs}</span>
                )}
              </Link>

              <div ref={menuWrapRef} className="user-menu-wrap">
                <button
                  type="button"
                  className="user-menu-trigger"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Open profile menu"
                  aria-expanded={menuOpen}
                >
                  <UserAvatar
                    username={user.displayName || user.username}
                    src={user.avatar}
                    size="sm"
                  />
                </button>

                {menuOpen && (
                  <div className="user-menu-dropdown">
                    <div className="user-menu-header">
                      <div className="user-menu-name">{user.displayName || user.username}</div>
                      <div className="user-menu-handle">@{user.username}</div>
                    </div>
                    <Link to={`/profile/${user.username}`} className="user-menu-item" onClick={() => setMenuOpen(false)}>
                      <User size={16} />
                      <span>Profile</span>
                    </Link>
                    <Link to="/bookmarks" className="user-menu-item" onClick={() => setMenuOpen(false)}>
                      <Bookmark size={16} />
                      <span>Bookmarks</span>
                    </Link>
                    <Link to="/settings" className="user-menu-item" onClick={() => setMenuOpen(false)}>
                      <Settings size={16} />
                      <span>Settings</span>
                    </Link>
                    <button
                      type="button"
                      className="user-menu-item danger"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Join 3W Social
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
