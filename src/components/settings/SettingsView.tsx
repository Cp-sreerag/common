import React, { useState } from 'react';
import { ArrowLeft, KeyRound, LogOut, Shield, Trash2 } from 'lucide-react';
import { INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Modal } from '../common/Modal';

export const SettingsView: React.FC = () => {
  const {
    firebaseUser,
    currentUser,
    blockedUserIds,
    getCachedUser,
    unblockUser,
    updateCurrentProfile,
    changePassword,
    logout,
    deleteAccount,
    requestConfirm,
    lowBandwidthMode,
    toggleLowBandwidth,
    navigate,
  } = useApp();

  const [name, setName] = useState(currentUser?.name || '');
  const [roleLine, setRoleLine] = useState(currentUser?.roleLine || '');
  const [location, setLocation] = useState(currentUser?.location || 'Kochi');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [interests, setInterests] = useState<string[]>(currentUser?.interests || []);
  const [skillsText, setSkillsText] = useState((currentUser?.skills || []).join(', '));
  const [allowMsgRequests, setAllowMsgRequests] = useState(
    currentUser?.privacy?.allowMessageRequests ?? true
  );
  const [visibility, setVisibility] = useState<'public' | 'members'>(
    currentUser?.privacy?.profileVisibility ?? 'public'
  );
  const [newPass, setNewPass] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const isGoogleAccount = firebaseUser?.providerData[0]?.providerId === 'google.com';

  if (!currentUser) return null;

  const toggleInterest = (c: string) =>
    setInterests((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateCurrentProfile({
        name: name.trim(),
        roleLine: roleLine.trim(),
        location,
        bio: bio.trim(),
        interests,
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        privacy: {
          profileVisibility: visibility,
          allowMessageRequests: allowMsgRequests,
          showActivityStatus: currentUser.privacy?.showActivityStatus ?? true,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) return;
    const ok = await changePassword(newPass);
    if (ok) setNewPass('');
  };

  return (
    <section className="animate-in">
      <button className="btn btn-sm btn-ghost" style={{ marginBottom: 10 }} onClick={() => navigate('profile')}>
        <ArrowLeft size={15} /> Back to Profile
      </button>

      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your profile, privacy, notifications, and account.</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 680 }}>
        <form className="creator-form-card" onSubmit={handleSaveProfile}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Edit profile</h2>
          <div className="form-row-2">
            <div className="field">
              <label className="field-label" htmlFor="st-name">Full name</label>
              <input id="st-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="st-city">City</label>
              <select id="st-city" className="select" value={location} onChange={(e) => setLocation(e.target.value)}>
                {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="st-role">Headline (optional)</label>
            <input id="st-role" className="input" value={roleLine} onChange={(e) => setRoleLine(e.target.value)} placeholder="e.g., Maker & Photographer" />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="st-bio">Bio</label>
            <textarea id="st-bio" className="textarea" value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="st-skills">Skills (comma separated)</label>
            <input id="st-skills" className="input" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} />
          </div>
          <div className="field">
            <span className="field-label">Interests</span>
            <div className="category-pills-grid">
              {INTEREST_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`cat-pill ${interests.includes(c) ? 'cat-pill--active' : ''}`}
                  onClick={() => toggleInterest(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <hr className="divider" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Privacy &amp; preferences</h3>
          <div className="field">
            <label className="field-label" htmlFor="st-vis">Profile visibility</label>
            <select id="st-vis" className="select" value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'members')}>
              <option value="public">Public (previewable via shared link)</option>
              <option value="members">Signed-in members only</option>
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={allowMsgRequests} onChange={(e) => setAllowMsgRequests(e.target.checked)} />
            <span>Allow message requests from people I don’t follow</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={lowBandwidthMode} onChange={toggleLowBandwidth} />
            <span>Low-bandwidth mode (pause images until tapped)</span>
          </label>

          <button type="submit" className="btn btn-accent" style={{ alignSelf: 'flex-start' }} disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>

        {/* Blocked Users */}
        <div className="creator-form-card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
            <Shield size={16} /> Blocked accounts
          </h2>
          {blockedUserIds.length === 0 ? (
            <p className="small muted">You have not blocked any users.</p>
          ) : (
            blockedUserIds.map((bid) => (
              <div key={bid} className="resource-row" style={{ alignItems: 'center' }}>
                <span className="small">{getCachedUser(bid)?.name || bid}</span>
                <button className="btn btn-sm btn-outline" onClick={() => unblockUser(bid)}>Unblock</button>
              </div>
            ))
          )}
        </div>

        {/* Account Security */}
        <form className="creator-form-card" onSubmit={handleChangePassword}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
            <KeyRound size={16} /> Account security
          </h2>
          <div className="small muted">
            COMMON ID: <strong>{currentUser.commonId}</strong> · Username: <strong>@{currentUser.username}</strong>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="st-newpass">New password (min 8 chars)</label>
            <input
              id="st-newpass"
              type="password"
              className="input"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="Enter new password"
            />
          </div>
          <button type="submit" className="btn btn-sm btn-outline" style={{ alignSelf: 'flex-start' }} disabled={newPass.length < 8}>
            Update password
          </button>

          <hr className="divider" />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                requestConfirm({
                  title: 'Log out of COMMON?',
                  message: 'You will need to sign back in to access your account and messages.',
                  confirmLabel: 'Log out',
                  onConfirm: logout,
                })
              }
            >
              <LogOut size={15} /> Log out
            </button>

            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setDeletePassword('');
                setDeleteError('');
                setDeleteOpen(true);
              }}
            >
              <Trash2 size={15} /> Delete account
            </button>
          </div>
        </form>
      </div>

      {deleteOpen && (
        <Modal title="Confirm account deletion" onClose={() => !deleting && setDeleteOpen(false)}>
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            onSubmit={async (e) => {
              e.preventDefault();
              setDeleteError('');
              if (!isGoogleAccount && !deletePassword) {
                setDeleteError('Please enter your current password to continue.');
                return;
              }
              setDeleting(true);
              try {
                await deleteAccount(isGoogleAccount ? undefined : deletePassword);
                setDeleteOpen(false);
              } catch (err) {
                setDeleteError(
                  (err as Error)?.message || 'Verification failed. Your account was NOT deleted.'
                );
              } finally {
                setDeleting(false);
              }
            }}
          >
            <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
              For your security, you must re-authenticate before your COMMON profile, username
              reservation, and login are permanently deleted. If verification fails, zero data is removed.
            </p>
            {deleteError && <div role="alert" className="auth-error-banner">{deleteError}</div>}
            {!isGoogleAccount ? (
              <div className="field">
                <label className="field-label" htmlFor="del-pw">Current password</label>
                <input
                  id="del-pw"
                  type="password"
                  className="input"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={deleting}
                />
              </div>
            ) : (
              <p className="small muted">
                Clicking below will open a Google re-authentication popup before deleting your account.
              </p>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDeleteOpen(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={deleting}>
                {deleting ? 'Verifying & deleting…' : 'Verify & delete permanently'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
};
