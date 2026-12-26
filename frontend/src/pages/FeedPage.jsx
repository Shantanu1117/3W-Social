import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Clock, Flame, MessageSquare, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedSkeleton } from '../components/LoadingSkeletons';
import { PostCard } from '../components/PostCard';
import { PostComposer } from '../components/PostComposer';
import { StoriesBar } from '../components/StoriesBar';
import { useAuth } from '../context/AuthContext';
import { useFeed } from '../hooks/useFeed';
import { MainLayout } from '../layouts/MainLayout';

const FEED_TABS = [
  { key: 'forYou', label: 'For You', icon: null },
  { key: 'following', label: 'Following', icon: MessageSquare },
  { key: 'trending', label: 'Trending', icon: Flame },
  { key: 'latest', label: 'Latest', icon: Clock }
];

export const FeedPage = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const composerRef = useRef(null);
  const composerCardRef = useRef(null);
  const highlightTimerRef = useRef(null);

  const [feedTab, setFeedTab] = useState('forYou');
  const [composerHighlighted, setComposerHighlighted] = useState(false);
  const [sidebarTrigger, setSidebarTrigger] = useState(0);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const handleComposeFocus = () => {
    if (composerCardRef.current) {
      composerCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (composerRef.current) {
      composerRef.current.focus({ preventScroll: true });
    }
    setComposerHighlighted(false);
    window.requestAnimationFrame(() => setComposerHighlighted(true));
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setComposerHighlighted(false), 1400);
  };

  useEffect(() => {
    if (location.state?.focusComposer && isAuthenticated) {
      handleComposeFocus();
    }
  }, [location.state, isAuthenticated]);

  const {
    posts,
    pagination,
    loading,
    loadingMore,
    error,
    refresh,
    loadMore,
    prependPost,
    handleToggleLike,
    handleToggleBookmark,
    handleShare,
    handleVotePoll,
    handleAddComment,
    handleDeleteComment,
    handleAddReply,
    handleEditPost,
    handleDeletePost
  } = useFeed({ feed: feedTab });

  return (
    <MainLayout onComposeClick={handleComposeFocus} refreshSidebarTrigger={sidebarTrigger}>
      {isAuthenticated ? (
        <PostComposer
          cardRef={composerCardRef}
          textareaRef={composerRef}
          highlighted={composerHighlighted}
          onPostCreated={(newPost) => {
            prependPost(newPost);
            setSidebarTrigger((n) => n + 1);
          }}
        />
      ) : (
        <section className="card guest-banner">
          <div>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>Welcome to 3W Social</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Connect, share stories, create polls, and join real conversations.
            </p>
          </div>
          <div className="guest-banner-actions">
            <Link to="/signup" className="btn btn-primary btn-sm">Create account</Link>
            <Link to="/login" className="btn btn-secondary btn-sm">Sign in</Link>
          </div>
        </section>
      )}

      <StoriesBar />

      <div className="feed-tabs-card" role="tablist" aria-label="Feed tabs">
        {FEED_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={feedTab === tab.key}
              className={`feed-tab-btn ${feedTab === tab.key ? 'active' : ''}`}
              onClick={() => setFeedTab(tab.key)}
            >
              {Icon && <Icon size={15} />}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <FeedSkeleton />
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={26} />}
          title="Could not load the feed"
          description={error}
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={refresh}>
              Try again
            </button>
          }
        />
      ) : posts.length === 0 ? (
        feedTab === 'following' ? (
          <EmptyState
            icon={<Sparkles size={26} />}
            title="Your Following feed is quiet"
            description={
              isAuthenticated
                ? 'Follow people from People You May Know or Explore to see their latest posts here.'
                : 'Sign in to follow creators and personalize your feed.'
            }
            action={
              isAuthenticated ? (
                <Link to="/explore?tab=people" className="btn btn-primary btn-sm">
                  Find people to follow
                </Link>
              ) : (
                <Link to="/login" className="btn btn-primary btn-sm">
                  Sign in
                </Link>
              )
            }
          />
        ) : (
          <EmptyState
            title="No posts yet"
            description="Be the first to share an update, photo, video, link, or poll with the community."
            action={
              isAuthenticated ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={handleComposeFocus}>
                  Create first post
                </button>
              ) : (
                <Link to="/signup" className="btn btn-primary btn-sm">Join and post</Link>
              )
            }
          />
        )
      ) : (
        <>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onShare={handleShare}
              onVotePoll={handleVotePoll}
              onAddComment={handleAddComment}
              onDeleteComment={handleDeleteComment}
              onAddReply={handleAddReply}
              onEditPost={handleEditPost}
              onDeletePost={handleDeletePost}
            />
          ))}

          {pagination.hasMore ? (
            <div className="load-more-wrap">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={loadMore}
                disabled={loadingMore}
              >
                {loadingMore ? <span className="spinner" /> : 'Load more posts'}
              </button>
            </div>
          ) : (
            <p className="feed-end">You have reached the end of the feed.</p>
          )}
        </>
      )}
    </MainLayout>
  );
};
