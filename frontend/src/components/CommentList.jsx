import { useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatFullDate, formatRelativeTime } from '../utils/formatters';
import { UserAvatar } from './UserAvatar';

export const CommentList = ({ postId, postAuthorId, comments, onAddReply, onDeleteComment }) => {
  const { user, isAuthenticated } = useAuth();
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  if (!comments || comments.length === 0) {
    return <p className="comments-empty">No comments yet. Start the conversation below.</p>;
  }

  const submitReply = async (e, commentId) => {
    e.preventDefault();
    if (!replyText.trim() || !onAddReply) return;
    setSending(true);
    const ok = await onAddReply(postId, commentId, replyText.trim());
    if (ok) {
      setReplyText('');
      setReplyingTo(null);
    }
    setSending(false);
  };

  return (
    <div className="comments-list">
      {comments.map((comment) => {
        const canDelete = Boolean(
          isAuthenticated &&
            user &&
            (user.id === comment.userId || user.id === postAuthorId) &&
            onDeleteComment
        );
        return (
          <div key={comment.id} className="comment-block">
            <div className="comment-item">
              <UserAvatar username={comment.displayName || comment.username} src={comment.avatar} size="sm" />
              <div className="comment-bubble">
                <div className="comment-header">
                  <span className="comment-author">{comment.displayName || comment.username}</span>
                  <time className="comment-time" dateTime={comment.createdAt} title={formatFullDate(comment.createdAt)}>
                    {formatRelativeTime(comment.createdAt)}
                  </time>
                </div>
                <p className="comment-text">{comment.text}</p>
              </div>
            </div>

            {(isAuthenticated && onAddReply) || canDelete ? (
              <div className="comment-meta-actions">
                {isAuthenticated && onAddReply && (
                  <button
                    type="button"
                    className="comment-reply-btn"
                    onClick={() => {
                      setReplyingTo(replyingTo === comment.id ? null : comment.id);
                      setReplyText('');
                    }}
                  >
                    {replyingTo === comment.id ? 'Cancel' : 'Reply'}
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="comment-reply-btn"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--danger)' }}
                    onClick={() => onDeleteComment(postId, comment.id)}
                  >
                    <Trash2 size={12} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            ) : null}

            {comment.replies?.length > 0 && (
              <div className="replies-list">
                {comment.replies.map((reply) => (
                  <div key={reply.id} className="comment-item">
                    <UserAvatar username={reply.displayName || reply.username} src={reply.avatar} size="xs" />
                    <div className="comment-bubble">
                      <div className="comment-header">
                        <span className="comment-author">{reply.displayName || reply.username}</span>
                        <time className="comment-time" dateTime={reply.createdAt}>
                          {formatRelativeTime(reply.createdAt)}
                        </time>
                      </div>
                      <p className="comment-text">{reply.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {replyingTo === comment.id && (
              <form
                className="comment-form"
                style={{ marginLeft: '40px' }}
                onSubmit={(e) => submitReply(e, comment.id)}
              >
                <input
                  type="text"
                  className="comment-input"
                  placeholder={`Reply to ${comment.displayName || comment.username}...`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  disabled={sending}
                  autoFocus
                />
                <button type="submit" className="btn btn-primary btn-xs" disabled={!replyText.trim() || sending}>
                  <Send size={13} />
                </button>
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
};
