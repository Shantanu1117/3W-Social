import { useState } from 'react';
import { Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MAX_COMMENT_LENGTH } from '../utils/validation';
import { CommentList } from './CommentList';
import { UserAvatar } from './UserAvatar';

export const CommentSection = ({
  postId,
  postAuthorId = '',
  comments,
  onAddComment,
  onAddReply = null,
  onDeleteComment = null
}) => {
  const { user, isAuthenticated } = useAuth();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Please write a comment before sending.');
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setError(`Comments must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      return;
    }

    setError('');
    setSubmitting(true);
    const previous = text;
    setText('');
    const success = await onAddComment(postId, trimmed);
    if (!success) setText(previous);
    setSubmitting(false);
  };

  return (
    <div className="comments-section">
      <CommentList
        postId={postId}
        postAuthorId={postAuthorId}
        comments={comments}
        onAddReply={onAddReply}
        onDeleteComment={onDeleteComment}
      />

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} noValidate>
          <div className="comment-form">
            <UserAvatar username={user.displayName || user.username} src={user.avatar} size="sm" />
            <input
              type="text"
              className="comment-input"
              placeholder="Write a comment..."
              value={text}
              maxLength={MAX_COMMENT_LENGTH}
              onChange={(event) => {
                setText(event.target.value);
                if (error) setError('');
              }}
              disabled={submitting}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={!text.trim() || submitting}
              aria-label="Send comment"
            >
              {submitting ? <span className="spinner" /> : <Send size={14} />}
            </button>
          </div>
          {error && <p className="field-error" style={{ marginTop: '6px', marginLeft: '40px' }}>{error}</p>}
        </form>
      ) : (
        <p className="comment-signin-prompt">
          <Link to="/login">Sign in</Link> or <Link to="/signup">create an account</Link> to join this discussion.
        </p>
      )}
    </div>
  );
};
