import React, { useEffect, useState } from 'react';
import { Calendar, Flame, GitBranch, MessageSquare, Search, Users } from 'lucide-react';
import { INTEREST_CATEGORIES, formatInr } from '../../data/constants';
import {
  getOrCreateDirectConversation,
  listChallenges,
  listCommunities,
  listEvents,
  listProjects,
  listRecentUsers,
  searchUsersGlobal,
} from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { Challenge, Community, EventItem, Project, UserProfile } from '../../types';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

type ExploreTab = 'people' | 'communities' | 'projects' | 'events' | 'challenges' | 'topics';

export const ExploreView: React.FC = () => {
  const {
    currentUser,
    followingIds,
    blockedUserIds,
    joinedCommunityIds,
    toggleFollow,
    toggleJoinCommunity,
    navigate,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<ExploreTab>('people');
  const [queryText, setQueryText] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('All');

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(false);

  // Global indexed user search (full name, username, COMMON ID)
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        if (queryText.trim()) {
          const found = await searchUsersGlobal(queryText.trim(), 20);
          if (active) setUsers(found);
        } else {
          const recent = await listRecentUsers(20);
          if (active) setUsers(recent);
        }
      } catch {
        if (active) setUsers([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [queryText]);

  useEffect(() => {
    Promise.all([
      listCommunities(30).catch(() => []),
      listProjects(30).catch(() => []),
      listEvents(30).catch(() => []),
      listChallenges(30).catch(() => []),
    ]).then(([c, p, e, ch]) => {
      setCommunities(c);
      setProjects(p);
      setEvents(e);
      setChallenges(ch);
    });
  }, []);

  const q = queryText.trim().toLowerCase();
  const match = (fields: (string | undefined)[]) =>
    !q || fields.some((f) => (f || '').toLowerCase().includes(q));
  const matchTopic = (cat: string) => selectedTopic === 'All' || cat === selectedTopic;

  const visibleUsers = users.filter(
    (u) => !blockedUserIds.includes(u.id) && (selectedTopic === 'All' || u.interests.includes(selectedTopic))
  );
  const filteredCommunities = communities.filter(
    (c) => matchTopic(c.category) && match([c.name, c.description, c.category, c.city])
  );
  const filteredProjects = projects.filter(
    (p) => matchTopic(p.category) && match([p.title, p.problemStatement, p.category, ...p.requiredSkills])
  );
  const filteredEvents = events.filter(
    (e) => matchTopic(e.category) && match([e.title, e.description, e.category, e.city, e.venue])
  );
  const filteredChallenges = challenges.filter(
    (ch) => matchTopic(ch.category) && match([ch.title, ch.description, ch.category])
  );

  const handleMessageUser = async (target: UserProfile) => {
    if (!currentUser || target.id === currentUser.id) return;
    try {
      const conv = await getOrCreateDirectConversation(
        currentUser,
        target.id,
        followingIds.includes(target.id),
        'Direct message'
      );
      navigate('messages', conv.id);
    } catch (err) {
      showToast((err as Error)?.message || 'Could not start conversation.', 'error');
    }
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Explore</h1>
        <p className="page-subtitle">
          Search people by name, username, or unique COMMON ID — or discover communities,
          projects, events, and creative challenges.
        </p>
      </div>

      <div className="discover-search-banner">
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--muted)',
            }}
          />
          <input
            className="input"
            style={{ paddingLeft: 40 }}
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search full name, @username, CMN-XXXXXX ID, community, or topic…"
            aria-label="Global search"
          />
        </div>

        <div className="filter-strip" style={{ marginBottom: 0, paddingBottom: 0 }}>
          {(
            [
              { k: 'people', l: 'People', icon: <Search size={13} /> },
              { k: 'communities', l: 'Communities', icon: <Users size={13} /> },
              { k: 'projects', l: 'Projects', icon: <GitBranch size={13} /> },
              { k: 'events', l: 'Events', icon: <Calendar size={13} /> },
              { k: 'challenges', l: 'Challenges', icon: <Flame size={13} /> },
              { k: 'topics', l: 'Topics' },
            ] as { k: ExploreTab; l: string; icon?: React.ReactNode }[]
          ).map((t) => (
            <button
              key={t.k}
              className={`filter-tab ${tab === t.k ? 'filter-tab--active' : ''}`}
              onClick={() => setTab(t.k)}
            >
              {t.icon}
              <span>{t.l}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'people' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {loading ? (
            <div className="empty-state">Searching members…</div>
          ) : visibleUsers.length === 0 ? (
            <div className="empty-state">
              <p style={{ fontWeight: 600, color: 'var(--ink)' }}>
                {queryText ? `No members found for “${queryText}”.` : 'No members to show yet.'}
              </p>
              <p className="small">Try searching by exact full name, username, or COMMON ID (e.g., CMN-XXXXXX).</p>
            </div>
          ) : (
            <div className="grid-2">
              {visibleUsers.map((u) => {
                const isMe = u.id === currentUser?.id;
                const isFollowing = followingIds.includes(u.id);
                return (
                  <article key={u.id} className="person-card">
                    <div className="person-card-top">
                      <button onClick={() => navigate('user-profile', u.id)}>
                        <Avatar user={u} size={46} />
                      </button>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <button
                          className="author-name"
                          style={{ display: 'block', textAlign: 'left' }}
                          onClick={() => navigate('user-profile', u.id)}
                        >
                          {u.name}
                        </button>
                        <div className="author-meta">
                          @{u.username} · <span className="chip-id">{u.commonId}</span>
                        </div>
                      </div>
                    </div>
                    {u.bio && (
                      <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                        {u.bio}
                      </p>
                    )}
                    <div className="skills-row">
                      {u.interests.slice(0, 3).map((i) => (
                        <span key={i} className="chip">{i}</span>
                      ))}
                    </div>
                    {!isMe && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                        <button
                          className={`btn btn-sm ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                          style={{ flex: 1 }}
                          onClick={() => toggleFollow(u.id)}
                        >
                          {isFollowing ? 'Following' : 'Follow'}
                        </button>
                        {u.privacy?.allowMessageRequests !== false && (
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => handleMessageUser(u)}
                          >
                            <MessageSquare size={14} /> Message
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'communities' && (
        filteredCommunities.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, color: 'var(--ink)' }}>Explore communities that match your interests.</p>
            <p className="small">No matching communities yet — start one in Communities.</p>
            <button className="btn btn-sm btn-accent" onClick={() => navigate('communities')}>
              Go to Communities
            </button>
          </div>
        ) : (
          <div className="grid-2">
            {filteredCommunities.map((c) => {
              const joined = joinedCommunityIds.includes(c.id);
              return (
                <article key={c.id} className="community-card">
                  {c.coverImage && (
                    <MediaFrame
                      src={c.coverImage}
                      alt={c.name}
                      className="community-card-cover"
                      onClick={() => navigate('community-detail', c.id)}
                    />
                  )}
                  <div className="community-card-body">
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="chip">{c.category}</span>
                      <span className="chip chip-outline">{c.city}</span>
                    </div>
                    <button
                      className="project-title"
                      style={{ fontSize: 17 }}
                      onClick={() => navigate('community-detail', c.id)}
                    >
                      {c.name}
                    </button>
                    <p className="small muted">{c.description}</p>
                    <div className="community-card-footer">
                      <span className="small muted">{c.memberCount} members</span>
                      <button
                        className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => toggleJoinCommunity(c.id)}
                      >
                        {joined ? 'Joined' : 'Join'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {tab === 'projects' && (
        filteredProjects.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, color: 'var(--ink)' }}>No open projects yet.</p>
            <p className="small">Launch a project inside a community or your profile.</p>
          </div>
        ) : (
          <div className="grid-2">
            {filteredProjects.map((p) => (
              <div key={p.id} className="person-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className="chip chip-violet">{p.status}</span>
                  <span className="small muted">{p.city}</span>
                </div>
                <strong style={{ fontSize: 16 }}>{p.title}</strong>
                <p className="small muted">{p.problemStatement}</p>
                <div className="skills-row">
                  {p.requiredSkills.map((s) => (
                    <span key={s} className="chip chip-outline">{s}</span>
                  ))}
                </div>
                <span className="small muted">
                  {p.contributorCount}/{p.targetCollaborators} contributors
                </span>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'events' && (
        filteredEvents.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, color: 'var(--ink)' }}>No upcoming events right now.</p>
            <p className="small">Check back soon or organize one inside a community.</p>
          </div>
        ) : (
          <div className="grid-2">
            {filteredEvents.map((e) => (
              <div key={e.id} className="person-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className="chip">{e.category}</span>
                  <span className="chip chip-lime">{formatInr(e.priceInr)}</span>
                </div>
                <strong style={{ fontSize: 16 }}>{e.title}</strong>
                <p className="small muted">
                  {e.startDateIso} · {e.timeLabel} · {e.format === 'online' ? 'Online' : e.city}
                </p>
                <span className="small muted">
                  {e.participantCount}/{e.capacity} registered
                </span>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'challenges' && (
        filteredChallenges.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, color: 'var(--ink)' }}>No active challenges right now. Check back soon.</p>
            <button className="btn btn-sm btn-accent" onClick={() => navigate('challenges')}>
              Start a challenge
            </button>
          </div>
        ) : (
          <div className="grid-2">
            {filteredChallenges.map((ch) => (
              <button
                key={ch.id}
                className="person-card"
                style={{ textAlign: 'left' }}
                onClick={() => navigate('challenge-detail', ch.id)}
              >
                <span className="chip chip-lime" style={{ alignSelf: 'flex-start' }}>{ch.category}</span>
                <strong style={{ fontSize: 16 }}>{ch.title}</strong>
                <p className="small muted">{ch.description}</p>
                <span className="small muted">
                  {ch.participantsCount} participants · {ch.submissionsCount} submissions · Ends {ch.endDateIso}
                </span>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'topics' && (
        <div className="category-pills-grid">
          <button
            className={`cat-pill ${selectedTopic === 'All' ? 'cat-pill--active' : ''}`}
            onClick={() => setSelectedTopic('All')}
          >
            All topics
          </button>
          {INTEREST_CATEGORIES.map((c) => (
            <button
              key={c}
              className={`cat-pill ${selectedTopic === c ? 'cat-pill--active' : ''}`}
              onClick={() => {
                setSelectedTopic(c);
                setTab('communities');
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
