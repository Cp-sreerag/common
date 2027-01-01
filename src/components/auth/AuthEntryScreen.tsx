import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { isUsernameAvailable, normalizeUsername } from '../../services/firestoreService';
import { isNativePlatform } from '../../services/nativeBridge';
import { useApp } from '../../store/AppContext';
import { BrandGlyph } from '../layout/TopBar';

type EntryView = 'welcome' | 'login' | 'register' | 'forgot';

const revealInput = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
  const el = e.currentTarget;
  window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 240);
};

export const AuthEntryScreen: React.FC = () => {
  const {
    isFirebaseConfigured,
    firebaseUser,
    needsOnboarding,
    authBusy,
    authError,
    clearAuthError,
    loginWithEmail,
    registerWithEmail,
    completeOnboarding,
    loginWithGoogle,
    sendPasswordReset,
    logout,
  } = useApp();

  const [view, setView] = useState<EntryView>('welcome');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'ok' | 'taken'>('idle');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [location, setLocation] = useState('Kochi');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [localError, setLocalError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const isAndroid = isNativePlatform();
  const displayError = localError || authError;
  const errorBannerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (displayError) {
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [displayError]);

  const go = (next: EntryView) => {
    setLocalError('');
    setResetSent(false);
    clearAuthError();
    setView(next);
  };

  const checkTimerRef = React.useRef<number | null>(null);
  const checkSeqRef = React.useRef(0);

  const checkUsername = (raw: string) => {
    if (checkTimerRef.current) window.clearTimeout(checkTimerRef.current);
    const clean = normalizeUsername(raw);
    if (clean.length < 3 || !isFirebaseConfigured) {
      setUsernameStatus('idle');
      return;
    }
    const seq = ++checkSeqRef.current;
    setUsernameStatus('checking');
    checkTimerRef.current = window.setTimeout(async () => {
      try {
        const ok = await isUsernameAvailable(clean, firebaseUser?.uid);
        if (seq === checkSeqRef.current) {
          setUsernameStatus(ok ? 'ok' : 'taken');
        }
      } catch {
        if (seq === checkSeqRef.current) setUsernameStatus('idle');
      }
    }, 320);
  };

  const toggleInterest = (cat: string) => {
    setInterests((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const passwordValid =
    password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!email.trim() || !password) {
      setLocalError('Enter both your email address and password.');
      return;
    }
    await loginWithEmail(email, password);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const cleanUser = normalizeUsername(username);
    if (name.trim().length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (cleanUser.length < 3) {
      setLocalError('Username must be at least 3 characters (letters, numbers, or _).');
      return;
    }
    if (usernameStatus === 'taken') {
      setLocalError(`@${cleanUser} is already taken. Please pick another username.`);
      return;
    }
    if (!email.includes('@')) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!passwordValid) {
      setLocalError('Password must be at least 8 characters and include a letter and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }
    await registerWithEmail({
      name: name.trim(),
      username: cleanUser,
      email: email.trim(),
      password,
      location,
      interests,
    });
  };

  const handleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    const cleanUser = normalizeUsername(username);
    const finalName = name.trim() || firebaseUser?.displayName || '';
    if (finalName.length < 2) {
      setLocalError('Please enter your full name.');
      return;
    }
    if (cleanUser.length < 3) {
      setLocalError('Choose a username (at least 3 characters).');
      return;
    }
    if (usernameStatus === 'taken') {
      setLocalError(`@${cleanUser} is already taken.`);
      return;
    }
    await completeOnboarding({
      name: finalName,
      username: cleanUser,
      location,
      bio,
      interests,
    });
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!email.includes('@')) {
      setLocalError('Enter the email address for your account.');
      return;
    }
    const ok = await sendPasswordReset(email);
    if (ok) setResetSent(true);
  };

  // Post-Google-login (or incomplete profile) onboarding step
  if (firebaseUser && needsOnboarding) {
    return (
      <div className="auth-entry-screen">
        <div className="auth-entry-card animate-in">
          <div className="auth-entry-brand">
            <BrandGlyph size={40} />
            <span className="auth-entry-wordmark">COMMON</span>
          </div>
          <div style={{ textAlign: 'center' }}>
            <h1 className="auth-entry-heading">Finish your profile</h1>
            <p className="small muted">Choose your unique username and interests.</p>
          </div>
          {displayError && <div role="alert" className="auth-error-banner">{displayError}</div>}
          <form onSubmit={handleOnboarding} className="auth-entry-form">
            <div className="field">
              <label className="field-label" htmlFor="ob-name">Full name</label>
              <input
                id="ob-name"
                className="input"
                value={name || firebaseUser.displayName || ''}
                onFocus={revealInput}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ob-user">Username</label>
              <input
                id="ob-user"
                className="input"
                value={username}
                onFocus={revealInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setUsername(val);
                  checkUsername(val);
                }}
                placeholder="letters, numbers, _"
              />
              {usernameStatus === 'checking' && <span className="field-hint">Checking availability…</span>}
              {usernameStatus === 'ok' && <span className="field-hint" style={{ color: 'var(--positive)' }}>Available!</span>}
              {usernameStatus === 'taken' && <span className="field-error">Username already taken.</span>}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ob-city">City</label>
              <select id="ob-city" className="select" value={location} onChange={(e) => setLocation(e.target.value)}>
                {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ob-bio">Short bio (optional)</label>
              <textarea
                id="ob-bio"
                className="textarea"
                style={{ minHeight: 72 }}
                value={bio}
                onFocus={revealInput}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What do you like making, learning, or exploring?"
              />
            </div>
            <div className="field">
              <span className="field-label">Interests (optional)</span>
              <div className="category-pills-grid">
                {INTEREST_CATEGORIES.slice(0, 12).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-pill ${interests.includes(cat) ? 'cat-pill--active' : ''}`}
                    onClick={() => toggleInterest(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-accent btn-lg" disabled={authBusy}>
              <ShieldCheck size={16} />
              {authBusy ? 'Saving…' : 'Create my COMMON profile'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => logout()}>
              Use a different account
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-entry-screen">
      <div className="auth-entry-card animate-in">
        {view !== 'welcome' && (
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
                A community platform for makers, learners, photographers, designers, developers,
                and curious people building things together.
              </p>
            </div>

            <div className="auth-entry-highlights">
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon"><Users size={16} /></span>
                <div>
                  <strong>Communities &amp; projects</strong>
                  <span>Share progress, collaborate, and organize</span>
                </div>
              </div>
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon auth-highlight-icon--violet"><Flame size={16} /></span>
                <div>
                  <strong>Creative challenges</strong>
                  <span>Participate, learn skills, and share work</span>
                </div>
              </div>
              <div className="auth-highlight-row">
                <span className="auth-highlight-icon auth-highlight-icon--lime"><Calendar size={16} /></span>
                <div>
                  <strong>Direct messaging &amp; events</strong>
                  <span>Connect with real people by name or COMMON ID</span>
                </div>
              </div>
            </div>

            <div className="auth-entry-actions">
              <button className="btn btn-accent btn-lg" style={{ width: '100%' }} onClick={() => go('register')}>
                Create account
              </button>
              <button className="btn btn-outline btn-lg" style={{ width: '100%' }} onClick={() => go('login')}>
                Sign in
              </button>
            </div>
          </div>
        )}

        {view !== 'welcome' && (
          <div className="auth-entry-stack">
            <div style={{ textAlign: 'center' }}>
              <h1 className="auth-entry-heading">
                {view === 'login' ? 'Sign in' : view === 'register' ? 'Create account' : 'Reset password'}
              </h1>
            </div>

            {!isFirebaseConfigured && (
              <div className="auth-setup-banner">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Firebase is not configured</strong>
                  <p style={{ marginTop: 2 }}>
                    Set <code>VITE_FIREBASE_*</code> environment variables in <code>.env.local</code>{' '}
                    (or GitHub Secrets) to enable live accounts.
                  </p>
                </div>
              </div>
            )}

            {displayError && (
              <div ref={errorBannerRef} role="alert" className="auth-error-banner">
                {displayError}
              </div>
            )}

            {view === 'login' && (
              <form onSubmit={handleLogin} className="auth-entry-form">
                <div className="field">
                  <label className="field-label" htmlFor="li-email">Email</label>
                  <input
                    id="li-email"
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
                    <label className="field-label" htmlFor="li-pass">Password</label>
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
                      id="li-pass"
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
                      className="pass-toggle-btn"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn btn-accent btn-lg" disabled={!isFirebaseConfigured || authBusy}>
                  {authBusy ? 'Signing in…' : 'Sign in'}
                </button>

                {!isAndroid ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-lg"
                    disabled={!isFirebaseConfigured || authBusy}
                    onClick={() => loginWithGoogle()}
                  >
                    Continue with Google
                  </button>
                ) : (
                  <p className="small muted" style={{ textAlign: 'center', fontSize: 12 }}>
                    Use email &amp; password on the Android app.
                  </p>
                )}

                <p className="small muted" style={{ textAlign: 'center' }}>
                  Don’t have an account?{' '}
                  <button type="button" style={{ fontWeight: 700, color: 'var(--ink)' }} onClick={() => go('register')}>
                    Create account
                  </button>
                </p>
              </form>
            )}

            {view === 'register' && (
              <form onSubmit={handleRegister} className="auth-entry-form">
                <div className="field">
                  <label className="field-label" htmlFor="rg-name">Full name</label>
                  <input
                    id="rg-name"
                    className="input"
                    autoComplete="name"
                    value={name}
                    onFocus={revealInput}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="form-row-2">
                  <div className="field">
                    <label className="field-label" htmlFor="rg-user">Username</label>
                    <input
                      id="rg-user"
                      className="input"
                      autoComplete="username"
                      value={username}
                      onFocus={revealInput}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        checkUsername(e.target.value);
                      }}
                      placeholder="your_handle"
                    />
                    <span
                      className="field-hint"
                      style={{
                        minHeight: 16,
                        lineHeight: '16px',
                        color:
                          usernameStatus === 'ok'
                            ? 'var(--positive)'
                            : usernameStatus === 'taken'
                            ? 'var(--danger)'
                            : undefined,
                      }}
                    >
                      {usernameStatus === 'checking'
                        ? 'Checking…'
                        : usernameStatus === 'ok'
                        ? 'Available'
                        : usernameStatus === 'taken'
                        ? 'Taken'
                        : ''}
                    </span>
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="rg-city">City</label>
                    <select id="rg-city" className="select" value={location} onChange={(e) => setLocation(e.target.value)}>
                      {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="rg-email">Email</label>
                  <input
                    id="rg-email"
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
                  <label className="field-label" htmlFor="rg-pass">Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="rg-pass"
                      type={showPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      className="input"
                      style={{ paddingRight: 42 }}
                      value={password}
                      onFocus={revealInput}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="8+ chars, letters & number"
                    />
                    <button
                      type="button"
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPass((v) => !v)}
                      className="pass-toggle-btn"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <span className="field-hint" style={{ color: password && passwordValid ? 'var(--positive)' : undefined }}>
                    At least 8 characters including a letter and a number.
                  </span>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="rg-cpass">Confirm password</label>
                  <input
                    id="rg-cpass"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input"
                    value={confirmPassword}
                    onFocus={revealInput}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                  />
                </div>
                <div className="field">
                  <span className="field-label">Interests (optional)</span>
                  <div className="category-pills-grid">
                    {INTEREST_CATEGORIES.slice(0, 10).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`cat-pill ${interests.includes(cat) ? 'cat-pill--active' : ''}`}
                        onClick={() => toggleInterest(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-accent btn-lg" disabled={!isFirebaseConfigured || authBusy}>
                  {authBusy ? 'Creating account…' : 'Create account'}
                </button>

                {!isAndroid && (
                  <button
                    type="button"
                    className="btn btn-outline btn-lg"
                    disabled={!isFirebaseConfigured || authBusy}
                    onClick={() => loginWithGoogle()}
                  >
                    Sign up with Google
                  </button>
                )}

                <p className="small muted" style={{ textAlign: 'center' }}>
                  Already have an account?{' '}
                  <button type="button" style={{ fontWeight: 700, color: 'var(--ink)' }} onClick={() => go('login')}>
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {view === 'forgot' && (
              <form onSubmit={handleForgot} className="auth-entry-form">
                {resetSent ? (
                  <div className="success-panel" style={{ padding: 20 }}>
                    <div className="success-badge"><CheckCircle2 size={24} /></div>
                    <strong>Reset link sent</strong>
                    <p className="small muted">Check {email} to choose a new password.</p>
                    <button type="button" className="btn btn-primary" onClick={() => go('login')}>
                      Back to sign in
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="field">
                      <label className="field-label" htmlFor="fg-email">Account email</label>
                      <input
                        id="fg-email"
                        type="email"
                        className="input"
                        value={email}
                        onFocus={revealInput}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={!isFirebaseConfigured || authBusy}>
                      <KeyRound size={16} /> Send reset link
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
