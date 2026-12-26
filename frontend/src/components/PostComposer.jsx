import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Image,
  Link2,
  Plus,
  Send,
  Smile,
  Trash2,
  Video,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { createPostRequest } from '../services/postService';
import { MAX_POST_TEXT_LENGTH, isValidHttpUrl } from '../utils/validation';
import { UserAvatar } from './UserAvatar';

const FEELINGS = ['Happy', 'Excited', 'Building', 'Grateful', 'Inspired', 'Focused'];

export const PostComposer = ({
  onPostCreated,
  textareaRef: externalRef = null,
  cardRef = null,
  highlighted = false
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const internalRef = useRef(null);
  const inputRef = externalRef || internalRef;

  const [text, setText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isVideo, setIsVideo] = useState(false);

  const [activeTool, setActiveTool] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [feeling, setFeeling] = useState('');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);

  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  const clearMedia = () => {
    if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(null);
    setFilePreviewUrl('');
    setImageUrl('');
    setIsVideo(false);
    setUploadProgress(0);
  };

  const handleFilePick = (file) => {
    if (!file) return;
    setError('');
    if (file.size === 0) {
      setError('Selected file is empty.');
      return;
    }
    const videoFile = file.type.startsWith('video/');
    if (videoFile && file.size > 25 * 1024 * 1024) {
      setError('Video file must be 25 MB or smaller.');
      return;
    }
    if (!videoFile && file.size > 5 * 1024 * 1024) {
      setError('Image file must be 5 MB or smaller.');
      return;
    }
    if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(filePreviewUrl);
    setSelectedFile(file);
    setImageUrl('');
    setIsVideo(videoFile);
    setFilePreviewUrl(URL.createObjectURL(file));
  };

  const cleanPollOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const hasPoll = activeTool === 'poll' || pollQuestion.trim() || cleanPollOptions.length >= 2;
  const hasContent = Boolean(
    text.trim() ||
      selectedFile ||
      imageUrl.trim() ||
      linkUrl.trim() ||
      (hasPoll && cleanPollOptions.length >= 2)
  );
  const activePreview = filePreviewUrl || (isValidHttpUrl(imageUrl) ? imageUrl.trim() : '');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!hasContent) {
      setError('Write something, attach media, share a link, or add a poll.');
      return;
    }
    if (imageUrl.trim() && !isValidHttpUrl(imageUrl)) {
      setError('Image URL must be a valid http:// or https:// link.');
      return;
    }
    if (linkUrl.trim() && !isValidHttpUrl(linkUrl)) {
      setError('Shared link must be a valid http:// or https:// URL.');
      return;
    }
    let pollPayload = null;
    if (activeTool === 'poll' || pollQuestion.trim() || cleanPollOptions.length > 0) {
      if (cleanPollOptions.length < 2) {
        setError('A poll needs at least 2 filled options.');
        return;
      }
      pollPayload = { question: pollQuestion.trim(), options: cleanPollOptions };
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      const data = await createPostRequest({
        text,
        imageUrl,
        linkUrl,
        feeling,
        poll: pollPayload,
        file: selectedFile,
        onUploadProgress: selectedFile ? setUploadProgress : null
      });
      setText('');
      clearMedia();
      setLinkUrl('');
      setFeeling('');
      setPollQuestion('');
      setPollOptions(['', '']);
      setActiveTool('');
      if (inputRef.current) inputRef.current.style.height = '';
      if (onPostCreated) onPostCreated(data.post);
      showToast('Post published!', 'success', 2400);
    } catch (err) {
      setError(extractApiError(err, 'Could not publish your post.'));
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const cardClasses = [
    'card',
    'composer-card',
    highlighted ? 'composer-highlighted' : '',
    dragging ? 'composer-dragging' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <form
      ref={cardRef}
      className={cardClasses}
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer?.files?.[0];
        if (f) handleFilePick(f);
      }}
      noValidate
    >
      <div className="composer-top">
        <UserAvatar username={user.displayName || user.username} src={user.avatar} size="md" />
        <div className="composer-body">
          <label htmlFor="post-composer-text" className="sr-only">
            Create a post
          </label>
          <textarea
            id="post-composer-text"
            ref={inputRef}
            className="composer-textarea"
            placeholder={`What's on your mind, ${(user.displayName || user.username).split(' ')[0]}?`}
            value={text}
            maxLength={MAX_POST_TEXT_LENGTH}
            rows={1}
            onChange={(e) => {
              setText(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 240)}px`;
              if (error) setError('');
            }}
          />

          {feeling && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="badge badge-accent">Feeling {feeling}</span>
              <button
                type="button"
                onClick={() => setFeeling('')}
                style={{ color: 'var(--text-muted)', display: 'grid', placeItems: 'center' }}
                aria-label="Clear feeling"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {activeTool === 'link' && (
            <div className="composer-subpanel">
              <label className="field-label" htmlFor="composer-link-url">Share a link</label>
              <input
                id="composer-link-url"
                type="url"
                className="input"
                style={{ height: '38px' }}
                placeholder="https://example.com/article"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
              />
              <label className="field-label" htmlFor="composer-image-url" style={{ marginTop: '4px' }}>
                Or attach an Image URL
              </label>
              <input
                id="composer-image-url"
                type="url"
                className="input"
                style={{ height: '38px' }}
                placeholder="https://example.com/photo.jpg"
                value={imageUrl}
                onChange={(e) => {
                  if (selectedFile && e.target.value.trim()) {
                    if (filePreviewUrl && filePreviewUrl.startsWith('blob:')) {
                      URL.revokeObjectURL(filePreviewUrl);
                    }
                    setSelectedFile(null);
                    setFilePreviewUrl('');
                    setIsVideo(false);
                  }
                  setImageUrl(e.target.value);
                }}
              />
            </div>
          )}

          {activeTool === 'feeling' && (
            <div className="composer-subpanel">
              <span className="field-label">How are you feeling?</span>
              <div className="composer-feelings">
                {FEELINGS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`feeling-chip ${feeling === item ? 'active' : ''}`}
                    onClick={() => {
                      setFeeling(feeling === item ? '' : item);
                      setActiveTool('');
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTool === 'poll' && (
            <div className="composer-subpanel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="field-label">Create a poll</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => {
                    setPollQuestion('');
                    setPollOptions(['', '']);
                    setActiveTool('');
                  }}
                >
                  Remove
                </button>
              </div>
              <input
                className="input"
                style={{ height: '38px' }}
                placeholder="Ask a question..."
                value={pollQuestion}
                maxLength={200}
                onChange={(e) => setPollQuestion(e.target.value)}
              />
              {pollOptions.map((opt, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    className="input"
                    style={{ height: '36px' }}
                    placeholder={`Option ${idx + 1}`}
                    value={opt}
                    maxLength={80}
                    onChange={(e) =>
                      setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon"
                      onClick={() => setPollOptions((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove option"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
              {pollOptions.length < 4 && (
                <button
                  type="button"
                  className="btn btn-soft btn-xs"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setPollOptions((prev) => [...prev, ''])}
                >
                  <Plus size={13} />
                  <span>Add option</span>
                </button>
              )}
            </div>
          )}

          {activePreview && (
            <div className="composer-preview">
              {isVideo ? (
                <video src={activePreview} controls />
              ) : (
                <img src={activePreview} alt="Selected upload preview" />
              )}
              <button
                type="button"
                className="composer-preview-remove"
                onClick={clearMedia}
                disabled={submitting}
                aria-label="Remove media"
              >
                <X size={16} />
              </button>
              {submitting && selectedFile && (
                <div className="composer-upload-bar">
                  <div
                    className="composer-upload-bar-fill"
                    style={{ width: `${Math.max(8, uploadProgress)}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      <div className="composer-footer">
        <div className="composer-tools">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFilePick(f);
              e.target.value = '';
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFilePick(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className={`composer-tool-btn ${selectedFile && !isVideo ? 'active' : ''}`}
            onClick={() => imageInputRef.current?.click()}
            disabled={submitting}
          >
            <Image size={17} />
            <span>Photo</span>
          </button>
          <button
            type="button"
            className={`composer-tool-btn ${selectedFile && isVideo ? 'active' : ''}`}
            onClick={() => videoInputRef.current?.click()}
            disabled={submitting}
          >
            <Video size={17} />
            <span>Video</span>
          </button>
          <button
            type="button"
            className={`composer-tool-btn ${activeTool === 'poll' ? 'active' : ''}`}
            onClick={() => setActiveTool(activeTool === 'poll' ? '' : 'poll')}
            disabled={submitting}
          >
            <BarChart3 size={17} />
            <span>Poll</span>
          </button>
          <button
            type="button"
            className={`composer-tool-btn ${activeTool === 'link' || linkUrl ? 'active' : ''}`}
            onClick={() => setActiveTool(activeTool === 'link' ? '' : 'link')}
            disabled={submitting}
          >
            <Link2 size={17} />
            <span>Link</span>
          </button>
          <button
            type="button"
            className={`composer-tool-btn ${activeTool === 'feeling' || feeling ? 'active' : ''}`}
            onClick={() => setActiveTool(activeTool === 'feeling' ? '' : 'feeling')}
            disabled={submitting}
          >
            <Smile size={17} />
            <span>Feeling</span>
          </button>
        </div>

        <div className="composer-submit-group">
          {text.length > 0 && (
            <span className="char-counter">
              {text.length}/{MAX_POST_TEXT_LENGTH}
            </span>
          )}
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!hasContent || submitting}
          >
            {submitting ? (
              <>
                <span className="spinner" />
                <span>
                  {selectedFile && uploadProgress > 0 && uploadProgress < 100
                    ? `${uploadProgress}%`
                    : 'Publishing...'}
                </span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Publish</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
};
