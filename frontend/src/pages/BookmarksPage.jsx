import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { FeedSkeleton } from '../components/LoadingSkeletons';
import { PostCard } from '../components/PostCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { extractApiError } from '../services/api';
import {
  addCommentRequest,
  addReplyRequest,
  deleteCommentRequest,
  deletePostRequest,
  sharePostRequest,
  toggleBookmarkRequest,
  toggleLikeRequest,
  updatePostRequest,
  votePollRequest
} from '../services/postService';
import { fetchBookmarksRequest } from '../services/socialService';

export const BookmarksPage = () => {
  const { patchUser } = useAuth();
  const { showToast } = useToast();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookmarksRequest()
      .then((d) => setPosts(d.posts || []))
      .catch((err) => showToast(extractApiError(err, 'Could not load bookmarks.'), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const replace = (updated) =>
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  return (
    <MainLayout>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title">Bookmarks</h1>
          <p className="page-subtitle">Posts you saved for later reading and reference.</p>
        </div>
      </section>

      {loading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={26} />}
          title="No bookmarks yet"
          description="Tap the Save button on any post in the feed to keep it right here."
          action={<Link to="/" className="btn btn-primary btn-sm">Explore feed</Link>}
        />
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onToggleLike={async (id) => {
              try {
                replace((await toggleLikeRequest(id)).post);
              } catch (err) {
                showToast(extractApiError(err, 'Could not update like.'), 'error');
              }
            }}
            onToggleBookmark={async (id) => {
              try {
                const res = await toggleBookmarkRequest(id);
                patchUser({ bookmarksCount: res.bookmarksCount });
                if (!res.bookmarked) setPosts((prev) => prev.filter((p) => p.id !== id));
                showToast(res.bookmarked ? 'Saved.' : 'Removed from bookmarks.', 'success', 2000);
              } catch (err) {
                showToast(extractApiError(err, 'Could not update bookmark.'), 'error');
              }
            }}
            onShare={async (id) => {
              try {
                await navigator.clipboard.writeText(`${window.location.origin}/posts/${id}`);
                await sharePostRequest(id);
                showToast('Post link copied.', 'success', 2000);
              } catch {
                showToast('Could not copy link automatically.', 'error');
              }
            }}
            onVotePoll={async (id, optId) => {
              try {
                replace((await votePollRequest(id, optId)).post);
              } catch (err) {
                showToast(extractApiError(err, 'Could not submit vote.'), 'error');
              }
            }}
            onAddComment={async (id, txt) => {
              try {
                replace((await addCommentRequest(id, txt)).post);
                return true;
              } catch (err) {
                showToast(extractApiError(err, 'Could not add comment.'), 'error');
                return false;
              }
            }}
            onDeleteComment={async (id, cid) => {
              try {
                replace((await deleteCommentRequest(id, cid)).post);
                showToast('Comment deleted.', 'success', 2000);
              } catch (err) {
                showToast(extractApiError(err, 'Could not delete comment.'), 'error');
              }
            }}
            onAddReply={async (id, cid, txt) => {
              try {
                replace((await addReplyRequest(id, cid, txt)).post);
                return true;
              } catch (err) {
                showToast(extractApiError(err, 'Could not add reply.'), 'error');
                return false;
              }
            }}
            onEditPost={async (id, payload) => {
              try {
                replace((await updatePostRequest(id, payload)).post);
                showToast('Post updated.', 'success', 2000);
                return true;
              } catch (err) {
                showToast(extractApiError(err, 'Could not update post.'), 'error');
                return false;
              }
            }}
            onDeletePost={async (id) => {
              try {
                await deletePostRequest(id);
                setPosts((prev) => prev.filter((p) => p.id !== id));
                showToast('Post deleted.', 'success', 2000);
                return true;
              } catch (err) {
                showToast(extractApiError(err, 'Could not delete post.'), 'error');
                return false;
              }
            }}
          />
        ))
      )}
    </MainLayout>
  );
};
