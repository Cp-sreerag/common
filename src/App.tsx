import React from 'react';
import { AuthEntryScreen } from './components/auth/AuthEntryScreen';
import { AuthModal } from './components/auth/AuthModal';
import { CommunitiesView } from './components/communities/CommunitiesView';
import { CommunityDetailView } from './components/communities/CommunityDetailView';
import { CreateHub } from './components/create/CreateHub';
import { DiscoverView } from './components/discover/DiscoverView';
import { FeedView } from './components/feed/FeedView';
import { InboxView } from './components/inbox/InboxView';
import { AppShell } from './components/layout/AppShell';
import { ShareModal } from './components/common/ShareModal';
import { ToastHost } from './components/layout/ToastHost';
import { BrandGlyph } from './components/layout/TopBar';
import { ContentDetailModal } from './components/feed/ContentDetailModal';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ProfileView } from './components/profile/ProfileView';
import { AppProvider, useApp } from './store/AppContext';

const RouterView: React.FC = () => {
  const { route } = useApp();

  switch (route.path) {
    case 'home':
      return <FeedView />;
    case 'discover':
      return <DiscoverView />;
    case 'communities':
      return <CommunitiesView />;
    case 'community-detail':
      return <CommunityDetailView communityId={route.id} />;
    case 'create':
      return <CreateHub initialType={route.createType} />;
    case 'profile':
      return <ProfileView />;
    case 'user-profile':
      return <ProfileView userId={route.id} />;
    case 'notifications':
      return <NotificationsView />;
    case 'inbox':
      return <InboxView activeConversationId={route.id} />;
    default:
      return <FeedView />;
  }
};

const RootGate: React.FC = () => {
  const { isAuthenticated, authLoading, firebaseUser, route, openAuthModal } = useApp();

  if (authLoading) {
    return (
      <div className="auth-entry-screen">
        <div className="auth-entry-brand">
          <BrandGlyph size={40} />
          <span className="auth-entry-wordmark">COMMON</span>
        </div>
      </div>
    );
  }

  // Signed-in users get the full COMMON ecosystem.
  if (isAuthenticated || firebaseUser) {
    return (
      <AppShell>
        <RouterView />
      </AppShell>
    );
  }

  // Signed-out visitors opening a DIRECT shared link (#/communities/<id> or #/profile/<id>)
  // can view ONLY that shared public page in read-only mode. Every action prompts sign-up/login.
  const isDirectSharedView =
    (route.path === 'community-detail' && Boolean(route.id)) ||
    (route.path === 'user-profile' && Boolean(route.id));

  if (isDirectSharedView) {
    return (
      <div className="app-shell">
        <header className="topbar" style={{ justifyContent: 'space-between' }}>
          <button
            className="brand-mark"
            onClick={() => openAuthModal('login', 'Sign in to explore all of COMMON.')}
          >
            <BrandGlyph size={28} />
            <span>COMMON</span>
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => openAuthModal('login', 'Sign in to like, comment, join, or create.')}
            >
              Sign in
            </button>
            <button
              className="btn btn-sm btn-accent"
              onClick={() => openAuthModal('register', 'Create an account to participate on COMMON.')}
            >
              Join
            </button>
          </div>
        </header>

        <div
          style={{
            background: 'var(--secondary-soft)',
            color: 'var(--ink)',
            padding: '10px 16px',
            fontSize: 13,
            textAlign: 'center',
            borderBottom: '1px solid var(--border)',
          }}
        >
          Read-only preview of a shared link. <strong>Sign in or create an account</strong> to
          like, comment, join, or publish.
        </div>

        <main
          className="main-col"
          style={{ maxWidth: 920, margin: '0 auto', padding: '22px 16px 48px', width: '100%' }}
        >
          {route.path === 'community-detail' ? (
            <CommunityDetailView communityId={route.id} readOnlyPreview />
          ) : (
            <ProfileView userId={route.id} />
          )}
        </main>

        <ContentDetailModal />
        <ShareModal />
        <AuthModal />
        <ToastHost />
      </div>
    );
  }

  // Default entry for all signed-out visitors: Welcome / Create Account / Sign In.
  return <AuthEntryScreen />;
};

export const App: React.FC = () => (
  <AppProvider>
    <RootGate />
  </AppProvider>
);

export default App;
