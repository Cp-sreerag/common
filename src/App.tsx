import React from 'react';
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

export const App: React.FC = () => (
  <AppProvider>
    <AppShell>
      <RouterView />
    </AppShell>
  </AppProvider>
);

export default App;
