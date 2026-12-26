import { useEffect, useState } from 'react';
import { Compass, Hash, Search, TrendingUp, Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedSkeleton } from '../components/LoadingSkeletons';
import { PostCard } from '../components/PostCard';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFeed } from '../hooks/useFeed';
import { MainLayout } from '../layouts/MainLayout';
import { fetchTrendingHashtagsRequest } from '../services/postService';
import { searchUsersRequest, toggleFollowRequest } from '../services/socialService';

export const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, user, patchUser } = useAuth();
  const { showToast } = useToast();

  const initialQ = searchParams.get('q') || '';
  const initialTag = searchParams.get('tag') || '';
  const initialTab = searchParams.get('tab') || (initialTag ? 'posts' : 'posts');

  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState(initialQ);
  const [activeTag, setActiveTag] = useState(initialTag);
  const [hashtags, setHashtags] = useState([]);
  const [people, setPeople] = useState([]);
  const [peopleLoading, setPeopleLoading] = useState(false);

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setActiveTag(searchParams.get('tag') || '');
    if (searchParams.get('tab')) setTab(searchParams.get('tab'));
  }, [searchParams]);

  useEffect(() => {
    fetchTrendingHashtagsRequest(12)
      .then((d) => setHashtags(d.hashtags || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPeopleLoading(true);
    searchUsersRequest(query)
      .then((d) => setPeople(d.users || []))
      .catch(() => {})
      .finally(() => setPeopleLoading(false));
  }, [query]);

  const feed = useFeed({
    feed: activeTag || query ? 'latest' : 'trending',
    searchQuery: query,
    hashtag: activeTag
  });

  const handleFollow = async (target) => {
    if (!isAuthenticated) {
      showToast('Sign in to follow people.', 'info');
      return;
    }
    try {
      const data = await toggleFollowRequest(target.id);
      setPeople((prev) =>
        prev.map((p) => (p.id === target.id ? { ...p, isFollowing: data.following } : p))
      );
      patchUser({
        followingCount: Math.max(0, (user.followingCount || 0) + (data.following ? 1 : -1))
      });
    } catch {
      showToast('Could not update follow status.', 'error');
    }
  };

  return (
    <MainLayout>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Compass size={22} color="var(--accent-primary)" />
            <span>Explore</span>
          </h1>
          <p className="page-subtitle">Discover trending posts, hashtags, and creators on 3W Social.</p>
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '1', maxWidth: '340px' }}>
          <Search size={16} className="navbar-search-icon" />
          <input
            type="search"
            className="navbar-search-input"
            placeholder="Filter posts, people, tags..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }}
          />
        </div>
      </section>

      {activeTag && (
        <div className="alert alert-info" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            Showing posts tagged <strong>#{activeTag}</strong>
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={() => {
              setActiveTag('');
              setSearchParams({});
            }}
          >
            Clear tag
          </button>
        </div>
      )}

      <div className="feed-tabs-card" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <button
          type="button"
          className={`feed-tab-btn ${tab === 'posts' ? 'active' : ''}`}
          onClick={() => setTab('posts')}
        >
          <TrendingUp size={15} />
          <span>Posts</span>
        </button>
        <button
          type="button"
          className={`feed-tab-btn ${tab === 'people' ? 'active' : ''}`}
          onClick={() => setTab('people')}
        >
          <Users size={15} />
          <span>People</span>
        </button>
        <button
          type="button"
          className={`feed-tab-btn ${tab === 'hashtags' ? 'active' : ''}`}
          onClick={() => setTab('hashtags')}
        >
          <Hash size={15} />
          <span>Hashtags</span>
        </button>
      </div>

      {tab === 'hashtags' ? (
        hashtags.length === 0 ? (
          <EmptyState
            icon={<Hash size={26} />}
            title="No hashtags yet"
            description="Add #hashtags to your posts to spark trending topics."
          />
        ) : (
          <div className="explore-tags-grid">
            {hashtags.map((item) => (
              <button
                key={item.tag}
                type="button"
                className="explore-tag-card"
                onClick={() => {
                  setActiveTag(item.tag);
                  setTab('posts');
                  setSearchParams({ tag: item.tag });
                }}
              >
                <span className="trending-tag">#{item.tag}</span>
                <span className="trending-count">{item.count} {item.count === 1 ? 'post' : 'posts'}</span>
              </button>
            ))}
          </div>
        )
      ) : tab === 'people' ? (
        peopleLoading ? (
          <FeedSkeleton />
        ) : people.length === 0 ? (
          <EmptyState
            icon={<Users size={26} />}
            title="No people found"
            description="Try searching with a different name or username."
          />
        ) : (
          <div className="people-grid">
            {people.map((person) => (
              <div key={person.id} className="card person-card">
                <Link to={`/profile/${person.username}`}>
                  <UserAvatar
                    username={person.displayName || person.username}
                    src={person.avatar}
                    size="lg"
                  />
                </Link>
                <Link to={`/profile/${person.username}`} className="post-author-name">
                  {person.displayName || person.username}
                </Link>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>@{person.username}</span>
                {person.bio && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{person.bio}</p>
                )}
                {user?.id !== person.id && (
                  <button
                    type="button"
                    className={`btn btn-xs btn-full ${person.isFollowing ? 'btn-soft' : 'btn-primary'}`}
                    onClick={() => handleFollow(person)}
                  >
                    {person.isFollowing ? 'Following' : 'Follow'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      ) : feed.loading ? (
        <FeedSkeleton />
      ) : feed.posts.length === 0 ? (
        <EmptyState
          title="No matching posts"
          description="Try a different keyword or browse Trending hashtags."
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
    </MainLayout>
  );
};
