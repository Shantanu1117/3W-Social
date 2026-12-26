import { useEffect, useState } from 'react';
import { Flame, PenLine, TrendingUp, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchTrendingHashtagsRequest } from '../services/postService';
import { fetchSuggestionsRequest, toggleFollowRequest } from '../services/socialService';
import { UserAvatar } from './UserAvatar';

export const RightSidebar = ({
  onEditProfile = null,
  refreshTrigger = 0,
  hideProfileCard = false
}) => {
  const { user, isAuthenticated, patchUser } = useAuth();
  const { showToast } = useToast();
  const [hashtags, setHashtags] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [pendingFollowIds, setPendingFollowIds] = useState(new Set());

  useEffect(() => {
    let active = true;
    const loadWidgets = async () => {
      try {
        const [tagsData, peopleData] = await Promise.all([
          fetchTrendingHashtagsRequest(5),
          fetchSuggestionsRequest(4)
        ]);
        if (active) {
          setHashtags(tagsData.hashtags || []);
          setSuggestions(peopleData.users || []);
        }
      } catch {
        return;
      }
    };
    loadWidgets();
    return () => {
      active = false;
    };
  }, [user?.id, refreshTrigger]);

  const handleFollow = async (targetUser) => {
    if (!isAuthenticated) {
      showToast('Sign in to follow people.', 'info');
      return;
    }
    setPendingFollowIds((prev) => new Set(prev).add(targetUser.id));
    try {
      const data = await toggleFollowRequest(targetUser.id);
      setSuggestions((prev) =>
        prev.map((item) =>
          item.id === targetUser.id ? { ...item, isFollowing: data.following } : item
        )
      );
      patchUser({
        followingCount: Math.max(0, (user.followingCount || 0) + (data.following ? 1 : -1))
      });
    } catch {
      showToast('Could not update follow status.', 'error');
    } finally {
      setPendingFollowIds((prev) => {
        const next = new Set(prev);
        next.delete(targetUser.id);
        return next;
      });
    }
  };

  return (
    <aside className="right-sidebar" aria-label="Profile and discovery">
      {hideProfileCard ? null : isAuthenticated ? (
        <section className="card profile-widget">
          <div className="profile-widget-cover">
            {user.coverImage && <img src={user.coverImage} alt="Profile cover" />}
          </div>
          <div className="profile-widget-body">
            <Link to={`/profile/${user.username}`} className="profile-widget-avatar-wrap">
              <UserAvatar
                username={user.displayName || user.username}
                src={user.avatar}
                size="lg"
              />
            </Link>
            <Link to={`/profile/${user.username}`} className="profile-widget-name">
              {user.displayName || user.username}
            </Link>
            <div className="profile-widget-handle">@{user.username}</div>

            <div className="profile-widget-stats">
              <div>
                <div className="profile-stat-val">{user.postsCount ?? 0}</div>
                <div className="profile-stat-lbl">Posts</div>
              </div>
              <div>
                <div className="profile-stat-val">{user.followersCount ?? 0}</div>
                <div className="profile-stat-lbl">Followers</div>
              </div>
              <div>
                <div className="profile-stat-val">{user.followingCount ?? 0}</div>
                <div className="profile-stat-lbl">Following</div>
              </div>
            </div>

            {onEditProfile ? (
              <button
                type="button"
                className="btn btn-secondary btn-full btn-sm"
                onClick={onEditProfile}
              >
                <PenLine size={14} />
                <span>Edit Profile</span>
              </button>
            ) : (
              <Link to={`/profile/${user.username}`} className="btn btn-secondary btn-full btn-sm">
                <PenLine size={14} />
                <span>Edit Profile</span>
              </Link>
            )}
          </div>
        </section>
      ) : (
        <section className="card widget-card">
          <h3 className="widget-title">Join 3W Social</h3>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Create an account to share stories, publish posts, follow creators, and message friends.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link to="/signup" className="btn btn-primary btn-full btn-sm">
              Create account
            </Link>
            <Link to="/login" className="btn btn-secondary btn-full btn-sm">
              Sign in
            </Link>
          </div>
        </section>
      )}

      <section className="card widget-card">
        <div className="widget-header">
          <h3 className="widget-title">
            <Flame size={18} color="#f97316" />
            <span>Trending Topics</span>
          </h3>
          <Link to="/explore" className="widget-link">
            See All
          </Link>
        </div>

        {hashtags.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Use #hashtags in posts to see trending topics here.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {hashtags.map((item) => (
              <Link
                key={item.tag}
                to={`/explore?tag=${encodeURIComponent(item.tag)}`}
                className="trending-item"
              >
                <div>
                  <div className="trending-tag">#{item.tag}</div>
                  <div className="trending-count">
                    {item.count} {item.count === 1 ? 'post' : 'posts'}
                  </div>
                </div>
                <TrendingUp size={16} color="var(--accent-primary)" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card widget-card">
        <div className="widget-header">
          <h3 className="widget-title">
            <Users size={18} color="var(--accent-primary)" />
            <span>People You May Know</span>
          </h3>
          <Link to="/explore?tab=people" className="widget-link">
            See All
          </Link>
        </div>

        {suggestions.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            You are all caught up on suggestions.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {suggestions.map((person) => (
              <div key={person.id} className="suggestion-item">
                <Link to={`/profile/${person.username}`} className="suggestion-info">
                  <UserAvatar
                    username={person.displayName || person.username}
                    src={person.avatar}
                    size="sm"
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="suggestion-name">{person.displayName || person.username}</div>
                    <div className="suggestion-handle">@{person.username}</div>
                  </div>
                </Link>
                <button
                  type="button"
                  className={`btn btn-xs ${person.isFollowing ? 'btn-soft' : 'btn-primary'}`}
                  onClick={() => handleFollow(person)}
                  disabled={pendingFollowIds.has(person.id)}
                >
                  {person.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
};
