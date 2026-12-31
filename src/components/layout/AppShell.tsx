import React from 'react';
import { WifiOff } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AuthModal } from '../auth/AuthModal';
import { ReportModal } from '../common/ReportModal';
import { ShareModal } from '../common/ShareModal';
import { UpiSheet } from '../common/UpiSheet';
import { ContentDetailModal } from '../feed/ContentDetailModal';
import { MobileNav } from './MobileNav';
import { RightPanel } from './RightPanel';
import { Sidebar } from './Sidebar';
import { ToastHost } from './ToastHost';
import { TopBar } from './TopBar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, isOnline, firebaseUser, openAuthModal } = useApp();
  const wide =
    route.path === 'discover' ||
    route.path === 'communities' ||
    route.path === 'community-detail' ||
    route.path === 'create' ||
    route.path === 'inbox';

  return (
    <div className="app-shell">
      <TopBar />

      {!isOnline && (
        <div
          role="status"
          style={{
            background: 'var(--warning-bg)',
            color: 'var(--warning)',
            padding: '8px 16px',
            fontSize: 12.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <WifiOff size={14} />
          <span>You’re offline — browsing cached public content. Changes sync once reconnected.</span>
        </div>
      )}

      {firebaseUser && !firebaseUser.emailVerified && (
        <div
          style={{
            background: 'var(--secondary-soft)',
            color: 'var(--ink)',
            padding: '8px 16px',
            fontSize: 12.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            flexWrap: 'wrap',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <span>Please verify your email ({firebaseUser.email}) to unlock full publishing.</span>
          <button
            className="btn btn-sm btn-outline"
            style={{ height: 26, fontSize: 11.5 }}
            onClick={() => openAuthModal('verify')}
          >
            Verify now
          </button>
        </div>
      )}

      <div className={`workspace ${wide ? 'workspace--wide' : ''}`}>
        <Sidebar />
        <main className="main-col">{children}</main>
        {!wide && <RightPanel />}
      </div>
      <MobileNav />
      <ContentDetailModal />
      <ShareModal />
      <ReportModal />
      <UpiSheet />
      <AuthModal />
      <ToastHost />
    </div>
  );
};
