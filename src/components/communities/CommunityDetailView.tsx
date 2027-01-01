import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Flame,
  GitBranch,
  Globe,
  Lock,
  Megaphone,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { formatInr, INTEREST_CATEGORIES } from '../../data/constants';
import {
  addCommunityAnnouncement,
  addProjectUpdate,
  createEvent,
  createProject,
  fetchPostsPage,
  getCommunity,
  listChallenges,
  listCommunityMembers,
  listEvents,
  listProjects,
  toggleCommunityModerator,
  updateCommunity,
} from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type {
  Challenge,
  Community,
  CommunityMember,
  EventItem,
  PostItem,
  Project,
} from '../../types';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';
import { PostCard } from '../feed/PostCard';
import { PostComposerModal } from '../feed/PostComposer';

type CommTab = 'posts' | 'projects' | 'events' | 'challenges' | 'announcements' | 'members' | 'admin';

export const CommunityDetailView: React.FC<{
  communityId?: string;
  readOnlyPreview?: boolean;
}> = ({ communityId, readOnlyPreview = false }) => {
  const {
    currentUser,
    joinedCommunityIds,
    joinedProjectIds,
    registeredEventIds,
    toggleJoinCommunity,
    toggleJoinProject,
    toggleRegisterEvent,
    getCachedUser,
    ensureUsers,
    openShare,
    navigate,
    showToast,
  } = useApp();

  const [community, setCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<CommTab>('posts');

  const [postModal, setPostModal] = useState(false);
  const [projectModal, setProjectModal] = useState(false);
  const [eventModal, setEventModal] = useState(false);

  // Admin state
  const [editDesc, setEditDesc] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  // Project / Event quick creation forms
  const [projTitle, setProjTitle] = useState('');
  const [projProb, setProjProb] = useState('');
  const [projSkills, setProjSkills] = useState('');
  const [projUpdateDraft, setProjUpdateDraft] = useState<Record<string, string>>({});

  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evDate, setEvDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [evTime, setEvTime] = useState('10:00 AM IST');
  const [evVenue, setEvVenue] = useState('');
  const [evFormat, setEvFormat] = useState<'offline' | 'online'>('offline');
  const [evPrice, setEvPrice] = useState('0');
  const [evCap, setEvCap] = useState('25');

  const reload = async () => {
    if (!communityId) return;
    setLoading(true);
    try {
      const comm = await getCommunity(communityId);
      setCommunity(comm);
      setEditDesc(comm?.description || '');
      if (comm) {
        ensureUsers([comm.adminId, ...comm.moderatorIds]);
        const [pRes, allProj, allEv, allCh, mems] = await Promise.all([
          fetchPostsPage({ communityId, pageSize: 20 }).catch(() => ({ items: [] })),
          listProjects(40).catch(() => []),
          listEvents(40).catch(() => []),
          listChallenges(40).catch(() => []),
          readOnlyPreview ? Promise.resolve([]) : listCommunityMembers(communityId).catch(() => []),
        ]);
        setPosts(pRes.items);
        setProjects(allProj.filter((x) => x.communityId === communityId));
        setEvents(allEv.filter((x) => x.communityId === communityId));
        setChallenges(allCh.filter((x) => x.communityId === communityId));
        setMembers(mems);
        ensureUsers([
          ...pRes.items.map((x) => x.authorId),
          ...mems.map((m) => m.userId),
        ]);
      }
    } catch {
      setCommunity(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload();
  }, [communityId]);

  if (loading) return <div className="empty-state">Loading community…</div>;
  if (!community) {
    return (
      <div className="empty-state">
        <p style={{ fontWeight: 600, color: 'var(--ink)' }}>Community not found.</p>
        {!readOnlyPreview && (
          <button className="btn btn-sm btn-outline" onClick={() => navigate('communities')}>
            Back to Communities
          </button>
        )}
      </div>
    );
  }

  const isAdmin = Boolean(currentUser && currentUser.id === community.adminId);
  const isMod = Boolean(currentUser && (isAdmin || community.moderatorIds.includes(currentUser.id)));
  const joined = Boolean(currentUser && joinedCommunityIds.includes(community.id));
  const adminUser = getCachedUser(community.adminId);

  const handleSaveDesc = async () => {
    await updateCommunity(community.id, { description: editDesc.trim() });
    setCommunity((c) => (c ? { ...c, description: editDesc.trim() } : c));
    showToast('Community updated', 'success');
  };

  const handleAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !annTitle.trim() || !annBody.trim()) return;
    const item = {
      id: `ann-${Date.now()}`,
      title: annTitle.trim(),
      body: annBody.trim(),
      authorId: currentUser.id,
      createdAtMs: Date.now(),
    };
    await addCommunityAnnouncement(community.id, item);
    setCommunity((c) => (c ? { ...c, announcements: [item, ...(c.announcements || [])] } : c));
    setAnnTitle('');
    setAnnBody('');
    showToast('Announcement published', 'success');
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || projTitle.trim().length < 4 || projProb.trim().length < 8) return;
    const created = await createProject(currentUser, {
      title: projTitle.trim(),
      problemStatement: projProb.trim(),
      description: projProb.trim(),
      category: community.category || INTEREST_CATEGORIES[0],
      communityId: community.id,
      requiredSkills: projSkills.split(',').map((s) => s.trim()).filter(Boolean),
      status: 'Recruiting',
      openParticipation: true,
      targetCollaborators: 8,
      city: community.city,
      milestones: [],
      updates: [],
    });
    setProjects((prev) => [created, ...prev]);
    setProjectModal(false);
    setProjTitle('');
    setProjProb('');
    setProjSkills('');
    showToast('Project launched!', 'success');
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || evTitle.trim().length < 4) return;
    const price = Math.max(0, parseInt(evPrice, 10) || 0);
    const created = await createEvent(currentUser, {
      title: evTitle.trim(),
      description: evDesc.trim() || evTitle.trim(),
      category: community.category,
      communityId: community.id,
      format: evFormat,
      city: community.city,
      venue: evFormat === 'online' ? 'Online link shared after RSVP' : evVenue.trim() || community.city,
      startDateIso: evDate,
      timeLabel: evTime,
      isFree: price === 0,
      priceInr: price,
      capacity: Math.max(2, parseInt(evCap, 10) || 25),
    });
    setEvents((prev) => [created, ...prev]);
    setEventModal(false);
    setEvTitle('');
    setEvDesc('');
    setEvVenue('');
    showToast('Event published!', 'success');
  };

  return (
    <section className="animate-in">
      {!readOnlyPreview && (
        <button className="btn btn-sm btn-ghost" style={{ marginBottom: 12 }} onClick={() => navigate('communities')}>
          <ArrowLeft size={15} /> All communities
        </button>
      )}

      <div className="community-hero">
        {community.coverImage && (
          <MediaFrame src={community.coverImage} alt={community.name} className="community-hero-cover" />
        )}
        <div className="community-hero-body">
          <div className="feed-meta-row">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="chip chip-violet">{community.category}</span>
              <span className="chip chip-outline">
                {community.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
                {community.isPrivate ? 'Private' : 'Public'}
              </span>
              <span className="small muted">{community.city}</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-sm btn-outline"
                onClick={() =>
                  openShare({
                    title: community.name,
                    subtitle: `${community.category} · ${community.memberCount} members`,
                    hash: `#/communities/${community.id}`,
                  })
                }
              >
                <Share2 size={14} /> Share
              </button>
              {!readOnlyPreview && (
                <button
                  className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-accent'}`}
                  onClick={() => toggleJoinCommunity(community.id)}
                >
                  {joined ? <><Check size={14} /> Joined</> : 'Join community'}
                </button>
              )}
            </div>
          </div>

          <h1 style={{ fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800 }}>{community.name}</h1>
          <p style={{ fontSize: 15, color: 'var(--ink-soft)', lineHeight: 1.6 }}>{community.description}</p>
          <div className="small muted" style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <span><strong>{community.memberCount}</strong> members</span>
            <span><strong>{community.postsCount}</strong> posts</span>
            <span>Admin: <strong>{adminUser?.name || 'Member'}</strong></span>
          </div>
        </div>
      </div>

      <div className="tabs-underline" role="tablist">
        {(
          [
            { k: 'posts', l: `Posts (${posts.length})` },
            { k: 'projects', l: `Projects (${projects.length})` },
            { k: 'events', l: `Events (${events.length})` },
            { k: 'challenges', l: `Challenges (${challenges.length})` },
            { k: 'announcements', l: `Updates (${community.announcements.length})` },
            ...(!readOnlyPreview ? [{ k: 'members' as CommTab, l: `Members (${members.length})` }] : []),
            ...(isMod && !readOnlyPreview ? [{ k: 'admin' as CommTab, l: 'Manage' }] : []),
          ] as { k: CommTab; l: string }[]
        ).map((t) => (
          <button
            key={t.k}
            className={`tab-u ${tab === t.k ? 'tab-u--active' : ''}`}
            onClick={() => setTab(t.k)}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'posts' && (
        <div className="feed-list">
          {!readOnlyPreview && joined && (
            <button className="btn btn-accent" style={{ alignSelf: 'flex-start' }} onClick={() => setPostModal(true)}>
              <Plus size={15} /> Post to {community.name}
            </button>
          )}
          {community.rules.length > 0 && (
            <div className="resource-row" style={{ flexDirection: 'column', gap: 6 }}>
              <strong style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13.5 }}>
                <ShieldCheck size={15} /> Guidelines
              </strong>
              <ol style={{ paddingLeft: 18, listStyle: 'decimal', fontSize: 13, color: 'var(--ink-soft)' }}>
                {community.rules.map((r) => <li key={r}>{r}</li>)}
              </ol>
            </div>
          )}
          {posts.length === 0 ? (
            <div className="empty-state">No posts in this community yet.</div>
          ) : (
            posts.map((p) => (
              <PostCard key={p.id} post={p} onDeleted={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
            ))
          )}
        </div>
      )}

      {tab === 'projects' && (
        <div className="feed-list">
          {!readOnlyPreview && joined && (
            <button className="btn btn-accent" style={{ alignSelf: 'flex-start' }} onClick={() => setProjectModal(true)}>
              <GitBranch size={15} /> New project
            </button>
          )}
          {projects.length === 0 ? (
            <div className="empty-state">No projects in this community yet.</div>
          ) : (
            projects.map((p) => {
              const isCollab = joinedProjectIds.includes(p.id);
              return (
                <article key={p.id} className="post-card">
                  <div className="feed-meta-row">
                    <span className="chip chip-violet">{p.status}</span>
                    {!readOnlyPreview && (
                      <button
                        className={`btn btn-sm ${isCollab ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => toggleJoinProject(p.id)}
                      >
                        {isCollab ? 'Joined' : 'Collaborate'}
                      </button>
                    )}
                  </div>
                  <h3 className="post-card-title">{p.title}</h3>
                  <p className="post-card-caption">{p.problemStatement}</p>
                  <div className="skills-row">
                    {p.requiredSkills.map((s) => <span key={s} className="chip chip-outline">{s}</span>)}
                  </div>
                  <span className="small muted">{p.contributorCount}/{p.targetCollaborators} contributors</span>
                  {(p.updates || []).map((u) => (
                    <div key={u.id} className="reply-card">
                      <span className="small">{u.text}</span>
                    </div>
                  ))}
                  {!readOnlyPreview && isCollab && (
                    <form
                      style={{ display: 'flex', gap: 8 }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const text = (projUpdateDraft[p.id] || '').trim();
                        if (!currentUser || !text) return;
                        const upd = { id: `pu-${Date.now()}`, text, authorId: currentUser.id, createdAtMs: Date.now() };
                        await addProjectUpdate(p.id, upd);
                        setProjects((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, updates: [...(x.updates || []), upd] } : x))
                        );
                        setProjUpdateDraft((d) => ({ ...d, [p.id]: '' }));
                      }}
                    >
                      <input
                        className="input"
                        style={{ height: 34 }}
                        placeholder="Add project progress update…"
                        value={projUpdateDraft[p.id] || ''}
                        onChange={(e) => setProjUpdateDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                      />
                      <button type="submit" className="btn btn-sm btn-outline">Post</button>
                    </form>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'events' && (
        <div className="feed-list">
          {!readOnlyPreview && joined && (
            <button className="btn btn-accent" style={{ alignSelf: 'flex-start' }} onClick={() => setEventModal(true)}>
              <Calendar size={15} /> Create event
            </button>
          )}
          {events.length === 0 ? (
            <div className="empty-state">No upcoming events in this community yet.</div>
          ) : (
            events.map((ev) => {
              const reg = registeredEventIds.includes(ev.id);
              const full = ev.participantCount >= ev.capacity;
              return (
                <article key={ev.id} className="post-card">
                  <div className="feed-meta-row">
                    <span className="chip chip-lime">{formatInr(ev.priceInr)}</span>
                    <span className="small muted">{ev.startDateIso} · {ev.timeLabel}</span>
                  </div>
                  <h3 className="post-card-title">{ev.title}</h3>
                  <p className="post-card-caption">{ev.description}</p>
                  <div className="feed-meta-row">
                    <span className="small muted">
                      {ev.format === 'online' ? 'Online' : `${ev.venue}, ${ev.city}`} · {ev.participantCount}/{ev.capacity} registered
                    </span>
                    {!readOnlyPreview && (
                      <button
                        className={`btn btn-sm ${reg ? 'btn-outline' : 'btn-primary'}`}
                        disabled={!reg && full}
                        onClick={() => toggleRegisterEvent(ev.id)}
                      >
                        {reg ? 'Cancel RSVP' : full ? 'Full' : 'Register'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {tab === 'challenges' && (
        <div className="feed-list">
          {challenges.length === 0 ? (
            <div className="empty-state">
              <Flame size={20} />
              <p>No active challenges in this community yet.</p>
              {!readOnlyPreview && (
                <button className="btn btn-sm btn-accent" onClick={() => navigate('challenges')}>
                  Open Challenges
                </button>
              )}
            </div>
          ) : (
            challenges.map((ch) => (
              <button
                key={ch.id}
                className="resource-row"
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => navigate('challenge-detail', ch.id)}
              >
                <div>
                  <strong>{ch.title}</strong>
                  <div className="small muted">{ch.participantsCount} joined · Ends {ch.endDateIso}</div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {community.announcements.length === 0 ? (
            <div className="empty-state">No announcements yet.</div>
          ) : (
            community.announcements.map((a) => (
              <div key={a.id} className="resource-row" style={{ borderLeft: '3px solid var(--accent)' }}>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Megaphone size={16} />
                  <div>
                    <strong>{a.title}</strong>
                    <p className="small muted" style={{ marginTop: 4 }}>{a.body}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'members' && (
        <div className="grid-3">
          {members.map((m) => {
            const u = getCachedUser(m.userId);
            return (
              <div key={m.id} className="person-card">
                <button className="person-card-top" style={{ textAlign: 'left' }} onClick={() => navigate('user-profile', m.userId)}>
                  <Avatar user={u} size={38} />
                  <div>
                    <div className="author-name">{u?.name || 'Member'}</div>
                    <div className="author-meta">{m.role}</div>
                  </div>
                </button>
                {isAdmin && m.userId !== community.adminId && (
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={async () => {
                      const makeMod = m.role !== 'moderator';
                      await toggleCommunityModerator(community.id, m.userId, makeMod);
                      setMembers((prev) =>
                        prev.map((x) => (x.userId === m.userId ? { ...x, role: makeMod ? 'moderator' : 'member' } : x))
                      );
                      showToast(makeMod ? 'Promoted to moderator' : 'Removed moderator role');
                    }}
                  >
                    {m.role === 'moderator' ? 'Remove mod' : 'Make moderator'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'admin' && isMod && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isAdmin && (
            <div className="creator-form-card">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16 }}>
                <Settings size={16} /> Edit description
              </h3>
              <textarea className="textarea" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
              <button className="btn btn-sm btn-primary" style={{ alignSelf: 'flex-start' }} onClick={handleSaveDesc}>
                Save changes
              </button>
            </div>
          )}
          <form className="creator-form-card" onSubmit={handleAnnouncement}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 16 }}>
              <Megaphone size={16} /> Publish announcement
            </h3>
            <input className="input" placeholder="Title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
            <textarea className="textarea" placeholder="Announcement message…" value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
            <button type="submit" className="btn btn-sm btn-accent" style={{ alignSelf: 'flex-start' }}>
              Publish
            </button>
          </form>
        </div>
      )}

      {postModal && (
        <PostComposerModal
          defaultCommunityId={community.id}
          onClose={() => setPostModal(false)}
          onCreated={(p) => setPosts((prev) => [p, ...prev])}
        />
      )}

      {projectModal && (
        <Modal
          title="Create project"
          onClose={() => setProjectModal(false)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setProjectModal(false)}>Cancel</button>
              <button className="btn btn-accent" onClick={handleCreateProject}>Launch</button>
            </>
          }
        >
          <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input className="input" placeholder="Project title" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} required />
            <textarea className="textarea" placeholder="Problem statement & description" value={projProb} onChange={(e) => setProjProb(e.target.value)} required />
            <input className="input" placeholder="Skills needed (comma separated)" value={projSkills} onChange={(e) => setProjSkills(e.target.value)} />
          </form>
        </Modal>
      )}

      {eventModal && (
        <Modal
          title="Create event"
          onClose={() => setEventModal(false)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setEventModal(false)}>Cancel</button>
              <button className="btn btn-accent" onClick={handleCreateEvent}>Publish event</button>
            </>
          }
        >
          <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input className="input" placeholder="Event title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} required />
            <textarea className="textarea" placeholder="Event description" value={evDesc} onChange={(e) => setEvDesc(e.target.value)} />
            <div className="form-row-2">
              <input type="date" className="input" value={evDate} onChange={(e) => setEvDate(e.target.value)} />
              <input className="input" placeholder="Time" value={evTime} onChange={(e) => setEvTime(e.target.value)} />
            </div>
            <div className="form-row-2">
              <select className="select" value={evFormat} onChange={(e) => setEvFormat(e.target.value as 'offline' | 'online')}>
                <option value="offline">In-person</option>
                <option value="online">Online</option>
              </select>
              <input type="number" min="2" className="input" placeholder="Capacity" value={evCap} onChange={(e) => setEvCap(e.target.value)} />
            </div>
            {evFormat === 'offline' && (
              <input className="input" placeholder="Venue / area" value={evVenue} onChange={(e) => setEvVenue(e.target.value)} />
            )}
            <input type="number" min="0" className="input" placeholder="Ticket price in INR (0 = Free)" value={evPrice} onChange={(e) => setEvPrice(e.target.value)} />
          </form>
        </Modal>
      )}
    </section>
  );
};
