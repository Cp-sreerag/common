import React from 'react';
import { ArrowRight, Bell, BellOff, GitBranch } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { Discussion } from '../../types';
import { ActionBar } from '../common/ActionBar';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const DiscussionItem: React.FC<{ item: Discussion }> = ({ item }) => {
  const {
    state,
    getUserById,
    getCommunityById,
    navigate,
    openDetail,
    toggleFollowDiscussion,
  } = useApp();

  const author = getUserById(item.authorId);
  const community = getCommunityById(item.communityId);
  const isFollowing = state.followedDiscussionIds.includes(item.id);
  const linkedProject = item.evolvedProjectId
    ? state.projects.find((p) => p.id === item.evolvedProjectId)
    : undefined;

  return (
    <article className="discuss-item animate-in">
      <div className="feed-meta-row">
        <button
          className="author-inline"
          onClick={() => navigate('user-profile', { id: author.id })}
        >
          <Avatar user={author} size={32} />
          <div>
            <div className="author-name">{author.name}</div>
            <div className="author-meta">
              {item.city} · {item.createdAt}
              {community ? ` · ${community.name}` : ''}
            </div>
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="type-label">
            <span className="type-dot type-dot--discuss" />
            Discuss
          </span>
          <span className="chip">{item.category}</span>
        </div>
      </div>

      <button className="discuss-title" onClick={() => openDetail(item)}>
        {item.title}
      </button>

      <p className="discuss-body">{item.body}</p>

      {item.image && (
        <MediaFrame
          src={item.image}
          alt={item.title}
          className="discuss-image"
          onClick={() => openDetail(item)}
        />
      )}

      {linkedProject && (
        <button
          className="discuss-evolve-banner"
          onClick={() => openDetail(linkedProject)}
        >
          <GitBranch size={14} />
          <span>Connected project: {linkedProject.title}</span>
          <ArrowRight size={13} />
        </button>
      )}

      <div className="skills-row">
        {item.tags.map((tag) => (
          <span key={tag} className="chip chip-outline">
            #{tag}
          </span>
        ))}
      </div>

      <ActionBar
        item={item}
        commentCount={item.responses.length}
        onComment={() => openDetail(item)}
        extraRight={
          <>
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => toggleFollowDiscussion(item.id)}
            >
              {isFollowing ? <BellOff size={13} /> : <Bell size={13} />}
              {isFollowing ? 'Following' : 'Follow'}
            </button>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => openDetail(item)}
            >
              Reply ({item.responses.length})
            </button>
          </>
        }
      />
    </article>
  );
};
