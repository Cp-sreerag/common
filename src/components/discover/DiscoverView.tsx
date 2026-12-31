import React, { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search, TrendingUp, Users } from 'lucide-react';
import {
  formatInr,
  INDIAN_CITIES,
  INTEREST_CATEGORIES,
  TRENDING_INTERESTS,
} from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const DiscoverView: React.FC = () => {
  const {
    state,
    searchQuery,
    setSearchQuery,
    setCity,
    navigate,
    openDetail,
    toggleJoinCommunity,
    toggleFollowUser,
    getUserById,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const q = searchQuery.trim().toLowerCase();

  const matchCity = (city: string) =>
    state.selectedCity === 'All India' || city === state.selectedCity;

  const matchQuery = (fields: (string | undefined)[]) =>
    !q || fields.some((f) => (f || '').toLowerCase().includes(q));

  const matchCat = (cat: string) =>
    selectedCategory === 'All' || cat === selectedCategory;

  const filteredCommunities = useMemo(
    () =>
      state.communities.filter(
        (c) =>
          matchCat(c.category) &&
          matchCity(c.city) &&
          matchQuery([c.name, c.description, c.category, c.city, ...c.tags])
      ),
    [state.communities, selectedCategory, state.selectedCity, q]
  );

  const filteredExperiences = useMemo(
    () =>
      state.experiences.filter(
        (e) =>
          matchCat(e.category) &&
          matchCity(e.city) &&
          matchQuery([e.title, e.description, e.category, e.city, e.venue])
      ),
    [state.experiences, selectedCategory, state.selectedCity, q]
  );

  const filteredProjects = useMemo(
    () =>
      state.projects.filter(
        (p) =>
          matchCat(p.category) &&
          matchCity(p.city) &&
          matchQuery([p.title, p.problemStatement, p.category, ...p.requiredSkills])
      ),
    [state.projects, selectedCategory, state.selectedCity, q]
  );

  const filteredDiscussions = useMemo(
    () =>
      state.discussions.filter(
        (d) =>
          matchCat(d.category) &&
          matchCity(d.city) &&
          matchQuery([d.title, d.body, d.category, ...d.tags])
      ),
    [state.discussions, selectedCategory, state.selectedCity, q]
  );

  const filteredPeople = useMemo(
    () =>
      state.users.filter(
        (u) =>
          u.id !== state.currentUserId &&
          (selectedCategory === 'All' || u.interests.includes(selectedCategory)) &&
          matchCity(u.location) &&
          matchQuery([u.name, u.username, u.roleLine, u.location, ...u.interests, ...u.skills])
      ),
    [state.users, state.currentUserId, selectedCategory, state.selectedCity, q]
  );

  const newCreators = filteredPeople.filter((u) => u.isNewCreator);

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Discover across India</h1>
            <p className="page-subtitle">
              Find communities, hands-on workshops, open projects, and curious minds beyond your
              existing circle.
            </p>
          </div>
          {(selectedCategory !== 'All' || state.selectedCity !== 'All India' || q) && (
            <button
              className="btn btn-sm btn-outline"
              onClick={() => {
                setSelectedCategory('All');
                setCity('All India');
                setSearchQuery('');
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      <div className="discover-search-banner">
        <div className="discover-search-row">
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search robotics, origami, Kochi, astronomy, pottery, creators…"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 190 }}>
            <MapPin size={16} className="muted" />
            <select
              className="select"
              value={state.selectedCity}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Filter by Indian city"
            >
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All India' ? 'India (All cities)' : `${c}, India`}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="category-pills-grid">
          <button
            className={`cat-pill ${selectedCategory === 'All' ? 'cat-pill--active' : ''}`}
            onClick={() => setSelectedCategory('All')}
          >
            All interests
          </button>
          {INTEREST_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`cat-pill ${selectedCategory === cat ? 'cat-pill--active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Trending interests */}
      {!q && selectedCategory === 'All' && (
        <div className="discover-section">
          <div className="section-header">
            <h2>Trending interests</h2>
            <span className="small muted">
              <TrendingUp size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
              Updated weekly
            </span>
          </div>
          <div className="trending-grid">
            {TRENDING_INTERESTS.map((t) => (
              <button
                key={t.name}
                className="trending-tile"
                onClick={() => setSearchQuery(t.name.split(' ')[0])}
              >
                <strong>{t.name}</strong>
                <span>{t.count.toLocaleString('en-IN')} curious members</span>
                <span style={{ color: 'var(--positive)', fontWeight: 600 }}>{t.growth}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Local & upcoming experiences */}
      <div className="discover-section">
        <div className="section-header">
          <h2>
            {state.selectedCity === 'All India'
              ? 'Upcoming experiences'
              : `Local experiences in ${state.selectedCity}`}
          </h2>
          <span className="small muted">{filteredExperiences.length} found</span>
        </div>
        {filteredExperiences.length === 0 ? (
          <div className="empty-state">No matching experiences. Try switching cities or categories.</div>
        ) : (
          <div className="grid-2">
            {filteredExperiences.map((exp) => (
              <article key={exp.id} className="community-card">
                <MediaFrame
                  src={exp.coverImage}
                  alt={exp.title}
                  className="community-card-cover"
                  onClick={() => openDetail(exp)}
                />
                <div className="community-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span className="chip">{exp.category}</span>
                    <span className="chip chip-lime">{formatInr(exp.priceInr)}</span>
                  </div>
                  <button
                    className="project-title"
                    style={{ fontSize: 16.5 }}
                    onClick={() => openDetail(exp)}
                  >
                    {exp.title}
                  </button>
                  <p className="small muted">
                    {exp.dateLabel} · {exp.format === 'online' ? 'Online' : exp.city}
                  </p>
                  <div className="community-card-footer">
                    <span className="small muted">{exp.participantIds.length} registered</span>
                    <button className="btn btn-sm btn-outline" onClick={() => openDetail(exp)}>
                      View details <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Popular communities */}
      <div className="discover-section">
        <div className="section-header">
          <h2>Popular communities</h2>
          <button className="rail-link" onClick={() => navigate('communities')}>
            Browse all
          </button>
        </div>
        {filteredCommunities.length === 0 ? (
          <div className="empty-state">No communities match this filter yet.</div>
        ) : (
          <div className="grid-2">
            {filteredCommunities.map((comm) => {
              const joined = comm.memberIds.includes(state.currentUserId);
              return (
                <article key={comm.id} className="community-card">
                  <MediaFrame
                    src={comm.coverImage}
                    alt={comm.name}
                    className="community-card-cover"
                    onClick={() => navigate('community-detail', { id: comm.id })}
                  />
                  <div className="community-card-body">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="chip">{comm.category}</span>
                      <span className="chip chip-outline">{comm.city}</span>
                    </div>
                    <button
                      className="project-title"
                      style={{ fontSize: 17 }}
                      onClick={() => navigate('community-detail', { id: comm.id })}
                    >
                      {comm.name}
                    </button>
                    <p className="small muted" style={{ lineHeight: 1.5 }}>
                      {comm.description}
                    </p>
                    <div className="community-card-footer">
                      <span className="small muted">
                        <Users size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                        {comm.memberIds.length} members
                      </span>
                      <button
                        className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => toggleJoinCommunity(comm.id)}
                      >
                        {joined ? 'Joined' : 'Join'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Interesting projects */}
      <div className="discover-section">
        <div className="section-header">
          <h2>Open projects seeking collaborators</h2>
          <span className="small muted">{filteredProjects.length} active</span>
        </div>
        <div className="grid-3">
          {filteredProjects.map((proj) => (
            <button
              key={proj.id}
              className="trending-tile"
              style={{ gap: 8, padding: 18 }}
              onClick={() => openDetail(proj)}
            >
              <span className="chip chip-violet" style={{ alignSelf: 'flex-start' }}>
                {proj.status}
              </span>
              <strong style={{ fontSize: 15, lineHeight: 1.3 }}>{proj.title}</strong>
              <span style={{ lineHeight: 1.45 }}>
                {proj.requiredSkills.slice(0, 3).join(' · ')}
              </span>
              <span style={{ color: 'var(--ink)', fontWeight: 600, marginTop: 'auto' }}>
                {proj.contributorIds.length}/{proj.targetCollaborators} contributors · {proj.city}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Interesting people & new creators */}
      <div className="discover-section">
        <div className="section-header">
          <h2>Interesting people &amp; new creators</h2>
          <span className="small muted">Connected by craft &amp; curiosity</span>
        </div>
        <div className="grid-3">
          {(newCreators.length > 0 && !q ? [...newCreators, ...filteredPeople.filter((p) => !p.isNewCreator)] : filteredPeople).map(
            (person) => {
              const following = state.followedUserIds.includes(person.id);
              return (
                <article key={person.id} className="person-card">
                  <div className="person-card-top">
                    <button onClick={() => navigate('user-profile', { id: person.id })}>
                      <Avatar user={person} size={42} />
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <button
                        className="author-name"
                        onClick={() => navigate('user-profile', { id: person.id })}
                      >
                        {person.name}
                      </button>
                      <div className="author-meta">{person.location}</div>
                    </div>
                  </div>
                  <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                    {person.roleLine}
                  </p>
                  <div className="skills-row">
                    {person.interests.slice(0, 3).map((i) => (
                      <span key={i} className="chip">
                        {i}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                    <span className="small muted">{person.contributionsCount} contribs</span>
                    <button
                      className={`btn btn-sm ${following ? 'btn-outline' : 'btn-secondary'}`}
                      onClick={() => toggleFollowUser(person.id)}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  </div>
                </article>
              );
            }
          )}
        </div>
      </div>

      {/* Recommended discussions */}
      <div className="discover-section">
        <div className="section-header">
          <h2>Recommended discussions</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredDiscussions.map((d) => {
            const author = getUserById(d.authorId);
            return (
              <button
                key={d.id}
                className="resource-row"
                style={{ textAlign: 'left', width: '100%' }}
                onClick={() => openDetail(d)}
              >
                <div>
                  <span className="type-label" style={{ marginBottom: 4 }}>
                    <span className="type-dot type-dot--discuss" /> {d.category} · {author.name}
                  </span>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                    {d.title}
                  </div>
                  <div className="small muted" style={{ marginTop: 4 }}>
                    {d.responses.length} replies · {d.likes} appreciations
                  </div>
                </div>
                <ArrowRight size={16} className="muted" style={{ flexShrink: 0, marginTop: 6 }} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
