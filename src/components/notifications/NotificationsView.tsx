import React from 'react';
import {
  AtSign,
  Calendar,
  CheckCheck,
  GitBranch,
  LogIn,
  MessageCircle,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { NotificationKind } from '../../types';

const iconFor = (kind: NotificationKind) => {
  switch (kind) {
    case 'community':
      return <Users size={16} />;
    case 'reply':
      return <MessageCircle size={16} />;
    case 'project':
      return <GitBranch size={16} />;
    case 'event':
    case 'organizer':
      return <Calendar size={16} />;
    case 'follower':
      return <UserPlus size={16} />;
    case 'mention':
      return <AtSign size={16} />;
  }
};

export const NotificationsView: React.FC = () => {
  const {
    state,
    isAuthenticated,
    isFirebaseConfigured,
    openAuthModal,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
    openDetail,
    unreadNotificationsCount,
  } = useApp();

  if (!isAuthenticated) {
    return (
      <section className="animate-in">
        <div className="success-panel" style={{ padding: '44px 28px' }}>
          <div className="success-badge" style={{ background: 'var(--secondary-soft)' }}>
            <LogIn size={24} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Notifications</h1>
          <p className="muted" style={{ maxWidth: 440 }}>
            Sign in to receive updates for replies, community announcements, project invitations,
            and event registrations.
          </p>
          <button
            className="btn btn-accent"
            onClick={() => openAuthModal(isFirebaseConfigured ? 'login' : 'welcome')}
          >
            {isFirebaseConfigured ? 'Sign in' : 'See auth setup'}
          </button>
        </div>
      </section>
    );
  }

  const handleOpen = (n: (typeof state.notifications)[number]) => {
    markNotificationRead(n.id);
    if (n.targetRoute === 'community-detail' && n.targetId) {
      navigate('community-detail', { id: n.targetId });
    } else if (n.targetRoute === 'user-profile' && n.targetId) {
      navigate('user-profile', { id: n.targetId });
    } else if (n.targetId) {
      const all = [
        ...state.discussions,
        ...state.experiences,
        ...state.projects,
        ...state.showcases,
      ];
      const match = all.find((item) => item.id === n.targetId);
      navigate('home');
      if (match) openDetail(match);
    }
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">
              Updates tied to your communities, discussions, projects, and hosted experiences.
            </p>
          </div>
          {unreadNotificationsCount > 0 && (
            <button className="btn btn-sm btn-outline" onClick={markAllNotificationsRead}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {state.notifications.map((n) => (
          <button
            key={n.id}
            className={`notif-row ${!n.read ? 'notif-row--unread' : ''}`}
            onClick={() => handleOpen(n)}
          >
            <div className="notif-icon-wrap">{iconFor(n.kind)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{n.title}</strong>
                <span className="small muted" style={{ whiteSpace: 'nowrap' }}>
                  {n.timeLabel}
                </span>
              </div>
              <p className="small muted" style={{ marginTop: 3 }}>
                {n.body}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
