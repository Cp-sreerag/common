import React, { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  GitBranch,
  Globe,
  MapPin,
  MessageSquare,
  Send,
  UserPlus,
} from 'lucide-react';
import { formatInr } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

export const ContentDetailModal: React.FC = () => {
  const {
    state,
    activeDetail,
    openDetail,
    openReport,
    getUserById,
    getCommunityById,
    addReply,
    addProjectUpdate,
    evolveDiscussionToProject,
    createPostEventDiscussion,
    registerForExperience,
    cancelExperienceRegistration,
    toggleJoinProject,
    navigate,
  } = useApp();

  const [replyText, setReplyText] = useState('');
  const [updateText, setUpdateText] = useState('');

  if (!activeDetail) return null;

  const ownerId =
    activeDetail.type === 'discussion'
      ? activeDetail.authorId
      : activeDetail.type === 'experience'
      ? activeDetail.organizerId
      : activeDetail.creatorId;
  const owner = getUserById(ownerId);
  const community = getCommunityById(activeDetail.communityId);

  const handleSubmitReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    if (activeDetail.type === 'discussion' || activeDetail.type === 'showcase') {
      addReply(activeDetail.type, activeDetail.id, replyText);
      setReplyText('');
    }
  };

  return (
    <Modal
      title={
        activeDetail.type === 'discussion'
          ? 'Discussion'
          : activeDetail.type === 'experience'
          ? 'Experience'
          : activeDetail.type === 'project'
          ? 'Project Brief'
          : 'Showcase'
      }
      wide
      onClose={() => {
        setReplyText('');
        openDetail(null);
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div className="feed-meta-row">
          <button
            className="author-inline"
            onClick={() => {
              openDetail(null);
              navigate('user-profile', { id: owner.id });
            }}
          >
            <Avatar user={owner} size={38} />
            <div>
              <div className="author-name">{owner.name}</div>
              <div className="author-meta">
                {owner.roleLine} · {activeDetail.city}
              </div>
            </div>
          </button>

          {community && (
            <button
              className="chip chip-violet"
              style={{ cursor: 'pointer' }}
              onClick={() => {
                openDetail(null);
                navigate('community-detail', { id: community.id });
              }}
            >
              {community.name}
            </button>
          )}
        </div>

        <h3 style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.2 }}>
          {activeDetail.title}
        </h3>

        {activeDetail.type === 'discussion' && activeDetail.image && (
          <MediaFrame
            src={activeDetail.image}
            alt={activeDetail.title}
            className="discuss-image"
          />
        )}
        {activeDetail.type === 'experience' && (
          <MediaFrame
            src={activeDetail.coverImage}
            alt={activeDetail.title}
            className="discuss-image"
          />
        )}
        {activeDetail.type === 'project' && activeDetail.coverImage && (
          <MediaFrame
            src={activeDetail.coverImage}
            alt={activeDetail.title}
            className="discuss-image"
          />
        )}
        {activeDetail.type === 'showcase' && (
          <MediaFrame
            src={activeDetail.mediaImage}
            alt={activeDetail.title}
            className="discuss-image"
          />
        )}

        {/* Specific body content */}
        {activeDetail.type === 'discussion' && (
          <>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--ink-soft)' }}>
              {activeDetail.body}
            </p>
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--r-md)',
                background: 'var(--secondary-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: 13 }}>
                <strong style={{ display: 'block' }}>Turn ideas into action</strong>
                <span className="muted">
                  On COMMON, discussions can evolve directly into collaborative projects.
                </span>
              </div>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => {
                  const proj = evolveDiscussionToProject(activeDetail.id);
                  if (proj) openDetail(proj);
                }}
              >
                <GitBranch size={14} />
                {activeDetail.evolvedProjectId ? 'Spin off another project' : 'Evolve into project'}
              </button>
            </div>

            <hr className="divider" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4 style={{ fontSize: 14, fontWeight: 700 }}>
                Responses ({activeDetail.responses.length})
              </h4>
              {activeDetail.responses.length === 0 ? (
                <p className="small muted">No replies yet. Start the conversation below.</p>
              ) : (
                activeDetail.responses.map((rep) => {
                  const u = getUserById(rep.authorId);
                  return (
                    <div key={rep.id} className="reply-card">
                      <div className="author-inline">
                        <Avatar user={u} size={24} />
                        <span className="author-name">{u.name}</span>
                        <span className="author-meta">· {rep.createdAt}</span>
                      </div>
                      <p style={{ fontSize: 14, lineHeight: 1.5 }}>{rep.text}</p>
                    </div>
                  );
                })
              )}

              <form onSubmit={handleSubmitReply} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <input
                  className="input"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Share an idea, resource, or perspective…"
                />
                <button type="submit" className="btn btn-primary" disabled={!replyText.trim()}>
                  <Send size={14} /> Reply
                </button>
              </form>
            </div>
          </>
        )}

        {activeDetail.type === 'experience' && (
          <>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--ink-soft)' }}>
              {activeDetail.description}
            </p>
            <div className="experience-details-grid">
              <span className="experience-detail-line">
                <Calendar size={15} /> {activeDetail.dateLabel}
              </span>
              <span className="experience-detail-line">
                <Clock size={15} /> {activeDetail.timeLabel}
              </span>
              <span className="experience-detail-line">
                {activeDetail.format === 'online' ? <Globe size={15} /> : <MapPin size={15} />}
                {activeDetail.venue} ({activeDetail.city})
              </span>
            </div>
            <div className="skills-row">
              {activeDetail.highlights.map((h) => (
                <span key={h} className="chip chip-lime">
                  {h}
                </span>
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 16,
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>{formatInr(activeDetail.priceInr)}</div>
                <div className="small muted">
                  {activeDetail.participantIds.length} of {activeDetail.capacity} seats filled
                </div>
              </div>
              {activeDetail.participantIds.includes(state.currentUserId) ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="chip chip-positive">
                    <Check size={12} /> You’re registered
                  </span>
                  <button
                    className="btn btn-sm btn-outline"
                    onClick={() => cancelExperienceRegistration(activeDetail.id)}
                  >
                    Cancel seat
                  </button>
                </div>
              ) : (
                <button
                  className="btn btn-accent"
                  onClick={() => registerForExperience(activeDetail.id)}
                >
                  {activeDetail.isFree
                    ? 'Reserve free seat'
                    : `Register · ${formatInr(activeDetail.priceInr)}`}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  const existing = activeDetail.postEventDiscussionId
                    ? state.discussions.find((d) => d.id === activeDetail.postEventDiscussionId)
                    : undefined;
                  if (existing) {
                    openDetail(existing);
                  } else {
                    const disc = createPostEventDiscussion(activeDetail.id);
                    openDetail(disc);
                  }
                }}
              >
                <MessageSquare size={14} />
                {activeDetail.postEventDiscussionId
                  ? 'Open post-event discussion'
                  : 'Start post-event discussion'}
              </button>
            </div>
          </>
        )}

        {activeDetail.type === 'project' && (
          <>
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--r-md)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="type-label" style={{ marginBottom: 4 }}>
                Problem Statement
              </div>
              <p style={{ fontSize: 14.5, lineHeight: 1.6 }}>{activeDetail.problemStatement}</p>
            </div>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--ink-soft)' }}>
              {activeDetail.description}
            </p>
            <div>
              <div className="field-label" style={{ marginBottom: 8 }}>
                Skills needed
              </div>
              <div className="skills-row">
                {activeDetail.requiredSkills.map((s) => (
                  <span key={s} className="chip chip-violet">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            {activeDetail.milestones.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="field-label">Milestones</div>
                {activeDetail.milestones.map((m) => (
                  <div
                    key={m.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13.5,
                      color: m.done ? 'var(--ink)' : 'var(--muted)',
                    }}
                  >
                    {m.done ? (
                      <CheckCircle2 size={16} color="var(--positive)" />
                    ) : (
                      <Circle size={16} />
                    )}
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field-label">
                Project updates ({activeDetail.updates?.length || 0})
              </div>
              {(activeDetail.updates || []).map((u) => {
                const author = getUserById(u.authorId);
                return (
                  <div key={u.id} className="reply-card">
                    <div className="author-inline">
                      <Avatar user={author} size={22} />
                      <span className="author-name">{author.name}</span>
                      <span className="author-meta">· {u.createdAt}</span>
                    </div>
                    <p style={{ fontSize: 13.5 }}>{u.text}</p>
                  </div>
                );
              })}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!updateText.trim()) return;
                  addProjectUpdate(activeDetail.id, updateText);
                  setUpdateText('');
                }}
                style={{ display: 'flex', gap: 8 }}
              >
                <input
                  className="input"
                  value={updateText}
                  onChange={(e) => setUpdateText(e.target.value)}
                  placeholder="Share a build update or milestone note…"
                />
                <button type="submit" className="btn btn-outline" disabled={!updateText.trim()}>
                  Post
                </button>
              </form>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="small muted">
                  {activeDetail.contributorIds.length} / {activeDetail.targetCollaborators} contributors
                </span>
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    openDetail(null);
                    navigate('create', { createType: 'experience' });
                  }}
                >
                  <Calendar size={14} /> Organize event
                </button>
              </div>
              <button
                className={`btn ${
                  activeDetail.contributorIds.includes(state.currentUserId)
                    ? 'btn-outline'
                    : 'btn-primary'
                }`}
                onClick={() => toggleJoinProject(activeDetail.id)}
              >
                {activeDetail.contributorIds.includes(state.currentUserId) ? (
                  <>
                    <Check size={15} /> Joined project
                  </>
                ) : (
                  <>
                    <UserPlus size={15} /> Join as collaborator
                  </>
                )}
              </button>
            </div>
          </>
        )}

        {activeDetail.type === 'showcase' && (
          <>
            <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--ink-soft)' }}>
              {activeDetail.description}
            </p>
            <div className="skills-row">
              {activeDetail.skills.map((s) => (
                <span key={s} className="chip chip-outline">
                  {s}
                </span>
              ))}
            </div>
            <hr className="divider" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4 style={{ fontSize: 14, fontWeight: 700 }}>
                Notes &amp; critiques ({activeDetail.comments.length})
              </h4>
              {activeDetail.comments.map((rep) => {
                const u = getUserById(rep.authorId);
                return (
                  <div key={rep.id} className="reply-card">
                    <div className="author-inline">
                      <Avatar user={u} size={24} />
                      <span className="author-name">{u.name}</span>
                      <span className="author-meta">· {rep.createdAt}</span>
                    </div>
                    <p style={{ fontSize: 14 }}>{rep.text}</p>
                  </div>
                );
              })}
              <form onSubmit={handleSubmitReply} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Add appreciation or feedback…"
                />
                <button type="submit" className="btn btn-primary" disabled={!replyText.trim()}>
                  <Send size={14} /> Post
                </button>
              </form>
            </div>
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
          <button
            className="btn btn-sm btn-ghost"
            style={{ color: 'var(--muted)' }}
            onClick={() =>
              openReport({
                targetType: activeDetail.type === 'experience' ? 'event' : activeDetail.type,
                targetId: activeDetail.id,
                label: activeDetail.title,
                ownerId,
              })
            }
          >
            <Flag size={13} /> Report or block
          </button>
        </div>
      </div>
    </Modal>
  );
};
