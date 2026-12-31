import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  Globe,
  Lock,
  Megaphone,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';
import { DiscussionItem } from '../feed/DiscussionItem';
import { ExperienceItem } from '../feed/ExperienceItem';
import { ProjectItem } from '../feed/ProjectItem';

type CommTab =
  | 'activity'
  | 'announcements'
  | 'discussions'
  | 'events'
  | 'projects'
  | 'resources'
  | 'members'
  | 'admin';

export const CommunityDetailView: React.FC<{
  communityId?: string;
  readOnlyPreview?: boolean;
}> = ({ communityId, readOnlyPreview = false }) => {
  const {
    state,
    isAuthenticated,
    navigate,
    getUserById,
    toggleJoinCommunity,
    toggleFollowCommunity,
    addCommunityAnnouncement,
    updateCommunityDetails,
    removeDiscussion,
    removeCommunityMember,
    openShare,
  } = useApp();

  const [tab, setTab] = useState<CommTab>('activity');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const community =
    state.communities.find((c) => c.id === communityId) || state.communities[0];

  const [editDesc, setEditDesc] = useState(community?.description || '');

  if (!community) return null;

  const admin = getUserById(community.adminId);
  const isAdmin = isAuthenticated && state.currentUserId === community.adminId;
  const joined = isAuthenticated && community.memberIds.includes(state.currentUserId);
  const following = isAuthenticated && community.followerIds.includes(state.currentUserId);

  const announcements = community.announcements || [];
  const discussions = state.discussions.filter((d) => d.communityId === community.id);
  const events = state.experiences.filter((e) => e.communityId === community.id);
  const projects = state.projects.filter((p) => p.communityId === community.id);
  const members = community.memberIds.map(getUserById);

  const handlePublishAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    addCommunityAnnouncement(community.id, annTitle, annBody);
    setAnnTitle('');
    setAnnBody('');
  };

  return (
    <section className="animate-in">
      {!readOnlyPreview && (
        <button
          className="btn btn-sm btn-ghost"
          style={{ marginBottom: 12 }}
          onClick={() => navigate('communities')}
        >
          <ArrowLeft size={15} /> All communities
        </button>
      )}

      <div className="community-hero">
        <MediaFrame
          src={community.coverImage}
          alt={community.name}
          className="community-hero-cover"
        />
        <div className="community-hero-body">
          <div className="feed-meta-row">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="chip chip-violet">{community.category}</span>
              <span className="chip chip-outline">
                {community.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
                {community.isPrivate ? 'Private' : 'Public'}
              </span>
              <span className="small muted">
                {community.city} · {community.foundedLabel}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="btn btn-sm btn-outline"
                onClick={() =>
                  openShare({
                    title: community.name,
                    subtitle: `${community.category} community · ${community.memberIds.length} members`,
                    hash: `#/communities/${community.id}`,
                  })
                }
              >
                <Share2 size={14} /> Share
              </button>
              <button
                className="btn btn-sm btn-outline"
                onClick={() => toggleFollowCommunity(community.id)}
              >
                <Bell size={14} />
                {following ? 'Following' : 'Follow'}
              </button>
              <button
                className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-accent'}`}
                onClick={() => toggleJoinCommunity(community.id)}
              >
                {joined ? (
                  <>
                    <Check size={14} /> Leave community
                  </>
                ) : (
                  'Join community'
                )}
              </button>
            </div>
          </div>

          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, lineHeight: 1.15 }}>
            {community.name}
          </h1>

          <p style={{ fontSize: 15, color: 'var(--ink-soft)', maxWidth: '72ch', lineHeight: 1.6 }}>
            {community.description}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              flexWrap: 'wrap',
              paddingTop: 12,
              borderTop: '1px solid var(--border)',
            }}
          >
            <span className="small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Users size={15} className="muted" />
              <strong>{community.memberIds.length}</strong> members
            </span>
            <button
              className="author-inline"
              onClick={() => navigate('user-profile', { id: admin.id })}
            >
              <Avatar user={admin} size={24} />
              <span className="small">
                Steward: <strong>{admin.name}</strong>
              </span>
            </button>
            <div className="skills-row">
              {community.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="tabs-underline" role="tablist">
        {(
          [
            { k: 'activity', l: 'Activity' },
            { k: 'announcements', l: `Announcements (${announcements.length})` },
            { k: 'discussions', l: `Discussions (${discussions.length})` },
            { k: 'events', l: `Events (${events.length})` },
            { k: 'projects', l: `Projects (${projects.length})` },
            { k: 'resources', l: `Resources (${community.resources.length})` },
            { k: 'members', l: `Members (${members.length})` },
            ...(isAdmin ? [{ k: 'admin' as CommTab, l: 'Admin' }] : []),
          ] as { k: CommTab; l: string }[]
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

      {tab === 'activity' && (
        <div className="feed-list">
          {community.rules.length > 0 && (
            <div
              style={{
                padding: 18,
                borderRadius: 'var(--r-lg)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontWeight: 700,
                  fontSize: 13.5,
                  marginBottom: 8,
                }}
              >
                <ShieldCheck size={16} /> Community guidelines
              </div>
              <ol
                style={{
                  paddingLeft: 18,
                  listStyle: 'decimal',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                {community.rules.map((r) => (
                  <li key={r} className="small" style={{ color: 'var(--ink-soft)' }}>
                    {r}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {announcements.slice(0, 1).map((a) => (
            <div
              key={a.id}
              className="resource-row"
              style={{ borderLeft: '3px solid var(--accent)' }}
            >
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="notif-icon-wrap" style={{ background: 'var(--accent-soft)' }}>
                  <Megaphone size={16} />
                </div>
                <div>
                  <strong style={{ fontSize: 14.5 }}>{a.title}</strong>
                  <p className="small muted" style={{ marginTop: 3 }}>
                    {a.body}
                  </p>
                </div>
              </div>
            </div>
          ))}
          {discussions.map((d) => (
            <DiscussionItem key={d.id} item={d} />
          ))}
          {events.map((e) => (
            <ExperienceItem key={e.id} item={e} />
          ))}
          {projects.map((p) => (
            <ProjectItem key={p.id} item={p} />
          ))}
        </div>
      )}

      {tab === 'announcements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {announcements.length === 0 ? (
            <div className="empty-state">No announcements posted yet.</div>
          ) : (
            announcements.map((a) => {
              const author = getUserById(a.authorId);
              return (
                <div key={a.id} className="resource-row">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div className="notif-icon-wrap" style={{ background: 'var(--accent-soft)' }}>
                      <Megaphone size={16} />
                    </div>
                    <div>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15.5 }}>
                        {a.title}
                      </strong>
                      <p className="small" style={{ color: 'var(--ink-soft)', marginTop: 4 }}>
                        {a.body}
                      </p>
                      <div className="small muted" style={{ marginTop: 6 }}>
                        Posted by {author.name} · {a.createdAt}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'discussions' && (
        <div className="feed-list">
          {discussions.length === 0 ? (
            <div className="empty-state">No discussions here yet.</div>
          ) : (
            discussions.map((d) => <DiscussionItem key={d.id} item={d} />)
          )}
        </div>
      )}

      {tab === 'events' && (
        <div className="feed-list">
          {events.length === 0 ? (
            <div className="empty-state">No upcoming events in this community yet.</div>
          ) : (
            events.map((e) => <ExperienceItem key={e.id} item={e} />)
          )}
        </div>
      )}

      {tab === 'projects' && (
        <div className="feed-list">
          {projects.length === 0 ? (
            <div className="empty-state">No active projects yet.</div>
          ) : (
            projects.map((p) => <ProjectItem key={p.id} item={p} />)
          )}
        </div>
      )}

      {tab === 'resources' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {community.resources.length === 0 ? (
            <div className="empty-state">No shared guides or datasets yet.</div>
          ) : (
            community.resources.map((res) => {
              const author = getUserById(res.authorId);
              return (
                <div key={res.id} className="resource-row">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div className="notif-icon-wrap">
                      <BookOpen size={16} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>
                          {res.title}
                        </strong>
                        <span className="chip">{res.kind}</span>
                      </div>
                      <p className="small muted">{res.summary}</p>
                      <div className="small muted" style={{ marginTop: 4 }}>
                        Curated by {author.name}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="grid-3">
          {members.map((m) => (
            <div key={m.id} className="person-card">
              <button
                className="person-card-top"
                style={{ textAlign: 'left' }}
                onClick={() => navigate('user-profile', { id: m.id })}
              >
                <Avatar user={m} size={40} />
                <div>
                  <div className="author-name">{m.name}</div>
                  <div className="author-meta">
                    {m.location} · {m.contributionsCount} contribs
                  </div>
                </div>
              </button>
              <p className="small muted">{m.roleLine}</p>
              {isAdmin && m.id !== community.adminId && (
                <button
                  className="btn btn-sm btn-ghost"
                  style={{ color: 'var(--danger)', alignSelf: 'flex-start' }}
                  onClick={() => removeCommunityMember(community.id, m.id)}
                >
                  Remove member
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'admin' && isAdmin && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="creator-form-card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
              <Settings size={16} /> Edit community info
            </h3>
            <div className="field">
              <label className="field-label" htmlFor="adm-desc">
                Description
              </label>
              <textarea
                id="adm-desc"
                className="textarea"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </div>
            <button
              className="btn btn-sm btn-primary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => updateCommunityDetails(community.id, { description: editDesc.trim() })}
            >
              Save description
            </button>
          </div>

          <form className="creator-form-card" onSubmit={handlePublishAnnouncement}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16 }}>
              <Megaphone size={16} /> Publish announcement
            </h3>
            <input
              className="input"
              placeholder="Announcement title"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
            />
            <textarea
              className="textarea"
              placeholder="Write update for members…"
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
            />
            <button type="submit" className="btn btn-sm btn-accent" style={{ alignSelf: 'flex-start' }}>
              Publish announcement
            </button>
          </form>

          {discussions.length > 0 && (
            <div className="creator-form-card">
              <h3 style={{ fontSize: 16 }}>Moderate discussions</h3>
              {discussions.map((d) => (
                <div key={d.id} className="resource-row" style={{ alignItems: 'center' }}>
                  <span className="small" style={{ fontWeight: 600 }}>
                    {d.title}
                  </span>
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ color: 'var(--danger)' }}
                    onClick={() => removeDiscussion(d.id)}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
