import React from 'react';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const BrandGlyph: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    className="brand-glyph"
    width={size}
    height={size}
    viewBox="0 0 64 64"
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="18" fill="#171A20" />
    <circle cx="26" cy="32" r="13" fill="none" stroke="#D9F36A" strokeWidth="5.5" />
    <circle cx="38" cy="32" r="13" fill="none" stroke="#A99AF7" strokeWidth="5.5" />
  </svg>
);

export const TopBar: React.FC = () => {
  const { navigate, route, theme, toggleTheme, unreadNotificationsCount } = useApp();

  return (
    <header className="topbar">
      <div className="topbar-brand-slot">
        <button className="brand-mark" onClick={() => navigate('home')} aria-label="COMMON Home">
          <BrandGlyph size={28} />
          <span className="brand-wordmark">COMMON</span>
        </button>
      </div>

      <button
        type="button"
        className="topbar-search-btn"
        onClick={() => navigate('explore')}
        aria-label="Search people, communities, challenges"
      >
        <Search size={15} />
        <span>Search people, IDs, topics…</span>
      </button>

      <div className="topbar-actions">
        <button
          className="icon-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          aria-label="Toggle theme"
        >
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>

        <button
          className={`icon-btn ${route.path === 'notifications' ? 'icon-btn--active' : ''}`}
          onClick={() => navigate('notifications')}
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={17} />
          {unreadNotificationsCount > 0 && (
            <span className="notif-dot">{unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}</span>
          )}
        </button>
      </div>
    </header>
  );
};
