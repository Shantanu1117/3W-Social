import { useEffect, useState } from 'react';
import { Calendar, Flag, Globe, Grid, Image, Lock, MapPin, MessageCircle, PenLine, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EditProfileModal } from '../components/EditProfileModal';
import { EmptyState } from '../components/EmptyState';
import { FeedSkeleton } from '../components/LoadingSkeletons';
import { PostCard } from '../components/PostCard';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFeed } from '../hooks/useFeed';
import { MainLayout } from '../layouts/MainLayout';
import { extractApiError } from '../services/api';
import {
  fetchFollowersRequest,
  fetchFollowingRequest,
  fetchUserProfileRequest,
  submitReportRequest,
  toggleFollowRequest
} from '../services/socialService';

export const ProfilePage = () => {
  const { username } = useParams();
  const { user, isAuthenticated, patchUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const targetIdentifier = username || user?.username;
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [tab, setTab] = useState('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [listModal, setListModal] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    if (!targetIdentifier) return;
    setLoadingProfile(true);
    fetchUserProfileRequest(targetIdentifier)
      .then((res) => setProfile(res.user))
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false));
  }, [targetIdentifier, user?.avatar, user?.coverImage, user?.displayName, user?.bio]);

  const canViewContent = Boolean(profile?.id && (!profile.isPrivate || profile.isMe || profile.isFollowing));

  const feed = useFeed({
    feed: 'latest',
    author: profile?.id || '',
    mediaOnly: tab === 'media',
    enabled: canViewContent
  });

  const handleFollow = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to follow users.', 'info');
      return;
    }
    try {
      const data = await toggleFollowRequest(profile.id);
      setProfile((prev) => ({
        ...prev,
        isFollowing: data.following,
        followersCount: data.followersCount,
        isPrivate: prev.privacy?.profileVisibility === 'followers' && !data.following && !prev.isMe
      }));
      patchUser({
        followingCount: Math.max(0, (user.followingCount || 0) + (data.following ? 1 : -1))
      });
    } catch (err) {
      showToast(extractApiError(err, 'Could not update follow status.'), 'error');
    }
  };

  const openList = async (type) => {
    if (!profile) return;
    try {
      const data =
        type === 'followers'
          ? await fetchFollowersRequest(profile.id)
          : await fetchFollowingRequest(profile.id);
      setListModal({ title: type === 'followers' ? 'Followers' : 'Following', users: data.users || [] });
    } catch (err) {
      showToast(extractApiError(err, 'Unable to load list.'), 'error');
    }
  };

  const handleReportUser = async (e) => {
    e.preventDefault();
    if (!profile || !reportReason.trim()) return;
    try {
      await submitReportRequest({
        targetType: 'user',
        targetId: profile.id,
        reason: reportReason.trim()
      });
      showToast('Report submitted.', 'success');
      setReportOpen(false);
      setReportReason('');
    } catch (err) {
      showToast(extractApiError(err, 'Could not submit report.'), 'error');
    }
  };

  return (
    <MainLayout hideProfileCard={Boolean(profile?.isMe)}>
      {loadingProfile ? (
        <FeedSkeleton />
      ) : !profile ? (
        <EmptyState title="Profile not found" description="This user does not exist." />
      ) : (
        <>
          <section className="card profile-hero-card">
            <div className="profile-hero-cover">
              {profile.coverImage && <img src={profile.coverImage} alt="Cover" />}
            </div>
            <div className="profile-hero-body">
              <div className="profile-hero-top">
                <div className="profile-hero-avatar">
                  <UserAvatar
                    username={profile.displayName || profile.username}
                    src={profile.avatar}
                    size="xl"
                  />
                </div>
                <div className="profile-hero-actions">
                  {profile.isMe ? (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
                      <PenLine size={14} />
                      <span>Edit Profile</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`btn btn-sm ${profile.isFollowing ? 'btn-soft' : 'btn-primary'}`}
                        onClick={handleFollow}
                      >
                        {profile.isFollowing ? 'Following' : 'Follow'}
                      </button>
                      {isAuthenticated && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => navigate('/messages', { state: { recipientId: profile.id } })}
                          >
                            <MessageCircle size={14} />
                            <span>Message</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Report user"
                            aria-label="Report user"
                            onClick={() => setReportOpen(true)}
                          >
                            <Flag size={15} />
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>

              <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                {profile.displayName || profile.username}
              </h1>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>@{profile.username}</div>
              {profile.bio && (
                <p style={{ marginTop: '8px', fontSize: '0.93rem', lineHeight: 1.55 }}>{profile.bio}</p>
              )}

              <div className="profile-hero-meta">
                {profile.location && (
                  <span>
                    <MapPin size={14} />
                    {profile.location}
                  </span>
                )}
                {profile.website && (
                  <a href={profile.website} target="_blank" rel="noopener noreferrer">
                    <Globe size={14} />
                    {profile.website}
                  </a>
                )}
                <span>
                  <Calendar size={14} />
                  Joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                </span>
              </div>

              <div className="profile-stats-row">
                <span className="profile-stat-btn">
                  <strong>{profile.postsCount}</strong> Posts
                </span>
                <button type="button" className="profile-stat-btn" onClick={() => openList('followers')}>
                  <strong>{profile.followersCount}</strong> Followers
                </button>
                <button type="button" className="profile-stat-btn" onClick={() => openList('following')}>
                  <strong>{profile.followingCount}</strong> Following
                </button>
              </div>
            </div>
          </section>

          {!canViewContent ? (
            <EmptyState
              icon={<Lock size={26} />}
              title="This account is private"
              description="Follow this user to view their posts, bio, and followers list."
            />
          ) : (
            <>
              <div className="feed-tabs-card" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                <button
                  type="button"
                  className={`feed-tab-btn ${tab === 'posts' ? 'active' : ''}`}
                  onClick={() => setTab('posts')}
                >
                  <Grid size={15} />
                  <span>Posts</span>
                </button>
                <button
                  type="button"
                  className={`feed-tab-btn ${tab === 'media' ? 'active' : ''}`}
                  onClick={() => setTab('media')}
                >
                  <Image size={15} />
                  <span>Media</span>
                </button>
              </div>

              {feed.loading ? (
                <FeedSkeleton />
              ) : feed.posts.length === 0 ? (
                <EmptyState
                  title={tab === 'media' ? 'No media posts yet' : 'No posts yet'}
                  description={
                    tab === 'media'
                      ? 'Photos and videos will appear here.'
                      : 'Posts published by this account appear here.'
                  }
                />
              ) : (
                <>
                  {feed.posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onToggleLike={feed.handleToggleLike}
                      onToggleBookmark={feed.handleToggleBookmark}
                      onShare={feed.handleShare}
                      onVotePoll={feed.handleVotePoll}
                      onAddComment={feed.handleAddComment}
                      onDeleteComment={feed.handleDeleteComment}
                      onAddReply={feed.handleAddReply}
                      onEditPost={feed.handleEditPost}
                      onDeletePost={feed.handleDeletePost}
                    />
                  ))}
                  {feed.pagination.hasMore && (
                    <div className="load-more-wrap">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={feed.loadMore}
                        disabled={feed.loadingMore}
                      >
                        {feed.loadingMore ? <span className="spinner" /> : 'Load more posts'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}

      {editOpen && (
        <EditProfileModal
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => setProfile((prev) => ({ ...prev, ...updated }))}
        />
      )}

      {listModal && (
        <div className="modal-backdrop" onClick={() => setListModal(null)}>
          <div className="modal-card" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{listModal.title}</h2>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setListModal(null)}>
                <X size={18} />
              </button>
            </div>
            {listModal.users.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>No users here yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {listModal.users.map((u) => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    className="search-dropdown-item"
                    onClick={() => setListModal(null)}
                  >
                    <UserAvatar username={u.displayName || u.username} src={u.avatar} size="sm" />
                    <div>
                      <div style={{ fontWeight: 700 }}>{u.displayName || u.username}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>@{u.username}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {reportOpen && (
        <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
          <form className="modal-card" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()} onSubmit={handleReportUser}>
            <div className="modal-header">
              <h3 className="modal-title">Report @{profile?.username}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setReportOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="report-user-reason">Reason</label>
              <textarea
                id="report-user-reason"
                className="textarea"
                placeholder="Tell us why you are reporting this account..."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReportOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger btn-sm">
                Submit report
              </button>
            </div>
          </form>
        </div>
      )}
    </MainLayout>
  );
};
