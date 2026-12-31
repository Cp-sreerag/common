import React from 'react';
import { Compass, Home, Plus, User, Users } from 'lucide-react';
import { UI_COPY } from '../../data/constants';
import { useApp } from '../../store/AppContext';

export const MobileNav: React.FC = () => {
  const { state, route, navigate } = useApp();
  const copy = UI_COPY[state.selectedLanguage];

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button
        className={`mobile-nav-btn ${route.path === 'home' ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('home')}
      >
        <Home size={20} strokeWidth={route.path === 'home' ? 2.4 : 1.9} />
        <span>{copy.home}</span>
      </button>

      <button
        className={`mobile-nav-btn ${route.path === 'discover' ? 'mobile-nav-btn--active' : ''}`}
        onClick={() => navigate('discover')}
      >
        <Compass size={20} strokeWidth={route.path === 'discover' ? 2.4 : 1.9} />
        <span>{copy.discover}</span>
      </button>

      <button
        className="mobile-nav-create"
        onClick={() => navigate('create')}
        aria-label={copy.create}
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      <button
        className={`mobile-nav-btn ${
          route.path === 'communities' || route.path === 'community-detail'
            ? 'mobile-nav-btn--active'
            : ''
        }`}
        onClick={() => navigate('communities')}
      >
        <Users
          size={20}
          strokeWidth={
            route.path === 'communities' || route.path === 'community-detail' ? 2.4 : 1.9
          }
        />
        <span>{copy.communities}</span>
      </button>

      <button
        className={`mobile-nav-btn ${
          route.path === 'profile' || route.path === 'user-profile'
            ? 'mobile-nav-btn--active'
            : ''
        }`}
        onClick={() => navigate('profile')}
      >
        <User
          size={20}
          strokeWidth={
            route.path === 'profile' || route.path === 'user-profile' ? 2.4 : 1.9
          }
        />
        <span>{copy.profile}</span>
      </button>
    </nav>
  );
};
