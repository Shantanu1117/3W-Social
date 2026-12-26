import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { PostSkeleton } from '../components/LoadingSkeletons';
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
  fetchPostByIdRequest,
  sharePostRequest,
  toggleBookmarkRequest,
  toggleLikeRequest,
  updatePostRequest,
  votePollRequest
} from '../services/postService';

export const PostDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, patchUser } = useAuth();
  const { showToast } = useToast();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPost = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPostByIdRequest(id);
      setPost(data.post);
    } catch (err) {
      setError(extractApiError(err, 'Could not load this post.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadPost();
  }, [loadPost, user?.id]);

  return (
    <MainLayout>
      <div>
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} />
          <span>Back to feed</span>
        </Link>
      </div>

      {loading ? (
        <PostSkeleton withMedia />
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={26} />}
          title="Post unavailable"
          description={error}
          action={<Link to="/" className="btn btn-primary btn-sm">Return to feed</Link>}
        />
      ) : (
        <PostCard
          post={post}
          defaultCommentsOpen
          onToggleLike={async (postId) => {
            if (!isAuthenticated) {
              showToast('Sign in to like posts.', 'info');
              return;
            }
            try {
              const data = await toggleLikeRequest(postId);
              setPost(data.post);
            } catch (err) {
              showToast(extractApiError(err, 'Could not update like.'), 'error');
            }
          }}
          onToggleBookmark={async (postId) => {
            if (!isAuthenticated) {
              showToast('Sign in to save posts.', 'info');
              return;
            }
            try {
              const data = await toggleBookmarkRequest(postId);
              setPost((prev) => ({ ...prev, bookmarkedByMe: data.bookmarked }));
              patchUser({ bookmarksCount: data.bookmarksCount });
              showToast(data.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
            } catch (err) {
              showToast(extractApiError(err, 'Could not update bookmark.'), 'error');
            }
          }}
          onShare={async (postId) => {
            try {
              await navigator.clipboard.writeText(`${window.location.origin}/posts/${postId}`);
              await sharePostRequest(postId);
              showToast('Post link copied.', 'success');
            } catch {
              showToast('Could not copy link automatically.', 'error');
            }
          }}
          onVotePoll={async (postId, optId) => {
            if (!isAuthenticated) {
              showToast('Sign in to vote.', 'info');
              return;
            }
            try {
              const data = await votePollRequest(postId, optId);
              setPost(data.post);
            } catch (err) {
              showToast(extractApiError(err, 'Could not submit vote.'), 'error');
            }
          }}
          onAddComment={async (postId, txt) => {
            try {
              const data = await addCommentRequest(postId, txt);
              setPost(data.post);
              return true;
            } catch (err) {
              showToast(extractApiError(err, 'Could not add comment.'), 'error');
              return false;
            }
          }}
          onDeleteComment={async (postId, cid) => {
            try {
              const data = await deleteCommentRequest(postId, cid);
              setPost(data.post);
              showToast('Comment deleted.', 'success', 2000);
            } catch (err) {
              showToast(extractApiError(err, 'Could not delete comment.'), 'error');
            }
          }}
          onAddReply={async (postId, cid, txt) => {
            try {
              const data = await addReplyRequest(postId, cid, txt);
              setPost(data.post);
              return true;
            } catch (err) {
              showToast(extractApiError(err, 'Could not add reply.'), 'error');
              return false;
            }
          }}
          onEditPost={async (postId, payload) => {
            try {
              const data = await updatePostRequest(postId, payload);
              setPost(data.post);
              showToast('Post updated.', 'success', 2000);
              return true;
            } catch (err) {
              showToast(extractApiError(err, 'Could not update post.'), 'error');
              return false;
            }
          }}
          onDeletePost={async (postId) => {
            try {
              await deletePostRequest(postId);
              showToast('Post deleted.', 'success');
              navigate('/', { replace: true });
              return true;
            } catch (err) {
              showToast(extractApiError(err, 'Could not delete post.'), 'error');
              return false;
            }
          }}
        />
      )}
    </MainLayout>
  );
};
