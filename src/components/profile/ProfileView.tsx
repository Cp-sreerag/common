import React, { useState } from 'react';
import { Award, Edit3, Flag, Globe, LogIn, MapPin, MessageSquare, Shield } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';
import { ExperienceItem } from '../feed/ExperienceItem';
import { ProjectItem } from '../feed/ProjectItem';
import { ShowcaseItem } from '../feed/ShowcaseItem';
import { EditProfileModal } from './EditProfileModal';

type ProfileTab = 'overview' | 'projects' | 'events' | 'showcases' | 'saved' | 'safety';

export const ProfileView: React.FC<{ userId?: string }> = ({ userId }) => {
  const {
    state,
    currentUser,
    isAuthenticated,
    isFirebaseConfigured,
    openAuthModal,
    openReport,
    getUserById,
    navigate,
    toggleFollowUser,
    unblockUser,
    startConversationWith,
  } = useApp();

  const [tab, setTab] = useState<ProfileTab>('overview');
  const [editing, setEditing] = useState(false);

  // Guest visiting their own Profile route sees a friendly welcome card
  if (!userId && !isAuthenticated) {
    return (
      <section className="animate-in">
        <div className="success-panel" style={{ padding: '48px 28px' }}>
          <div className="success-badge" style={{ background: 'var(--secondary-soft)' }}>
            <LogIn size={24} />
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>Your COMMON identity</h1>
          <p className="muted" style={{ maxWidth: 460 }}>
            COMMON profiles showcase your interests, skills, projects, communities, and hosted
            experiences — not vanity follower counts.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn btn-accent"
              onClick={() => openAuthModal(isFirebaseConfigured ? 'register' : 'welcome')}
            >
              {isFirebaseConfigured ? 'Create account' : 'See auth setup'}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => openAuthModal(isFirebaseConfigured ? 'login' : 'welcome')}
            >
              Sign in
            </button>
          </div>
        </div>
      </section>
    );
  }

  const profile = userId ? getUserById(userId) : currentUser;
  const isMe = isAuthenticated && profile.id === currentUser.id;
  const isFollowing = state.followedUserIds.includes(profile.id);

  const myCommunities = state.communities.filter((c) => c.memberIds.includes(profile.id));
  const myProjects = state.projects.filter(
    (p) => p.creatorId === profile.id || p.contributorIds.includes(profile.id)
  );
  const eventsOrganized = state.experiences.filter((e) => e.organizerId === profile.id);
  const eventsAttended = state.experiences.filter(
    (e) => e.participantIds.includes(profile.id) && e.organizerId !== profile.id
  );
  const myShowcases = state.showcases.filter((s) => s.creatorId === profile.id);
  const savedItems = [
    ...state.discussions,
    ...state.experiences,
    ...state.projects,
    ...state.showcases,
  ].filter((x) => state.savedIds.includes(x.id));

  return (
    <section className="animate-in">
      <div className="profile-header-card">
        <div className="profile-identity-row">
          <div className="profile-identity-main">
            <Avatar user={profile} size={74} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>{profile.name}</h1>
                <span className="small muted">{profile.username}</span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--ink-soft)' }}>
                {profile.roleLine}
              </div>
              <div className="small muted" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={13} /> {profile.location}, {profile.state}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Globe size={13} /> {profile.languages.join(' · ')}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {isMe ? (
              <button className="btn btn-sm btn-outline" onClick={() => setEditing(true)}>
                <Edit3 size={14} /> Edit profile
              </button>
            ) : (
              <>
                <button
                  className="btn btn-sm btn-outline"
                  onClick={() => {
                    const id = startConversationWith(profile.id, `Direct · ${profile.roleLine}`);
                    if (id) navigate('inbox', { id });
                  }}
                >
                  <MessageSquare size={14} /> Message
                </button>
                <button
                  className={`btn btn-sm ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                  onClick={() => toggleFollowUser(profile.id)}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  className="btn btn-sm btn-ghost"
                  aria-label="Report or block user"
                  onClick={() =>
                    openReport({
                      targetType: 'user',
                      targetId: profile.id,
                      label: profile.name,
                      ownerId: profile.id,
                    })
                  }
                >
                  <Flag size={14} />
                </button>
              </>
            )}
          </div>
        </div>

        <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-soft)', maxWidth: '68ch' }}>
          {profile.bio || 'No biography added yet.'}
        </p>

        {/* Participation & Contribution metrics */}
        <div className="profile-contrib-strip">
          <div className="contrib-stat">
            <strong>{profile.contributionsCount}</strong>
            <span>Contributions</span>
          </div>
          <div className="contrib-stat">
            <strong>{myProjects.length}</strong>
            <span>Projects joined</span>
          </div>
          <div className="contrib-stat">
            <strong>{eventsOrganized.length + eventsAttended.length}</strong>
            <span>Experiences</span>
          </div>
          <div className="contrib-stat">
            <strong>{myCommunities.length}</strong>
            <span>Communities</span>
          </div>
        </div>
      </div>

      <div className="tabs-underline" role="tablist">
        {(
          [
            { k: 'overview', l: 'Overview' },
            { k: 'projects', l: `Projects (${myProjects.length})` },
            { k: 'events', l: `Experiences (${eventsOrganized.length + eventsAttended.length})` },
            { k: 'showcases', l: `Showcases (${myShowcases.length})` },
            ...(isMe
              ? [
                  { k: 'saved' as ProfileTab, l: `Saved (${savedItems.length})` },
                  { k: 'safety' as ProfileTab, l: 'Safety' },
                ]
              : []),
          ] as { k: ProfileTab; l: string }[]
        ).map((t) => (
          <button
            key={t.k}
            role="tab"
            aria-selected={tab === t.k}
            className={`tab-u ${tab === t.k ? 'tab-u--active' : ''}`}
            onClick={() => setTab(t.k)}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="grid-2">
            <div className="person-card">
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Interests</h3>
              <div className="skills-row">
                {profile.interests.map((i) => (
                  <span key={i} className="chip">
                    {i}
                  </span>
                ))}
              </div>
            </div>
            <div className="person-card">
              <h3 style={{ fontSize: 14, fontWeight: 700 }}>Skills &amp; expertise</h3>
              <div className="skills-row">
                {profile.skills.length === 0 ? (
                  <span className="small muted">None listed yet</span>
                ) : (
                  profile.skills.map((s) => (
                    <span key={s} className="chip chip-violet">
                      {s}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {profile.achievements.length > 0 && (
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
                Contribution milestones &amp; achievements
              </h3>
              <div className="grid-2">
                {profile.achievements.map((ach) => (
                  <div key={ach.id} className="achievement-card">
                    <div
                      className="achievement-icon"
                      style={{
                        background:
                          ach.accent === 'lime'
                            ? 'var(--accent)'
                            : ach.accent === 'violet'
                            ? 'var(--secondary-soft)'
                            : 'var(--ink)',
                        color: ach.accent === 'ink' ? 'var(--bg)' : 'var(--ink)',
                      }}
                    >
                      <Award size={18} />
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontWeight: 700,
                          fontSize: 14.5,
                        }}
                      >
                        {ach.title}
                      </div>
                      <div className="small muted">
                        {ach.context} · {ach.year}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Active communities</h3>
            <div className="grid-2">
              {myCommunities.map((c) => (
                <button
                  key={c.id}
                  className="resource-row"
                  style={{ width: '100%', textAlign: 'left', alignItems: 'center' }}
                  onClick={() => navigate('community-detail', { id: c.id })}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{c.name}</div>
                    <div className="small muted">
                      {c.category} · {c.memberIds.length} members
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <div className="feed-list">
          {myProjects.length === 0 ? (
            <div className="empty-state">No projects yet.</div>
          ) : (
            myProjects.map((p) => <ProjectItem key={p.id} item={p} />)
          )}
        </div>
      )}

      {tab === 'events' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
              Organized ({eventsOrganized.length})
            </h3>
            <div className="feed-list">
              {eventsOrganized.length === 0 ? (
                <p className="small muted">Has not organized an experience yet.</p>
              ) : (
                eventsOrganized.map((e) => <ExperienceItem key={e.id} item={e} />)
              )}
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
              Registered / attended ({eventsAttended.length})
            </h3>
            <div className="feed-list">
              {eventsAttended.length === 0 ? (
                <p className="small muted">No attended experiences yet.</p>
              ) : (
                eventsAttended.map((e) => <ExperienceItem key={e.id} item={e} />)
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'showcases' && (
        <div className="feed-list">
          {myShowcases.length === 0 ? (
            <div className="empty-state">No showcases published yet.</div>
          ) : (
            myShowcases.map((s) => <ShowcaseItem key={s.id} item={s} />)
          )}
        </div>
      )}

      {tab === 'saved' && isMe && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {savedItems.length === 0 ? (
            <div className="empty-state">Nothing saved yet. Bookmark items from the feed!</div>
          ) : (
            savedItems.map((item) => (
              <div key={item.id} className="resource-row">
                <div>
                  <span className="type-label" style={{ marginBottom: 4 }}>
                    {item.type}
                  </span>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{item.title}</div>
                  <div className="small muted">
                    {item.category} · {item.city}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'safety' && isMe && (
        <div className="creator-form-card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
            <Shield size={16} /> Blocked accounts &amp; safety
          </h3>
          {state.blockedUserIds.length === 0 ? (
            <p className="small muted">You have not blocked anyone.</p>
          ) : (
            state.blockedUserIds.map((bid) => {
              const u = getUserById(bid);
              return (
                <div key={bid} className="resource-row" style={{ alignItems: 'center' }}>
                  <span>{u.name}</span>
                  <button className="btn btn-sm btn-outline" onClick={() => unblockUser(bid)}>
                    Unblock
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {editing && <EditProfileModal onClose={() => setEditing(false)} />}
    </section>
  );
};
