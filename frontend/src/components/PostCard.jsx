import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Flag,
  Globe,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Share2,
  Trash2,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { submitReportRequest } from '../services/socialService';
import { formatFullDate, formatRelativeTime } from '../utils/formatters';
import { CommentSection } from './CommentSection';
import { PostImage } from './PostImage';
import { UserAvatar } from './UserAvatar';

const renderFormattedText = (text) => {
  if (!text) return null;
  const parts = text.split(/(#[a-zA-Z0-9_]{2,40})/g);
  return parts.map((part, idx) => {
    if (part.startsWith('#')) {
      const tag = part.slice(1).toLowerCase();
      return (
        <Link key={idx} to={`/explore?tag=${encodeURIComponent(tag)}`} className="post-hashtag">
          {part}
        </Link>
      );
    }
    return <span key={idx}>{part}</span>;
  });
};

export const PostCard = ({
  post,
  onToggleLike,
  onToggleBookmark,
  onShare,
  onVotePoll,
  onAddComment,
  onDeleteComment = null,
  onAddReply,
  onEditPost,
  onDeletePost,
  defaultCommentsOpen = false
}) => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const menuRef = useRef(null);

  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const isOwner = Boolean(isAuthenticated && user && post.author?.id === user.id);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!onEditPost) return;
    setSavingEdit(true);
    const ok = await onEditPost(post.id, { text: editText });
    setSavingEdit(false);
    if (ok) setEditing(false);
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    try {
      await submitReportRequest({
        targetType: 'post',
        targetId: post.id,
        reason: reportReason.trim()
      });
      showToast('Report submitted.', 'success');
      setReportOpen(false);
      setReportReason('');
    } catch {
      showToast('Could not submit report.', 'error');
    }
  };

  const handleCopyLink = async () => {
    setMenuOpen(false);
    if (onShare) {
      await onShare(post.id);
      return;
    }
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`);
      showToast('Post link copied.', 'success');
    } catch {
      showToast('Could not copy link.', 'error');
    }
  };

  return (
    <>
      <article className="card post-card">
        <header className="post-header">
          <div className="post-author-row">
            <Link to={`/profile/${post.author?.username}`}>
              <UserAvatar
                username={post.author?.displayName || post.author?.username}
                src={post.author?.avatar}
                size="md"
              />
            </Link>
            <div className="post-author-meta">
              <div className="post-author-line">
                <Link to={`/profile/${post.author?.username}`} className="post-author-name">
                  {post.author?.displayName || post.author?.username}
                </Link>
                {post.feeling && <span className="post-feeling-tag">is feeling {post.feeling}</span>}
              </div>
              <div className="post-author-sub">
                <Link
                  to={`/posts/${post.id}`}
                  className="post-timestamp"
                  title={formatFullDate(post.createdAt)}
                >
                  <time dateTime={post.createdAt}>{formatRelativeTime(post.createdAt)}</time>
                </Link>
                <span>•</span>
                <Globe size={12} aria-label="Public post" />
              </div>
            </div>
          </div>

          <div ref={menuRef} className="post-menu-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Post options"
            >
              <MoreHorizontal size={18} />
            </button>

            {menuOpen && (
              <div className="post-menu-dropdown">
                <button type="button" className="user-menu-item" onClick={handleCopyLink}>
                  <Link2 size={15} />
                  <span>Copy link</span>
                </button>
                {isOwner && onEditPost && (
                  <button
                    type="button"
                    className="user-menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditText(post.text || '');
                      setEditing(true);
                    }}
                  >
                    <PenLine size={15} />
                    <span>Edit post</span>
                  </button>
                )}
                {isOwner && onDeletePost && (
                  <button
                    type="button"
                    className="user-menu-item danger"
                    onClick={() => {
                      setMenuOpen(false);
                      setConfirmDelete(true);
                    }}
                  >
                    <Trash2 size={15} />
                    <span>Delete post</span>
                  </button>
                )}
                {!isOwner && isAuthenticated && (
                  <button
                    type="button"
                    className="user-menu-item danger"
                    onClick={() => {
                      setMenuOpen(false);
                      setReportOpen(true);
                    }}
                  >
                    <Flag size={15} />
                    <span>Report post</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {editing ? (
          <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <textarea
              className="textarea"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              maxLength={2000}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary btn-xs" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-xs" disabled={savingEdit}>
                {savingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        ) : (
          post.text && <p className="post-text">{renderFormattedText(post.text)}</p>
        )}

        {post.linkUrl && (
          <a href={post.linkUrl} target="_blank" rel="noopener noreferrer" className="post-link-preview">
            <ExternalLink size={16} style={{ flexShrink: 0 }} />
            <span>{post.linkUrl}</span>
          </a>
        )}

        {post.poll && post.poll.options?.length >= 2 && (
          <div className="poll-card">
            {post.poll.question && <div className="poll-question">{post.poll.question}</div>}
            {post.poll.options.map((opt) => {
              const pct = post.poll.totalVotes > 0
                ? Math.round((opt.votesCount / post.poll.totalVotes) * 100)
                : 0;
              const isVoted = post.poll.userVotedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  className={`poll-option ${isVoted ? 'voted' : ''}`}
                  onClick={() => onVotePoll && onVotePoll(post.id, opt.id)}
                >
                  <span
                    className="poll-option-bar"
                    style={{ width: `${post.poll.userVotedOptionId ? pct : 0}%` }}
                  />
                  <span className="poll-option-text">{opt.text}</span>
                  {post.poll.userVotedOptionId && (
                    <span className="poll-option-pct">{pct}%</span>
                  )}
                </button>
              );
            })}
            <span className="poll-meta">
              {post.poll.totalVotes} {post.poll.totalVotes === 1 ? 'vote' : 'votes'}
            </span>
          </div>
        )}

        {post.imageUrl && post.mediaType === 'video' && (
          <div className="post-media">
            <video src={post.imageUrl} controls className="post-media-video" preload="metadata" />
          </div>
        )}

        {post.imageUrl && post.mediaType !== 'video' && (
          <PostImage
            src={post.imageUrl}
            alt={post.text ? `Image by ${post.author?.username}` : `Post photo by ${post.author?.username}`}
          />
        )}

        <div className="post-actions">
          <button
            type="button"
            className={`post-action-btn ${post.likedByMe ? 'liked' : ''}`}
            onClick={() => onToggleLike(post.id)}
            aria-pressed={post.likedByMe}
          >
            <Heart size={18} fill={post.likedByMe ? 'currentColor' : 'none'} />
            <span>{post.likesCount > 0 ? post.likesCount : 'Like'}</span>
          </button>

          <button
            type="button"
            className={`post-action-btn ${commentsOpen ? 'active' : ''}`}
            onClick={() => setCommentsOpen((prev) => !prev)}
            aria-expanded={commentsOpen}
          >
            <MessageCircle size={18} />
            <span>{post.commentsCount > 0 ? post.commentsCount : 'Comment'}</span>
          </button>

          <button type="button" className="post-action-btn" onClick={handleCopyLink}>
            <Share2 size={17} />
            <span>Share</span>
          </button>

          <button
            type="button"
            className={`post-action-btn ${post.bookmarkedByMe ? 'saved' : ''}`}
            onClick={() => onToggleBookmark && onToggleBookmark(post.id)}
            aria-pressed={post.bookmarkedByMe}
          >
            <Bookmark size={17} fill={post.bookmarkedByMe ? 'currentColor' : 'none'} />
            <span>{post.bookmarkedByMe ? 'Saved' : 'Save'}</span>
          </button>
        </div>

        {commentsOpen && (
          <CommentSection
            postId={post.id}
            postAuthorId={post.author?.id || ''}
            comments={post.comments}
            onAddComment={onAddComment}
            onAddReply={onAddReply}
            onDeleteComment={onDeleteComment}
          />
        )}
      </article>

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(false)}>
          <div className="modal-card" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete post?</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setConfirmDelete(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              This will permanently remove your post and its comments.
            </p>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={async () => {
                  await onDeletePost(post.id);
                  setConfirmDelete(false);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {reportOpen && (
        <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
          <form className="modal-card" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()} onSubmit={handleReportSubmit}>
            <div className="modal-header">
              <h3 className="modal-title">Report post</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setReportOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`report-${post.id}`}>Reason</label>
              <textarea
                id={`report-${post.id}`}
                className="textarea"
                placeholder="Tell us why you are reporting this post..."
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
    </>
  );
};
