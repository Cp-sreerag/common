import React from 'react';
import {
  BarChart3,
  Compass,
  Flame,
  Home,
  MessageSquare,
  Settings,
  Shield,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';

export const Sidebar: React.FC = () => {
  const {
    currentUser,
    isModerator,
    route,
    navigate,
    unreadMessagesCount,
  } = useApp();

  const isActive = (...paths: string[]) => paths.includes(route.path);

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <nav className="sidebar-nav">
        <button
          className={`nav-item ${isActive('home') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('home')}
        >
          <Home size={18} />
          <span>Home</span>
        </button>

        <button
          className={`nav-item ${isActive('explore') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('explore')}
        >
          <Compass size={18} />
          <span>Explore</span>
        </button>

        <button
          className={`nav-item ${isActive('communities', 'community-detail') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('communities')}
        >
          <Users size={18} />
          <span>Communities</span>
        </button>

        <button
          className={`nav-item ${isActive('messages') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('messages')}
        >
          <MessageSquare size={18} />
          <span>Messages</span>
          {unreadMessagesCount > 0 && <span className="nav-badge">{unreadMessagesCount}</span>}
        </button>

        <button
          className={`nav-item ${isActive('profile', 'user-profile') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('profile')}
        >
          <User size={18} />
          <span>Profile</span>
        </button>
      </nav>

      <div className="sidebar-utility">
        <button
          className={`nav-item ${isActive('challenges', 'challenge-detail') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('challenges')}
        >
          <Flame size={17} />
          <span>Challenges</span>
        </button>

        <button
          className={`nav-item ${isActive('analytics') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('analytics')}
        >
          <BarChart3 size={17} />
          <span>Analytics</span>
        </button>

        <button
          className={`nav-item ${isActive('settings') ? 'nav-item--active' : ''}`}
          onClick={() => navigate('settings')}
        >
          <Settings size={17} />
          <span>Settings</span>
        </button>

        {isModerator && (
          <button
            className={`nav-item ${isActive('moderation') ? 'nav-item--active' : ''}`}
            onClick={() => navigate('moderation')}
          >
            <Shield size={17} />
            <span>Moderation</span>
          </button>
        )}
      </div>

      {currentUser && (
        <div className="sidebar-footer">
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
                @{currentUser.username} · {currentUser.commonId}
              </div>
            </div>
          </button>
        </div>
      )}
    </aside>
  );
};
