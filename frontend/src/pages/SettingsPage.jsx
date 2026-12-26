import { useState } from 'react';
import { Lock, LogOut, Shield, User } from 'lucide-react';
import { EditProfileModal } from '../components/EditProfileModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { extractApiError } from '../services/api';
import { updatePasswordRequest, updateProfileRequest } from '../services/socialService';

export const SettingsPage = () => {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();

  const [editOpen, setEditOpen] = useState(false);
  const [profileVisibility, setProfileVisibility] = useState(user?.privacy?.profileVisibility || 'public');
  const [allowMessages, setAllowMessages] = useState(user?.privacy?.allowMessages || 'everyone');
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const handleSavePrivacy = async (e) => {
    e.preventDefault();
    setSavingPrivacy(true);
    try {
      const res = await updateProfileRequest({
        privacy: { profileVisibility, allowMessages }
      });
      setUser(res.user);
      showToast('Privacy settings updated.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not save privacy settings.'), 'error');
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      showToast('Enter current password and a new password (min 6 chars).', 'error');
      return;
    }
    setSavingPass(true);
    try {
      await updatePasswordRequest({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update password.'), 'error');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <MainLayout>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account, privacy, and security preferences.</p>
        </div>
      </section>

      <div className="settings-grid">
        <section className="card settings-card">
          <h2 className="widget-title">
            <User size={18} color="var(--accent-primary)" />
            <span>Profile & Account</span>
          </h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Signed in as <strong>@{user?.username}</strong> ({user?.email}).
          </p>
          <div>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => setEditOpen(true)}>
              Edit profile details & photos
            </button>
          </div>
        </section>

        <form className="card settings-card" onSubmit={handleSavePrivacy}>
          <h2 className="widget-title">
            <Shield size={18} color="var(--accent-primary)" />
            <span>Privacy</span>
          </h2>
          <div className="field">
            <label className="field-label" htmlFor="privacy-profile">Profile visibility</label>
            <select
              id="privacy-profile"
              className="select"
              value={profileVisibility}
              onChange={(e) => setProfileVisibility(e.target.value)}
            >
              <option value="public">Public — anyone can view your profile</option>
              <option value="followers">Followers only</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="privacy-dm">Who can message you</label>
            <select
              id="privacy-dm"
              className="select"
              value={allowMessages}
              onChange={(e) => setAllowMessages(e.target.value)}
            >
              <option value="everyone">Everyone on 3W Social</option>
              <option value="followers">Followers only</option>
            </select>
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingPrivacy}>
              {savingPrivacy ? <span className="spinner" /> : 'Save privacy settings'}
            </button>
          </div>
        </form>

        <form className="card settings-card" onSubmit={handleSavePassword}>
          <h2 className="widget-title">
            <Lock size={18} color="var(--accent-primary)" />
            <span>Change Password</span>
          </h2>
          <div className="field">
            <label className="field-label" htmlFor="curr-pass">Current password</label>
            <input
              id="curr-pass"
              type="password"
              className="input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="new-pass">New password</label>
            <input
              id="new-pass"
              type="password"
              className="input"
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingPass}>
              {savingPass ? <span className="spinner" /> : 'Update password'}
            </button>
          </div>
        </form>

        <section className="card settings-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 className="widget-title">Sign out</h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Sign out from 3W Social on this browser.
              </p>
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={logout}>
              <LogOut size={15} />
              <span>Sign out</span>
            </button>
          </div>
        </section>
      </div>

      {editOpen && <EditProfileModal onClose={() => setEditOpen(false)} />}
    </MainLayout>
  );
};
