import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { isNativePlatform } from '../../services/nativeBridge';
import { useApp } from '../../store/AppContext';
import { Modal } from '../common/Modal';

export const AuthModal: React.FC = () => {
  const {
    authModal,
    authPromptReason,
    closeAuthModal,
    setAuthModalMode,
    isFirebaseConfigured,
    firebaseUser,
    authBusy,
    authError,
    clearAuthError,
    loginWithEmail,
    registerStage1,
    completeOnboardingStage2,
    loginWithGoogle,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
  } = useApp();

  // Stage 1 / Login / Forgot fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  // Stage 2 onboarding fields
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('Kochi');
  const [bio, setBio] = useState('');
  const [pickedInterests, setPickedInterests] = useState<string[]>([
    'Technology',
    'Crafts',
    'Design',
  ]);
  const [localError, setLocalError] = useState('');
  const isAndroidApp = isNativePlatform();

  if (!authModal) return null;

  const displayError = localError || authError;

  const toggleInterest = (cat: string) => {
    setPickedInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.');
      return;
    }
    await loginWithEmail(email.trim(), password);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (fullName.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters long.');
      return;
    }
    await registerStage1(fullName.trim(), email.trim(), password);
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (pickedInterests.length === 0) {
      setLocalError('Pick at least one interest to personalize your feed.');
      return;
    }
    await completeOnboardingStage2({
      username: username.trim().replace(/^@/, '') || undefined,
      city,
      bio: bio.trim(),
      interests: pickedInterests,
    });
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!email.includes('@')) {
      setLocalError('Enter the email address linked to your account.');
      return;
    }
    const ok = await sendPasswordReset(email.trim());
    if (ok) setResetSent(true);
  };

  const titles: Record<NonNullable<typeof authModal>, string> = {
    welcome: 'Welcome to COMMON',
    login: 'Sign in to COMMON',
    register: 'Create your account — Step 1 of 2',
    onboarding: 'Personalize your commons — Step 2 of 2',
    forgot: 'Reset your password',
    verify: 'Verify your email address',
  };

  const switchMode = (mode: NonNullable<typeof authModal>) => {
    setLocalError('');
    setResetSent(false);
    clearAuthError();
    setAuthModalMode(mode);
  };

  return (
    <Modal title={titles[authModal]} onClose={closeAuthModal}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {authPromptReason && authModal !== 'onboarding' && authModal !== 'verify' && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--r-md)',
              background: 'var(--secondary-soft)',
              color: 'var(--ink)',
              fontSize: 13,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Sparkles size={15} />
            <span>{authPromptReason}</span>
          </div>
        )}

        {!isFirebaseConfigured && authModal !== 'welcome' && (
          <div
            style={{
              padding: 14,
              borderRadius: 'var(--r-md)',
              background: 'var(--warning-bg)',
              color: 'var(--warning)',
              fontSize: 12.5,
              lineHeight: 1.5,
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong style={{ display: 'block', marginBottom: 2 }}>
                Firebase backend not yet connected
              </strong>
              Real email/password authentication requires your Firebase Web App config in{' '}
              <code>.env.local</code> (copy from <code>.env.example</code>). Guest browsing works
              right away — no simulated login is used.
            </div>
          </div>
        )}

        {displayError && (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: 'var(--r-md)',
              background: 'var(--danger-bg)',
              color: 'var(--danger)',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            {displayError}
          </div>
        )}

        {authModal === 'welcome' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--ink-soft)' }}>
              Discover interests, exchange knowledge, join collaborative projects, and organize
              real-world experiences across India.
            </p>
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
                fontSize: 13,
                color: 'var(--ink-soft)',
              }}
            >
              <strong style={{ color: 'var(--ink)' }}>Guest browsing is open.</strong> You can
              freely explore communities, discussions, projects, and showcases. Sign in when you
              want to publish, comment, join, save, or message.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn btn-accent btn-lg" onClick={() => switchMode('register')}>
                Create an account
              </button>
              <button className="btn btn-outline btn-lg" onClick={() => switchMode('login')}>
                I already have an account — Sign in
              </button>
              <button className="btn btn-ghost" onClick={closeAuthModal}>
                Continue browsing as guest
              </button>
            </div>
          </div>
        )}

        {authModal === 'login' && (
          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label className="field-label" htmlFor="auth-pass">
                  Password
                </label>
                <button
                  type="button"
                  className="small"
                  style={{ color: 'var(--muted)', fontWeight: 600 }}
                  onClick={() => switchMode('forgot')}
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="auth-pass"
                type="password"
                autoComplete="current-password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-accent btn-lg"
              disabled={!isFirebaseConfigured || authBusy}
            >
              {authBusy ? 'Signing in…' : 'Sign in'}
            </button>

            {!isAndroidApp && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={!isFirebaseConfigured || authBusy}
                onClick={() => loginWithGoogle()}
              >
                Continue with Google
              </button>
            )}

            <div className="small muted" style={{ textAlign: 'center' }}>
              New to COMMON?{' '}
              <button
                type="button"
                style={{ fontWeight: 700, color: 'var(--ink)' }}
                onClick={() => switchMode('register')}
              >
                Create account
              </button>
            </div>
          </form>
        )}

        {authModal === 'register' && (
          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="reg-name">
                Full name
              </label>
              <input
                id="reg-name"
                className="input"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Arjun Menon"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="reg-email">
                Email address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="reg-pass">
                Password
              </label>
              <input
                id="reg-pass"
                type="password"
                autoComplete="new-password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
              <span className="field-hint">
                Stored securely by Firebase Authentication — never stored in plaintext.
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-accent btn-lg"
              disabled={!isFirebaseConfigured || authBusy}
            >
              {authBusy ? 'Creating account…' : 'Continue to Step 2'}
            </button>

            {!isAndroidApp && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={!isFirebaseConfigured || authBusy}
                onClick={() => loginWithGoogle()}
              >
                Sign up with Google
              </button>
            )}

            <div className="small muted" style={{ textAlign: 'center' }}>
              Already have an account?{' '}
              <button
                type="button"
                style={{ fontWeight: 700, color: 'var(--ink)' }}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
            </div>
          </form>
        )}

        {authModal === 'onboarding' && (
          <form onSubmit={handleOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="onb-user">
                  Username
                </label>
                <input
                  id="onb-user"
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="arjunmenon"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="onb-city">
                  City (India)
                </label>
                <select
                  id="onb-city"
                  className="select"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="onb-bio">
                Short intro (optional)
              </label>
              <textarea
                id="onb-bio"
                className="textarea"
                style={{ minHeight: 72 }}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What are you curious about or currently making?"
              />
            </div>

            <div className="field">
              <span className="field-label">Pick your primary interests</span>
              <div className="category-pills-grid">
                {INTEREST_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-pill ${pickedInterests.includes(cat) ? 'cat-pill--active' : ''}`}
                    onClick={() => toggleInterest(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-accent btn-lg" disabled={authBusy}>
              <ShieldCheck size={16} />
              {authBusy ? 'Saving profile…' : 'Complete profile & enter COMMON'}
            </button>
          </form>
        )}

        {authModal === 'forgot' && (
          <form onSubmit={handleForgot} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {resetSent ? (
              <div className="success-panel" style={{ padding: 24 }}>
                <div className="success-badge">
                  <CheckCircle2 size={24} />
                </div>
                <strong style={{ fontSize: 16 }}>Password reset email sent</strong>
                <p className="small muted">Check {email} (and spam folder) for the reset link.</p>
                <button type="button" className="btn btn-primary" onClick={() => switchMode('login')}>
                  Back to sign in
                </button>
              </div>
            ) : (
              <>
                <p className="small muted">
                  Enter your account email and Firebase will send a secure password reset link.
                </p>
                <div className="field">
                  <label className="field-label" htmlFor="fg-email">
                    Email address
                  </label>
                  <input
                    id="fg-email"
                    type="email"
                    className="input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={!isFirebaseConfigured || authBusy}
                >
                  <KeyRound size={16} /> Send reset link
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => switchMode('login')}>
                  Back to sign in
                </button>
              </>
            )}
          </form>
        )}

        {authModal === 'verify' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center', alignItems: 'center' }}>
            <div className="success-badge" style={{ background: 'var(--secondary-soft)' }}>
              <Mail size={24} />
            </div>
            <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', maxWidth: 420 }}>
              We sent a verification link to <strong>{firebaseUser?.email}</strong>. Click it to
              confirm your account and unlock full community publishing.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button className="btn btn-accent" onClick={() => refreshAuthUser()}>
                I’ve verified — refresh
              </button>
              <button className="btn btn-outline" onClick={() => resendVerificationEmail()}>
                Resend email
              </button>
              <button className="btn btn-ghost" onClick={() => logout()}>
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
