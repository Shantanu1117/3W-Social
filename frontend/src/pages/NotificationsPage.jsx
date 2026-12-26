import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Heart, MessageCircle, Reply, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedSkeleton } from '../components/LoadingSkeletons';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { MainLayout } from '../layouts/MainLayout';
import {
  fetchNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest
} from '../services/socialService';
import { formatRelativeTime } from '../utils/formatters';

const TypeIcon = ({ type }) => {
  if (type === 'like') return <Heart size={15} />;
  if (type === 'comment') return <MessageCircle size={15} />;
  if (type === 'reply') return <Reply size={15} />;
  if (type === 'follow') return <UserPlus size={15} />;
  return <Bell size={15} />;
};

export const NotificationsPage = () => {
  const { patchUser } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchNotificationsRequest();
      setItems(data.notifications || []);
      patchUser({ unreadNotifications: data.unreadCount || 0 });
    } catch {
      return;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsReadRequest();
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      patchUser({ unreadNotifications: 0 });
    } catch {
      return;
    }
  };

  const handleOpen = async (item) => {
    if (!item.read) {
      try {
        const res = await markNotificationReadRequest(item.id);
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        patchUser({ unreadNotifications: res.unreadCount });
      } catch {
        return;
      }
    }
    if (item.type === 'message') navigate('/messages');
    else if (item.postId) navigate(`/posts/${item.postId}`);
    else if (item.actor?.username) navigate(`/profile/${item.actor.username}`);
  };

  return (
    <MainLayout>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Stay updated on likes, comments, replies, follows, and messages.</p>
        </div>
        {items.some((i) => !i.read) && (
          <button type="button" className="btn btn-soft btn-sm" onClick={handleMarkAll}>
            <CheckCheck size={15} />
            <span>Mark all read</span>
          </button>
        )}
      </section>

      {loading ? (
        <FeedSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell size={26} />}
          title="No notifications yet"
          description="When someone interacts with your posts or follows you, it will appear here."
        />
      ) : (
        <section className="card notif-list">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`notif-item ${item.read ? '' : 'unread'}`}
              onClick={() => handleOpen(item)}
            >
              <span className="notif-icon-badge">
                <TypeIcon type={item.type} />
              </span>
              <UserAvatar
                username={item.actor?.displayName || item.actor?.username || 'User'}
                src={item.actor?.avatar || ''}
                size="sm"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                  {item.message}
                </p>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
            </button>
          ))}
        </section>
      )}
    </MainLayout>
  );
};
