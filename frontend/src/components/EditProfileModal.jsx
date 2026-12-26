import { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { updateProfileRequest } from '../services/socialService';
import { UserAvatar } from './UserAvatar';

export const EditProfileModal = ({ onClose, onSaved = null }) => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName || user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(user?.coverImage || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  useEffect(() => {
    return () => {
      if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarPreview && avatarPreview.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCoverChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (coverPreview && coverPreview.startsWith('blob:')) URL.revokeObjectURL(coverPreview);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = await updateProfileRequest({
        displayName,
        bio,
        location,
        website,
        avatarFile,
        coverFile
      });
      setUser(data.user);
      showToast('Profile updated!', 'success');
      if (onSaved) onSaved(data.user);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Could not save profile changes.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h2 className="modal-title">Edit Profile</h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <div
            style={{
              height: '120px',
              borderRadius: '14px',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, #4338ca, #7c3aed, #ec4899)',
              position: 'relative'
            }}
          >
            {coverPreview && (
              <img
                src={coverPreview}
                alt="Cover preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
            <label
              className="btn btn-secondary btn-xs"
              style={{ position: 'absolute', right: '10px', bottom: '10px', cursor: 'pointer' }}
            >
              <Camera size={13} />
              <span>Change cover</span>
              <input type="file" accept="image/*" className="sr-only" onChange={handleCoverChange} />
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', marginTop: '-32px', paddingLeft: '14px' }}>
            <div style={{ border: '4px solid #fff', borderRadius: '9999px', overflow: 'hidden', background: '#fff' }}>
              <UserAvatar username={displayName || user?.username} src={avatarPreview} size="lg" />
            </div>
            <label className="btn btn-soft btn-xs" style={{ cursor: 'pointer', marginBottom: '4px' }}>
              <Camera size={13} />
              <span>Change photo</span>
              <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarChange} />
            </label>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label className="field-label" htmlFor="edit-display-name">Display name</label>
          <input
            id="edit-display-name"
            className="input"
            value={displayName}
            maxLength={60}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="edit-bio">Bio</label>
          <textarea
            id="edit-bio"
            className="textarea"
            value={bio}
            maxLength={260}
            placeholder="Tell people about yourself..."
            onChange={(e) => setBio(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="field">
            <label className="field-label" htmlFor="edit-location">Location</label>
            <input
              id="edit-location"
              className="input"
              placeholder="New Delhi, India"
              value={location}
              maxLength={80}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="edit-website">Website</label>
            <input
              id="edit-website"
              className="input"
              placeholder="https://yoursite.com"
              value={website}
              maxLength={200}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? <span className="spinner" /> : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
};
