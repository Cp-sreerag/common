import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Compass,
  GitBranch,
  HelpCircle,
  MessageSquare,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { INTEREST_CATEGORIES, UI_COPY, formatInr } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import type { ContentType, FeedItem } from '../../types';
import { MediaFrame } from '../common/MediaFrame';
import { DiscussionItem } from './DiscussionItem';
import { ExperienceItem } from './ExperienceItem';
import { ProjectItem } from './ProjectItem';
import { ShowcaseItem } from './ShowcaseItem';

type FilterKey = 'all' | ContentType;

const FILTERS: { key: FilterKey; label: string; icon?: React.ReactNode }[] = [
  { key: 'all', label: 'Everything' },
  { key: 'discussion', label: 'Discuss', icon: <MessageSquare size={13} /> },
  { key: 'experience', label: 'Experience', icon: <Calendar size={13} /> },
  { key: 'project', label: 'Projects', icon: <GitBranch size={13} /> },
  { key: 'showcase', label: 'Showcase', icon: <Sparkles size={13} /> },
];

export const FeedView: React.FC = () => {
  const {
    state,
    navigate,
    openDetail,
    setCity,
    togglePreferredInterest,
    getUserById,
    getCommunityById,
  } = useApp();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showInterests, setShowInterests] = useState(false);
  const copy = UI_COPY[state.selectedLanguage];

  const isVisible = (ownerId: string) => !state.blockedUserIds.includes(ownerId);

  const feedItems = useMemo<FeedItem[]>(() => {
    const d = state.discussions.filter((x) => isVisible(x.authorId));
    const e = state.experiences.filter((x) => isVisible(x.organizerId));
    const p = state.projects.filter((x) => isVisible(x.creatorId));
    const s = state.showcases.filter((x) => isVisible(x.creatorId));
    const maxLen = Math.max(d.length, e.length, p.length, s.length);
    const mixed: FeedItem[] = [];
    for (let i = 0; i < maxLen; i++) {
      if (d[i]) mixed.push(d[i]);
      if (e[i]) mixed.push(e[i]);
      if (s[i]) mixed.push(s[i]);
      if (p[i]) mixed.push(p[i]);
    }

    return mixed.filter((item) => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (state.selectedCity !== 'All India' && item.city !== state.selectedCity) {
        return false;
      }
      if (
        state.preferredInterests.length > 0 &&
        !state.preferredInterests.includes(item.category)
      ) {
        return false;
      }
      return true;
    });
  }, [
    state.discussions,
    state.experiences,
    state.projects,
    state.showcases,
    state.blockedUserIds,
    state.selectedCity,
    state.preferredInterests,
    filter,
  ]);

  // Curated meaningful daily engagement modules (no addictive streaks or noise)
  const interestingToday = state.discussions[0];
  const openCollab = state.projects.find((p) => p.status === 'Recruiting') || state.projects[0];
  const questionWorthExploring =
    state.discussions.find((d) => d.responses.length <= 1) || state.discussions[1];
  const upcomingWorkshop = state.experiences[0];
  const weeklyPick = state.showcases[0];
  const pulseCommunity = state.communities.find((c) => c.announcements && c.announcements.length > 0);
  const learningOp = state.experiences.find((e) => e.isFree) || state.experiences[1];

  return (
    <section>
      <div className="home-hero-bar">
        <div className="home-hero-text">
          <span className="home-hero-eyebrow">
            COMMON · {state.selectedCity === 'All India' ? 'Across India' : state.selectedCity}
          </span>
          <div className="home-hero-line">{copy.tagline}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${showInterests ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setShowInterests((v) => !v)}
            aria-expanded={showInterests}
          >
            <SlidersHorizontal size={14} />
            {state.preferredInterests.length > 0
              ? `Interests (${state.preferredInterests.length})`
              : 'Customize feed'}
          </button>
          <button className="btn btn-sm btn-accent" onClick={() => navigate('create')}>
            <Plus size={15} /> Start something
          </button>
        </div>
      </div>

      {showInterests && (
        <div
          className="person-card animate-pop"
          style={{ marginBottom: 18, background: 'var(--surface)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <strong style={{ fontSize: 14 }}>Choose topics for your Home feed</strong>
              <div className="small muted">
                Leave empty to see everything across disciplines.
              </div>
            </div>
            {state.preferredInterests.length > 0 && (
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => state.preferredInterests.forEach(togglePreferredInterest)}
              >
                Clear all
              </button>
            )}
          </div>
          <div className="category-pills-grid">
            {INTEREST_CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`cat-pill ${
                  state.preferredInterests.includes(cat) ? 'cat-pill--active' : ''
                }`}
                onClick={() => togglePreferredInterest(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Meaningful Daily Discovery Strip (curated, calm, non-repetitive) */}
      {filter === 'all' && state.selectedCity === 'All India' && state.preferredInterests.length === 0 && (
        <div className="curated-grid" aria-label="Curated daily highlights">
          {interestingToday && (
            <button className="curated-tile curated-tile--wide" onClick={() => openDetail(interestingToday)}>
              <span className="type-label">
                <Sparkles size={12} /> Interesting Today
              </span>
              <strong>{interestingToday.title}</strong>
              <span className="small muted">
                {getUserById(interestingToday.authorId).name} · {interestingToday.category} ·{' '}
                {interestingToday.responses.length} responses
              </span>
            </button>
          )}

          {pulseCommunity && pulseCommunity.announcements && (
            <button
              className="curated-tile"
              onClick={() => navigate('community-detail', { id: pulseCommunity.id })}
            >
              <span className="type-label">
                <Users size={12} /> Community Pulse
              </span>
              <strong>{pulseCommunity.announcements[0].title}</strong>
              <span className="small muted">{pulseCommunity.name}</span>
            </button>
          )}

          {openCollab && (
            <button className="curated-tile" onClick={() => openDetail(openCollab)}>
              <span className="type-label">
                <GitBranch size={12} /> Open Collaboration
              </span>
              <strong>{openCollab.title}</strong>
              <span className="small muted">
                {openCollab.contributorIds.length}/{openCollab.targetCollaborators} contributors ·{' '}
                {openCollab.requiredSkills.slice(0, 2).join(', ')}
              </span>
            </button>
          )}

          {questionWorthExploring && (
            <button className="curated-tile" onClick={() => openDetail(questionWorthExploring)}>
              <span className="type-label">
                <HelpCircle size={12} /> Question Worth Exploring
              </span>
              <strong>{questionWorthExploring.title}</strong>
              <span className="small muted">
                {questionWorthExploring.responses.length} reply · Add your perspective
              </span>
            </button>
          )}

          {learningOp && (
            <button className="curated-tile" onClick={() => openDetail(learningOp)}>
              <span className="type-label">
                <Compass size={12} /> Learning &amp; Participation
              </span>
              <strong>{learningOp.title}</strong>
              <span className="small muted">
                {learningOp.dateLabel} · {formatInr(learningOp.priceInr)}
              </span>
            </button>
          )}

          {weeklyPick && (
            <button className="curated-tile curated-tile--media" onClick={() => openDetail(weeklyPick)}>
              <MediaFrame
                src={weeklyPick.mediaImage}
                alt={weeklyPick.title}
                className="curated-tile-thumb"
              />
              <div style={{ minWidth: 0 }}>
                <span className="type-label">Weekly Discovery · What People Are Creating</span>
                <strong style={{ display: 'block', marginTop: 2 }}>{weeklyPick.title}</strong>
                <span className="small muted">
                  by {getUserById(weeklyPick.creatorId).name} ·{' '}
                  {getCommunityById(weeklyPick.communityId)?.name || weeklyPick.city}
                </span>
              </div>
              <ArrowRight size={16} className="muted" style={{ flexShrink: 0 }} />
            </button>
          )}

          {upcomingWorkshop && (
            <button
              className="curated-tile curated-tile--accent"
              onClick={() => navigate('discover')}
            >
              <span className="type-label" style={{ color: 'var(--accent-ink)' }}>
                <Calendar size={12} /> Upcoming Experience
              </span>
              <strong>{upcomingWorkshop.title}</strong>
              <span className="small" style={{ color: 'var(--accent-ink)', opacity: 0.85 }}>
                {upcomingWorkshop.dateLabel} · {upcomingWorkshop.city} ·{' '}
                {formatInr(upcomingWorkshop.priceInr)}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="filter-strip" role="tablist" aria-label="Filter home feed">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            className={`filter-tab ${filter === f.key ? 'filter-tab--active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.icon}
            <span>{f.label}</span>
          </button>
        ))}
      </div>

      {feedItems.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--ink)' }}>
            No matching {filter === 'all' ? 'items' : `${filter}s`} for your current filters.
          </p>
          <p className="small">Broaden your city or interest selection, or start something new.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => {
                setCity('All India');
                state.preferredInterests.forEach(togglePreferredInterest);
                setFilter('all');
              }}
            >
              Reset feed filters
            </button>
            <button className="btn btn-sm btn-accent" onClick={() => navigate('create')}>
              Create
            </button>
          </div>
        </div>
      ) : (
        <div className="feed-list">
          {feedItems.map((item) => {
            switch (item.type) {
              case 'discussion':
                return <DiscussionItem key={item.id} item={item} />;
              case 'experience':
                return <ExperienceItem key={item.id} item={item} />;
              case 'project':
                return <ProjectItem key={item.id} item={item} />;
              case 'showcase':
                return <ShowcaseItem key={item.id} item={item} />;
            }
          })}
        </div>
      )}
    </section>
  );
};
