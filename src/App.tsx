import React, { useState } from 'react';
import { AuthEntryScreen } from './components/auth/AuthEntryScreen';
import { CommunitiesView } from './components/communities/CommunitiesView';
import { CommunityDetailView } from './components/communities/CommunityDetailView';
import { CreateHub } from './components/create/CreateHub';
import { DiscoverView } from './components/discover/DiscoverView';
import { FeedView } from './components/feed/FeedView';
import { InboxView } from './components/inbox/InboxView';
import { AppShell } from './components/layout/AppShell';
import { NotificationsView } from './components/notifications/NotificationsView';
import { ProfileView } from './components/profile/ProfileView';
import { AppProvider, useApp } from './store/AppContext';

const GUEST_KEY = 'common_guest_exploring';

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
  const { isAuthenticated, authLoading, firebaseUser } = useApp();
  const [guestAccepted, setGuestAccepted] = useState<boolean>(() => {
    try {
      // Respect deep shared links (#/communities/...) while showing Welcome/Login on fresh launch
      const hasDeepHash =
        window.location.hash.length > 2 && window.location.hash !== '#/';
      return hasDeepHash || sessionStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (authLoading) {
    return (
      <div className="auth-entry-screen">
        <div className="auth-entry-brand">
          <span className="auth-entry-wordmark">COMMON</span>
        </div>
      </div>
    );
  }

  // Show Login / Welcome screen FIRST when opening the app (Instagram/Reddit style),
  // while keeping "Explore as guest first" one tap away.
  if (!isAuthenticated && !guestAccepted && !firebaseUser) {
    return (
      <AuthEntryScreen
        onContinueAsGuest={() => {
          try {
            sessionStorage.setItem(GUEST_KEY, '1');
          } catch {
            // ignore
          }
          setGuestAccepted(true);
        }}
      />
    );
  }

  return (
    <AppShell>
      <RouterView />
    </AppShell>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <RootGate />
  </AppProvider>
);

export default App;
