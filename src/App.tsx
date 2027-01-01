import React from 'react';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { AuthEntryScreen } from './components/auth/AuthEntryScreen';
import { ChallengeDetailView } from './components/challenges/ChallengeDetailView';
import { ChallengesView } from './components/challenges/ChallengesView';
import { CommunitiesView } from './components/communities/CommunitiesView';
import { CommunityDetailView } from './components/communities/CommunityDetailView';
import { ExploreView } from './components/explore/ExploreView';
import { HomeFeedView } from './components/feed/HomeFeedView';
import { AppShell } from './components/layout/AppShell';
import { ToastHost } from './components/layout/ToastHost';
import { BrandGlyph } from './components/layout/TopBar';
import { MessagesView } from './components/messages/MessagesView';
import { ModerationView } from './components/moderation/ModerationView';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ProfileView } from './components/profile/ProfileView';
import { SettingsView } from './components/settings/SettingsView';
import { AppProvider, useApp } from './store/AppContext';

const RouterView: React.FC = () => {
  const { route } = useApp();

  switch (route.path) {
    case 'home':
      return <HomeFeedView />;
    case 'explore':
      return <ExploreView />;
    case 'communities':
      return <CommunitiesView />;
    case 'community-detail':
      return <CommunityDetailView communityId={route.id} />;
    case 'messages':
      return <MessagesView activeConversationId={route.id} />;
    case 'profile':
      return <ProfileView />;
    case 'user-profile':
      return <ProfileView userId={route.id} />;
    case 'challenges':
      return <ChallengesView />;
    case 'challenge-detail':
      return <ChallengeDetailView challengeId={route.id} />;
    case 'analytics':
      return <AnalyticsView />;
    case 'notifications':
      return <NotificationsView />;
    case 'settings':
      return <SettingsView />;
    case 'moderation':
      return <ModerationView />;
    default:
      return <HomeFeedView />;
  }
};

const RootGate: React.FC = () => {
  const { isAuthenticated, authLoading, route, navigate } = useApp();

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

  if (isAuthenticated) {
    return (
      <AppShell>
        <RouterView />
      </AppShell>
    );
  }

  // Signed-out visitors opening a direct shared community link can view ONLY that page read-only.
  if (route.path === 'community-detail' && route.id) {
    return (
      <div className="app-shell">
        <header className="topbar" style={{ justifyContent: 'space-between' }}>
          <button className="brand-mark" onClick={() => navigate('home')}>
            <BrandGlyph size={28} />
            <span>COMMON</span>
          </button>
          <button className="btn btn-sm btn-accent" onClick={() => navigate('home')}>
            Sign in / Join
          </button>
        </header>
        <div className="status-banner status-banner--info">
          Read-only preview of a shared link. Sign in or create an account to participate.
        </div>
        <main className="main-col" style={{ maxWidth: 880, margin: '0 auto', padding: '22px 16px 48px', width: '100%' }}>
          <CommunityDetailView communityId={route.id} readOnlyPreview />
        </main>
        <ToastHost />
      </div>
    );
  }

  return <AuthEntryScreen />;
};

export const App: React.FC = () => (
  <AppProvider>
    <RootGate />
  </AppProvider>
);

export default App;
