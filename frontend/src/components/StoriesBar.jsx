import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  createStoryRequest,
  deleteStoryRequest,
  fetchStoriesRequest,
  markStoryViewedRequest
} from '../services/socialService';
import { formatRelativeTime } from '../utils/formatters';
import { UserAvatar } from './UserAvatar';

export const StoriesBar = () => {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const scrollRef = useRef(null);

  const [groups, setGroups] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [storyFile, setStoryFile] = useState(null);
  const [storyPreview, setStoryPreview] = useState('');
  const [storyCaption, setStoryCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const [viewerState, setViewerState] = useState(null);

  const loadStories = async () => {
    try {
      const data = await fetchStoriesRequest();
      setGroups(data.groups || []);
    } catch {
      return;
    }
  };

  useEffect(() => {
    loadStories();
  }, [user?.id]);

  useEffect(() => {
    return () => {
      if (storyPreview && storyPreview.startsWith('blob:')) URL.revokeObjectURL(storyPreview);
    };
  }, [storyPreview]);

  const openViewer = (groupIndex) => {
    setViewerState({ groupIndex, storyIndex: 0 });
    const first = groups[groupIndex]?.stories?.[0];
    if (isAuthenticated && first) {
      markStoryViewedRequest(first.id).catch(() => {});
    }
  };

  const activeGroup = viewerState ? groups[viewerState.groupIndex] : null;
  const activeStory = activeGroup ? activeGroup.stories[viewerState.storyIndex] : null;

  const goNextStory = () => {
    if (!viewerState || !activeGroup) return;
    if (viewerState.storyIndex < activeGroup.stories.length - 1) {
      const nextIdx = viewerState.storyIndex + 1;
      setViewerState({ ...viewerState, storyIndex: nextIdx });
      if (isAuthenticated) markStoryViewedRequest(activeGroup.stories[nextIdx].id).catch(() => {});
    } else if (viewerState.groupIndex < groups.length - 1) {
      openViewer(viewerState.groupIndex + 1);
    } else {
      setViewerState(null);
    }
  };

  const goPrevStory = () => {
    if (!viewerState) return;
    if (viewerState.storyIndex > 0) {
      setViewerState({ ...viewerState, storyIndex: viewerState.storyIndex - 1 });
    } else if (viewerState.groupIndex > 0) {
      const prevIdx = viewerState.groupIndex - 1;
      setViewerState({ groupIndex: prevIdx, storyIndex: Math.max(0, groups[prevIdx].stories.length - 1) });
    }
  };

  useEffect(() => {
    if (!viewerState) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setViewerState(null);
      if (e.key === 'ArrowRight') goNextStory();
      if (e.key === 'ArrowLeft') goPrevStory();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerState, groups]);

  const handleCreateStory = async (e) => {
    e.preventDefault();
    if (!storyFile) {
      showToast('Please select an image or video for your story.', 'error');
      return;
    }
    setUploading(true);
    try {
      await createStoryRequest({ file: storyFile, caption: storyCaption });
      showToast('Story shared!', 'success');
      setAddOpen(false);
      setStoryFile(null);
      setStoryPreview('');
      setStoryCaption('');
      loadStories();
    } catch (err) {
      showToast(extractApiError(err, 'Could not upload story.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteStory = async () => {
    if (!activeStory) return;
    try {
      await deleteStoryRequest(activeStory.id);
      showToast('Story deleted.', 'success');
      setViewerState(null);
      loadStories();
    } catch {
      showToast('Could not delete story.', 'error');
    }
  };

  return (
    <>
      <section className="card stories-card" aria-label="Stories">
        <div ref={scrollRef} className="stories-row">
          <button
            type="button"
            className="story-tile story-add-tile"
            onClick={() => {
              if (!isAuthenticated) {
                showToast('Sign in to share a story.', 'info');
                return;
              }
              setAddOpen(true);
            }}
          >
            <span className="story-add-circle">
              <Plus size={22} strokeWidth={2.6} />
            </span>
            <span>Add Story</span>
          </button>

          {groups.map((group, idx) => {
            const latest = group.stories[group.stories.length - 1];
            return (
              <button
                key={group.author.id}
                type="button"
                className="story-tile"
                onClick={() => openViewer(idx)}
              >
                {latest.mediaType === 'video' ? (
                  <video src={latest.mediaUrl} className="story-bg" muted playsInline />
                ) : (
                  <img src={latest.mediaUrl} alt={group.author.username} className="story-bg" />
                )}
                <div className="story-scrim" />
                <div className="story-content">
                  <span className={`story-avatar-ring ${group.hasUnseen ? '' : 'seen'}`}>
                    <UserAvatar
                      username={group.author.displayName || group.author.username}
                      src={group.author.avatar}
                      size="sm"
                    />
                  </span>
                  <span className="story-name">
                    {group.author.displayName || group.author.username}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {groups.length > 3 && (
          <button
            type="button"
            className="stories-scroll-btn"
            onClick={() => scrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
            aria-label="Scroll stories right"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </section>

      {addOpen && (
        <div className="modal-backdrop" onClick={() => setAddOpen(false)}>
          <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateStory}>
            <div className="modal-header">
              <h2 className="modal-title">Add to your Story</h2>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setAddOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {storyPreview ? (
              <div className="composer-preview">
                {storyFile?.type?.startsWith('video/') ? (
                  <video src={storyPreview} controls />
                ) : (
                  <img src={storyPreview} alt="Story preview" />
                )}
                <button
                  type="button"
                  className="composer-preview-remove"
                  onClick={() => {
                    setStoryFile(null);
                    setStoryPreview('');
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <label
                style={{
                  border: '2px dashed var(--accent-border)',
                  borderRadius: '16px',
                  padding: '44px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '10px',
                  background: 'var(--bg-subtle)',
                  cursor: 'pointer'
                }}
              >
                <ImagePlus size={30} color="var(--accent-primary)" />
                <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Select a photo or short video</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Visible for 24 hours on 3W Social
                </span>
                <input
                  type="file"
                  accept="image/*,video/mp4,video/webm"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setStoryFile(file);
                      setStoryPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            )}

            <div className="field">
              <label className="field-label" htmlFor="story-caption">Caption (optional)</label>
              <input
                id="story-caption"
                className="input"
                placeholder="Write a quick caption..."
                value={storyCaption}
                maxLength={200}
                onChange={(e) => setStoryCaption(e.target.value)}
              />
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAddOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={!storyFile || uploading}>
                {uploading ? <span className="spinner" /> : 'Share Story'}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewerState && activeStory && (
        <div className="story-viewer-backdrop" onClick={() => setViewerState(null)}>
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setViewerState(null)}
            aria-label="Close story viewer"
          >
            <X size={20} />
          </button>

          <button
            type="button"
            className="story-nav-btn story-nav-prev"
            onClick={(e) => {
              e.stopPropagation();
              goPrevStory();
            }}
            aria-label="Previous story"
          >
            <ChevronLeft size={22} />
          </button>

          <div className="story-viewer-shell" onClick={(e) => e.stopPropagation()}>
            <div className="story-viewer-progress">
              {activeGroup.stories.map((st, idx) => (
                <div
                  key={st.id}
                  className={`story-viewer-segment ${idx <= viewerState.storyIndex ? 'filled' : ''}`}
                />
              ))}
            </div>

            <div className="story-viewer-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                <UserAvatar
                  username={activeGroup.author.displayName || activeGroup.author.username}
                  src={activeGroup.author.avatar}
                  size="sm"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    {activeGroup.author.displayName || activeGroup.author.username}
                  </div>
                  <div style={{ fontSize: '0.72rem', opacity: 0.78 }}>
                    {formatRelativeTime(activeStory.createdAt)}
                  </div>
                </div>
              </div>

              {user && activeGroup.author.id === user.id && (
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  style={{ color: '#ffffff' }}
                  onClick={handleDeleteStory}
                  aria-label="Delete story"
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>

            {activeStory.mediaType === 'video' ? (
              <video src={activeStory.mediaUrl} className="story-viewer-media" controls autoPlay />
            ) : (
              <img src={activeStory.mediaUrl} alt={activeStory.caption || 'Story'} className="story-viewer-media" />
            )}

            {activeStory.caption && (
              <div className="story-viewer-caption">{activeStory.caption}</div>
            )}
          </div>

          <button
            type="button"
            className="story-nav-btn story-nav-next"
            onClick={(e) => {
              e.stopPropagation();
              goNextStory();
            }}
            aria-label="Next story"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}
    </>
  );
};
