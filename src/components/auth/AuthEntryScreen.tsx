import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { isNativePlatform } from '../../services/nativeBridge';
import { useApp } from '../../store/AppContext';
import { BrandGlyph } from '../layout/TopBar';

type EntryView = 'welcome' | 'login' | 'register' | 'onboarding' | 'forgot' | 'verify';

const revealInput = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
  const el = e.currentTarget;
  window.setTimeout(() => {
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 250);
};

export const AuthEntryScreen: React.FC = () => {
  const {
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

  const [view, setView] = useState<EntryView>('welcome');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Stage 2 onboarding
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

  const displayError = localError || authError;

  const go = (next: EntryView) => {
    setLocalError('');
    setResetSent(false);
    clearAuthError();
    setView(next);
  };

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
    const ok = await registerStage1(fullName.trim(), email.trim(), password);
    if (ok) go('onboarding');
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (pickedInterests.length === 0) {
      setLocalError('Pick at least one interest to personalize your feed.');
      return;
    }
    const done = await completeOnboardingStage2({
      username: username.trim().replace(/^@/, '') || undefined,
      city,
      bio: bio.trim(),
      interests: pickedInterests,
    });
    if (done && firebaseUser && !firebaseUser.emailVerified) {
      go('verify');
    }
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

  return (
    <div className="auth-entry-screen">
      <div className="auth-entry-card animate-in">
        {view !== 'welcome' && view !== 'verify' && view !== 'onboarding' && (
          <button
            type="button"
            className="btn btn-sm btn-ghost auth-entry-back"
            onClick={() => go(view === 'forgot' ? 'login' : 'welcome')}
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}

        <div className="auth-entry-brand">
          <BrandGlyph size={44} />
          <span className="auth-entry-wordmark">COMMON</span>
        </div>

        {view === 'welcome' && (
          <div className="auth-entry-stack">
            <div style={{ textAlign: 'center' }}>
              <h1 className="auth-entry-title">
                Discover. Connect.
                <br />
                Create. Experience.
              </h1>
              <p className="auth-entry-sub">
                India’s interest-first space where curious minds meet, exchange knowledge, build
                projects, and organize real-world gatherings.
              </p>
            </div>

            <div className="auth-entry-highlights">
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon">
                  <Users size={16} />
                </span>
                <div>
                  <strong>Communities that build</strong>
                  <span>From origami in Kochi to robotics in Pune</span>
                </div>
              </div>
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon auth-highlight-icon--violet">
                  <GitBranch size={16} />
                </span>
                <div>
                  <strong>Discussions become projects</strong>
                  <span>Turn ideas into real open collaborations</span>
                </div>
              </div>
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon auth-highlight-icon--lime">
                  <Calendar size={16} />
                </span>
                <div>
                  <strong>Online &amp; local experiences</strong>
                  <span>Workshops, meetups &amp; walks across India</span>
                </div>
              </div>
            </div>

            <div className="auth-entry-actions">
              <button
                type="button"
                className="btn btn-accent btn-lg"
                style={{ width: '100%' }}
                onClick={() => go('register')}
              >
                Create account
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                style={{ width: '100%' }}
                onClick={() => go('login')}
              >
                Sign in
              </button>
            </div>
          </div>
        )}

        {view !== 'welcome' && (
          <div className="auth-entry-stack">
            <div style={{ textAlign: 'center' }}>
              <h1 className="auth-entry-heading">
                {view === 'login'
                  ? 'Welcome back'
                  : view === 'register'
                  ? 'Create your account'
                  : view === 'onboarding'
                  ? 'Personalize your commons'
                  : view === 'forgot'
                  ? 'Reset your password'
                  : 'Verify your email'}
              </h1>
              <p className="small muted" style={{ marginTop: 4 }}>
                {view === 'register'
                  ? 'Step 1 of 2 · Secure email sign-up'
                  : view === 'onboarding'
                  ? 'Step 2 of 2 · Tell us what sparks your curiosity'
                  : view === 'login'
                  ? 'Sign in to continue building with your communities'
                  : view === 'forgot'
                  ? 'We’ll email you a secure password reset link'
                  : 'Confirm your email address to unlock publishing'}
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="auth-setup-banner">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Firebase Auth is not connected in this build</strong>
                  <p style={{ marginTop: 2 }}>
                    To make Sign in &amp; Create Account live, add your Firebase Web App keys to
                    GitHub Secrets (<code>VITE_FIREBASE_*</code>) and rebuild. No fake login is
                    used.
                  </p>
                </div>
              </div>
            )}

            {displayError && (
              <div role="alert" className="auth-error-banner">
                {displayError}
              </div>
            )}

            {view === 'login' && (
              <form onSubmit={handleLogin} className="auth-entry-form">
                <div className="field">
                  <label className="field-label" htmlFor="entry-email">
                    Email address
                  </label>
                  <input
                    id="entry-email"
                    type="email"
                    autoComplete="email"
                    className="input"
                    value={email}
                    onFocus={revealInput}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="field">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <label className="field-label" htmlFor="entry-pass">
                      Password
                    </label>
                    <button
                      type="button"
                      className="small"
                      style={{ color: 'var(--muted)', fontWeight: 600 }}
                      onClick={() => go('forgot')}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="entry-pass"
                      type={showPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      className="input"
                      style={{ paddingRight: 42 }}
                      value={password}
                      onFocus={revealInput}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--muted)',
                        padding: 4,
                      }}
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-accent btn-lg"
                  disabled={!isFirebaseConfigured || authBusy}
                >
                  {authBusy ? 'Signing in…' : 'Sign in'}
                </button>

                {isAndroidApp ? (
                  <p className="small muted" style={{ textAlign: 'center', fontSize: 12 }}>
                    Sign in with email &amp; password on the Android app (native Google Sign-In is
                    coming in a future update).
                  </p>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-lg"
                    disabled={!isFirebaseConfigured || authBusy}
                    onClick={() => loginWithGoogle()}
                  >
                    Continue with Google
                  </button>
                )}

                <p className="small muted" style={{ textAlign: 'center', marginTop: 4 }}>
                  New to COMMON?{' '}
                  <button
                    type="button"
                    style={{ fontWeight: 700, color: 'var(--ink)' }}
                    onClick={() => go('register')}
                  >
                    Create account
                  </button>
                </p>
              </form>
            )}

            {view === 'register' && (
              <form onSubmit={handleRegister} className="auth-entry-form">
                <div className="field">
                  <label className="field-label" htmlFor="entry-name">
                    Full name
                  </label>
                  <input
                    id="entry-name"
                    className="input"
                    autoComplete="name"
                    value={fullName}
                    onFocus={revealInput}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Arjun Menon"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="entry-reg-email">
                    Email address
                  </label>
                  <input
                    id="entry-reg-email"
                    type="email"
                    autoComplete="email"
                    className="input"
                    value={email}
                    onFocus={revealInput}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="entry-reg-pass">
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="entry-reg-pass"
                      type={showPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input"
                      style={{ paddingRight: 42 }}
                      value={password}
                      onFocus={revealInput}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--muted)',
                        padding: 4,
                      }}
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-accent btn-lg"
                  disabled={!isFirebaseConfigured || authBusy}
                >
                  {authBusy ? 'Creating account…' : 'Continue to Step 2'}
                </button>

                {isAndroidApp ? (
                  <p className="small muted" style={{ textAlign: 'center', fontSize: 12 }}>
                    Use email &amp; password to create your account in the Android app (native
                    Google Sign-In is coming soon).
                  </p>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-lg"
                    disabled={!isFirebaseConfigured || authBusy}
                    onClick={() => loginWithGoogle()}
                  >
                    Sign up with Google
                  </button>
                )}

                <p className="small muted" style={{ textAlign: 'center', marginTop: 4 }}>
                  Already have an account?{' '}
                  <button
                    type="button"
                    style={{ fontWeight: 700, color: 'var(--ink)' }}
                    onClick={() => go('login')}
                  >
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {view === 'onboarding' && (
              <form onSubmit={handleOnboarding} className="auth-entry-form">
                <div className="form-row-2">
                  <div className="field">
                    <label className="field-label" htmlFor="e-onb-user">
                      Username
                    </label>
                    <input
                      id="e-onb-user"
                      className="input"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="arjunmenon"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="e-onb-city">
                      City (India)
                    </label>
                    <select
                      id="e-onb-city"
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
                  <label className="field-label" htmlFor="e-onb-bio">
                    Short intro (optional)
                  </label>
                  <textarea
                    id="e-onb-bio"
                    className="textarea"
                    style={{ minHeight: 72 }}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="What are you curious about or currently making?"
                  />
                </div>
                <div className="field">
                  <span className="field-label">Primary interests</span>
                  <div className="category-pills-grid">
                    {INTEREST_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`cat-pill ${
                          pickedInterests.includes(cat) ? 'cat-pill--active' : ''
                        }`}
                        onClick={() => toggleInterest(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" className="btn btn-accent btn-lg" disabled={authBusy}>
                  <ShieldCheck size={16} />
                  {authBusy ? 'Saving…' : 'Enter COMMON'}
                </button>
              </form>
            )}

            {view === 'forgot' && (
              <form onSubmit={handleForgot} className="auth-entry-form">
                {resetSent ? (
                  <div className="success-panel" style={{ padding: 24 }}>
                    <div className="success-badge">
                      <CheckCircle2 size={24} />
                    </div>
                    <strong style={{ fontSize: 16 }}>Reset email sent</strong>
                    <p className="small muted">Check {email} for the reset link.</p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => go('login')}
                    >
                      Back to sign in
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="field">
                      <label className="field-label" htmlFor="e-fg-email">
                        Email address
                      </label>
                      <input
                        id="e-fg-email"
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
                  </>
                )}
              </form>
            )}

            {view === 'verify' && (
              <div className="auth-entry-stack" style={{ alignItems: 'center', textAlign: 'center' }}>
                <div className="success-badge" style={{ background: 'var(--secondary-soft)' }}>
                  <Mail size={24} />
                </div>
                <p className="small" style={{ color: 'var(--ink-soft)', maxWidth: 360 }}>
                  We sent a verification link to <strong>{firebaseUser?.email}</strong>. Click it
                  to confirm your account.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                  <button className="btn btn-accent btn-lg" onClick={() => refreshAuthUser()}>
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
        )}
      </div>
    </div>
  );
};
