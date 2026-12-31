import React from 'react';
import {
  Bell,
  Compass,
  Globe,
  Home,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  RotateCcw,
  User,
  Users,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, UI_COPY } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import type { LanguageCode } from '../../types';
import { Avatar } from '../common/Avatar';

export const Sidebar: React.FC = () => {
  const {
    state,
    currentUser,
    isAuthenticated,
    isFirebaseConfigured,
    openAuthModal,
    logout,
    route,
    navigate,
    setLanguage,
    unreadNotificationsCount,
    unreadMessagesCount,
    resetDemoData,
  } = useApp();

  const copy = UI_COPY[state.selectedLanguage];

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <nav className="sidebar-nav">
        <button
          className={`nav-item ${route.path === 'home' ? 'nav-item--active' : ''}`}
          onClick={() => navigate('home')}
        >
          <Home size={18} />
          <span>{copy.home}</span>
        </button>

        <button
          className={`nav-item ${route.path === 'discover' ? 'nav-item--active' : ''}`}
          onClick={() => navigate('discover')}
        >
          <Compass size={18} />
          <span>{copy.discover}</span>
        </button>

        <button
          className="nav-item nav-item--create"
          onClick={() => navigate('create')}
        >
          <Plus size={19} strokeWidth={2.5} />
          <span>{copy.create}</span>
        </button>

        <button
          className={`nav-item ${
            route.path === 'communities' || route.path === 'community-detail'
              ? 'nav-item--active'
              : ''
          }`}
          onClick={() => navigate('communities')}
        >
          <Users size={18} />
          <span>{copy.communities}</span>
        </button>

        <button
          className={`nav-item ${
            route.path === 'profile' || route.path === 'user-profile'
              ? 'nav-item--active'
              : ''
          }`}
          onClick={() => navigate('profile')}
        >
          <User size={18} />
          <span>{copy.profile}</span>
        </button>
      </nav>

      <div className="sidebar-utility">
        <button
          className={`nav-item ${route.path === 'notifications' ? 'nav-item--active' : ''}`}
          onClick={() => navigate('notifications')}
        >
          <Bell size={17} />
          <span>Notifications</span>
          {unreadNotificationsCount > 0 && (
            <span className="nav-badge">{unreadNotificationsCount}</span>
          )}
        </button>

        <button
          className={`nav-item ${route.path === 'inbox' ? 'nav-item--active' : ''}`}
          onClick={() => navigate('inbox')}
        >
          <MessageSquare size={17} />
          <span>Inbox</span>
          {unreadMessagesCount > 0 && <span className="nav-badge">{unreadMessagesCount}</span>}
        </button>
      </div>

      <div className="sidebar-footer">
        {isAuthenticated ? (
          <>
            <button
              className="author-inline"
              onClick={() => navigate('profile')}
              style={{ width: '100%' }}
            >
              <Avatar user={currentUser} size={34} />
              <div style={{ minWidth: 0 }}>
                <div
                  className="author-name"
                  style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {currentUser.name}
                </div>
                <div className="author-meta">
                  {currentUser.location} · {currentUser.contributionsCount} contribs
                </div>
              </div>
            </button>
            <button
              className="sidebar-pref-row"
              onClick={() => logout()}
              style={{ padding: 0, textAlign: 'left', color: 'var(--muted)' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <LogOut size={12} /> Sign out
              </span>
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>
              Browsing as guest
            </div>
            <p className="small muted" style={{ fontSize: 11.5, lineHeight: 1.4 }}>
              {isFirebaseConfigured
                ? 'Sign in to publish, join circles, save items, and collaborate.'
                : 'Connect Firebase in .env.local to enable live accounts & cloud sync.'}
            </p>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => openAuthModal(isFirebaseConfigured ? 'register' : 'welcome')}
            >
              <LogIn size={13} /> {isFirebaseConfigured ? 'Sign in / Join' : 'Account setup'}
            </button>
          </div>
        )}

        <hr className="divider" />

        <div className="sidebar-pref-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Globe size={13} /> Language
          </span>
          <select
            className="sidebar-lang-select"
            value={state.selectedLanguage}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            aria-label="Interface language preview"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </div>

        <button
          className="sidebar-pref-row"
          onClick={resetDemoData}
          style={{ padding: 0, textAlign: 'left', color: 'var(--muted)' }}
          title="Reset localStorage prototype data"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RotateCcw size={12} /> Reset demo data
          </span>
        </button>
      </div>
    </aside>
  );
};
