import React from 'react';
import {
  Bell,
  Calendar,
  CheckCheck,
  Flame,
  GitBranch,
  Heart,
  MessageCircle,
  MessageSquare,
  UserPlus,
  Users,
} from 'lucide-react';
import { formatRelativeTime } from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { NotificationKind } from '../../types';

const iconFor = (kind: NotificationKind) => {
  switch (kind) {
    case 'message':
    case 'message_request':
      return <MessageSquare size={16} />;
    case 'comment':
    case 'reply':
    case 'mention':
      return <MessageCircle size={16} />;
    case 'follow':
      return <UserPlus size={16} />;
    case 'community':
      return <Users size={16} />;
    case 'challenge':
      return <Flame size={16} />;
    case 'event':
      return <Calendar size={16} />;
    case 'project':
      return <GitBranch size={16} />;
    case 'like':
      return <Heart size={16} />;
  }
};

export const NotificationsView: React.FC = () => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = useApp();

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">Updates from your communities, messages, challenges, and posts.</p>
          </div>
          {unreadNotificationsCount > 0 && (
            <button className="btn btn-sm btn-outline" onClick={() => markAllNotificationsRead()}>
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <Bell size={22} />
          <p style={{ fontWeight: 600, color: 'var(--ink)' }}>You’re all caught up.</p>
          <p className="small">Notifications will appear here when people interact with you.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map((n) => (
            <button
              key={n.id}
              className={`notif-row ${!n.read ? 'notif-row--unread' : ''}`}
              onClick={async () => {
                await markNotificationRead(n.id);
                navigate(n.targetRoute, n.targetId);
              }}
            >
              <div className="notif-icon-wrap">{iconFor(n.kind)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{n.title}</strong>
                  <span className="small muted" style={{ whiteSpace: 'nowrap' }}>
                    {formatRelativeTime(n.createdAtMs)}
                  </span>
                </div>
                {n.body && <p className="small muted" style={{ marginTop: 3 }}>{n.body}</p>}
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
