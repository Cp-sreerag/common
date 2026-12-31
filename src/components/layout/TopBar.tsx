import React from 'react';
import { Bell, MapPin, MessageSquare, Moon, Search, Sun, WifiOff, X } from 'lucide-react';
import { INDIAN_CITIES, UI_COPY } from '../../data/constants';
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
  const {
    state,
    isAuthenticated,
    openAuthModal,
    isFirebaseConfigured,
    searchQuery,
    setSearchQuery,
    navigate,
    route,
    unreadNotificationsCount,
    unreadMessagesCount,
    setCity,
    toggleTheme,
    toggleLowBandwidth,
  } = useApp();

  const copy = UI_COPY[state.selectedLanguage];

  const handleSearchFocus = () => {
    if (route.path !== 'discover' && searchQuery.trim()) {
      navigate('discover');
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-brand-slot">
        <button
          className="brand-mark"
          onClick={() => navigate('home')}
          aria-label="COMMON Home"
        >
          <BrandGlyph size={28} />
          <span className="brand-wordmark">COMMON</span>
        </button>
      </div>

      <div className="topbar-search">
        <Search size={16} className="topbar-search-icon" />
        <input
          type="search"
          className="topbar-search-input"
          value={searchQuery}
          placeholder="Search COMMON…"
          title={copy.searchPlaceholder}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            if (e.target.value.trim() && route.path !== 'discover') {
              navigate('discover');
            }
          }}
          onFocus={handleSearchFocus}
          aria-label="Search COMMON"
        />
        {searchQuery && (
          <button
            className="topbar-search-clear"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="topbar-actions">
        <div className="city-pill" title="Filter discovery by Indian city">
          <MapPin size={13} />
          <select
            value={state.selectedCity}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Select city in India"
          >
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          className="icon-btn icon-btn--desktop-only"
          onClick={toggleLowBandwidth}
          title={
            state.lowBandwidthMode
              ? 'Low-bandwidth mode ON — click to restore images'
              : 'Enable low-bandwidth mode (pause images)'
          }
          aria-pressed={state.lowBandwidthMode}
          aria-label="Toggle low-bandwidth mode"
        >
          <WifiOff size={17} style={{ opacity: state.lowBandwidthMode ? 1 : 0.65 }} />
        </button>

        <button
          className="icon-btn"
          onClick={toggleTheme}
          title={`Switch to ${state.theme === 'light' ? 'dark' : 'light'} theme`}
          aria-label="Toggle theme"
        >
          {state.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>

        <button
          className="icon-btn"
          onClick={() => navigate('inbox')}
          aria-label="Inbox"
          title="Contextual Inbox"
        >
          <MessageSquare size={17} />
          {unreadMessagesCount > 0 && <span className="notif-dot">{unreadMessagesCount}</span>}
        </button>

        <button
          className="icon-btn"
          onClick={() => navigate('notifications')}
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={17} />
          {unreadNotificationsCount > 0 && (
            <span className="notif-dot">{unreadNotificationsCount}</span>
          )}
        </button>

        {!isAuthenticated && (
          <button
            className="btn btn-sm btn-primary topbar-signin-btn"
            onClick={() => openAuthModal(isFirebaseConfigured ? 'login' : 'welcome')}
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};
