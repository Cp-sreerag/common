import React from 'react';
import { WifiOff } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ConfirmModal } from '../common/ConfirmModal';
import { ReportModal } from '../common/ReportModal';
import { ShareModal } from '../common/ShareModal';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { ToastHost } from './ToastHost';
import { TopBar } from './TopBar';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    isOnline,
    firebaseUser,
    resendVerification,
    refreshFirebaseUser,
    confirmOptions,
    closeConfirm,
    route,
  } = useApp();

  const isWide = route.path === 'messages' || route.path === 'analytics' || route.path === 'explore';

  return (
    <div className="app-shell">
      <TopBar />

      {!isOnline && (
        <div role="status" className="status-banner status-banner--warning">
          <WifiOff size={14} />
          <span>You are offline. Changes require an internet connection to sync.</span>
        </div>
      )}

      {firebaseUser && !firebaseUser.emailVerified && (
        <div className="status-banner status-banner--info">
          <span>Please verify {firebaseUser.email} to secure your account.</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-sm btn-outline" onClick={() => refreshFirebaseUser()}>
              I verified
            </button>
            <button className="btn btn-sm btn-ghost" onClick={() => resendVerification()}>
              Resend
            </button>
          </div>
        </div>
      )}

      <div className={`workspace ${isWide ? 'workspace--wide' : 'workspace--clean'}`}>
        <Sidebar />
        <main className="main-col">{children}</main>
      </div>

      <MobileNav />
      <ShareModal />
      <ReportModal />
      <ConfirmModal options={confirmOptions} onClose={closeConfirm} />
      <ToastHost />
    </div>
  );
};
