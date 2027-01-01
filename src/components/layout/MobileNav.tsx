import React from 'react';
import { Compass, Home, MessageSquare, User, Users } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const MobileNav: React.FC = () => {
  const { route, navigate, unreadMessagesCount } = useApp();
  const is = (...paths: string[]) => paths.includes(route.path);

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button
        className={`mobile-nav-btn ${is('home') ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('home')}
      >
        <Home size={20} strokeWidth={is('home') ? 2.4 : 1.9} />
        <span>Home</span>
      </button>

      <button
        className={`mobile-nav-btn ${is('explore', 'challenges', 'challenge-detail') ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('explore')}
      >
        <Compass size={20} strokeWidth={is('explore', 'challenges', 'challenge-detail') ? 2.4 : 1.9} />
        <span>Explore</span>
      </button>

      <button
        className={`mobile-nav-btn ${is('communities', 'community-detail') ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('communities')}
      >
        <Users size={20} strokeWidth={is('communities', 'community-detail') ? 2.4 : 1.9} />
        <span>Communities</span>
      </button>

      <button
        className={`mobile-nav-btn ${is('messages') ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('messages')}
        style={{ position: 'relative' }}
      >
        <MessageSquare size={20} strokeWidth={is('messages') ? 2.4 : 1.9} />
        <span>Messages</span>
        {unreadMessagesCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 4,
              right: 12,
              minWidth: 15,
              height: 15,
              padding: '0 4px',
              borderRadius: 999,
              background: 'var(--accent)',
              color: 'var(--accent-ink)',
              fontSize: 9.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
          </span>
        )}
      </button>

      <button
        className={`mobile-nav-btn ${is('profile', 'user-profile', 'settings', 'analytics') ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('profile')}
      >
        <User size={20} strokeWidth={is('profile', 'user-profile', 'settings', 'analytics') ? 2.4 : 1.9} />
        <span>Profile</span>
      </button>
    </nav>
  );
};
