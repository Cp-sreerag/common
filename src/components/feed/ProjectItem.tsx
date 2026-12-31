import React from 'react';
import { Check, Layers, UserPlus } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { Project } from '../../types';
import { ActionBar } from '../common/ActionBar';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const ProjectItem: React.FC<{ item: Project }> = ({ item }) => {
  const { state, getUserById, navigate, openDetail, toggleJoinProject } = useApp();
  const creator = getUserById(item.creatorId);
  const joined = item.contributorIds.includes(state.currentUserId);
  const contributors = item.contributorIds.slice(0, 4).map(getUserById);

  const statusChipClass =
    item.status === 'Recruiting'
      ? 'chip chip-lime'
      : item.status === 'Active Build'
      ? 'chip chip-violet'
      : 'chip chip-ink';

  return (
    <article className="project-item animate-in">
      <div className="feed-meta-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="type-label">
            <span className="type-dot type-dot--project" />
            Project
          </span>
          <span className={statusChipClass}>{item.status}</span>
          <span className="chip">{item.category}</span>
        </div>

        <button
          className="author-inline"
          onClick={() => navigate('user-profile', { id: creator.id })}
        >
          <Avatar user={creator} size={26} />
          <span className="author-meta">
            {creator.name} · {item.city}
          </span>
        </button>
      </div>

      <div className={item.coverImage ? 'project-layout' : ''}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="project-title" onClick={() => openDetail(item)}>
            {item.title}
          </button>
          <p className="project-problem">{item.problemStatement}</p>

          <div className="skills-row">
            {item.requiredSkills.map((skill) => (
              <span key={skill} className="chip chip-outline">
                {skill}
              </span>
            ))}
          </div>
        </div>

        {item.coverImage && (
          <MediaFrame
            src={item.coverImage}
            alt={item.title}
            className="project-thumb"
            onClick={() => openDetail(item)}
          />
        )}
      </div>

      <div className="project-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="contributor-stack">
            {contributors.map((u) => (
              <Avatar key={u.id} user={u} size={28} />
            ))}
          </div>
          <span className="small muted">
            <strong style={{ color: 'var(--ink)' }}>{item.contributorIds.length}</strong> /{' '}
            {item.targetCollaborators} contributors
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="btn btn-sm btn-ghost" onClick={() => openDetail(item)}>
            <Layers size={14} /> Brief
          </button>
          <button
            className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
            onClick={() => toggleJoinProject(item.id)}
          >
            {joined ? <Check size={14} /> : <UserPlus size={14} />}
            {joined ? 'Joined' : 'Join project'}
          </button>
        </div>
      </div>

      <ActionBar item={item} commentCount={0} onComment={() => openDetail(item)} />
    </article>
  );
};
