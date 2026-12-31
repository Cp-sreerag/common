import React, { useState } from 'react';
import { Globe, Lock, Plus, Users } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { MediaFrame } from '../common/MediaFrame';

export const CommunitiesView: React.FC = () => {
  const { state, navigate, toggleJoinCommunity, getUserById } = useApp();
  const [tab, setTab] = useState<'all' | 'joined'>('all');

  const list =
    tab === 'joined'
      ? state.communities.filter((c) => c.memberIds.includes(state.currentUserId))
      : state.communities;

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Communities</h1>
            <p className="page-subtitle">
              Interest-led ecosystems built around persistent knowledge, shared projects, and
              real-world gatherings — not noisy group chats.
            </p>
          </div>
          <button
            className="btn btn-accent"
            onClick={() => navigate('create', { createType: 'community' })}
          >
            <Plus size={16} /> Create community
          </button>
        </div>
      </div>

      <div className="filter-strip">
        <button
          className={`filter-tab ${tab === 'all' ? 'filter-tab--active' : ''}`}
          onClick={() => setTab('all')}
        >
          All communities ({state.communities.length})
        </button>
        <button
          className={`filter-tab ${tab === 'joined' ? 'filter-tab--active' : ''}`}
          onClick={() => setTab('joined')}
        >
          My communities (
          {state.communities.filter((c) => c.memberIds.includes(state.currentUserId)).length})
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <p style={{ color: 'var(--ink)', fontWeight: 600 }}>You haven’t joined a community yet.</p>
          <button className="btn btn-sm btn-primary" onClick={() => setTab('all')}>
            Explore all communities
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {list.map((comm) => {
            const joined = comm.memberIds.includes(state.currentUserId);
            const admin = getUserById(comm.adminId);
            const eventCount = state.experiences.filter((e) => e.communityId === comm.id).length;
            const projCount = state.projects.filter((p) => p.communityId === comm.id).length;
            const discCount = state.discussions.filter((d) => d.communityId === comm.id).length;

            return (
              <article key={comm.id} className="community-card">
                <MediaFrame
                  src={comm.coverImage}
                  alt={comm.name}
                  className="community-card-cover"
                  onClick={() => navigate('community-detail', { id: comm.id })}
                />
                <div className="community-card-body">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className="chip">{comm.category}</span>
                    <span className="chip chip-outline">
                      {comm.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
                      {comm.isPrivate ? 'Private' : 'Public'}
                    </span>
                    <span className="small muted">{comm.city}</span>
                  </div>

                  <button
                    className="project-title"
                    style={{ fontSize: 18.5 }}
                    onClick={() => navigate('community-detail', { id: comm.id })}
                  >
                    {comm.name}
                  </button>

                  <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
                    {comm.description}
                  </p>

                  <div className="skills-row" style={{ marginTop: 2 }}>
                    <span className="chip chip-outline">{discCount} discussions</span>
                    <span className="chip chip-outline">{projCount} projects</span>
                    <span className="chip chip-outline">{eventCount} events</span>
                  </div>

                  <div className="community-card-footer">
                    <span className="small muted">
                      <Users size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                      {comm.memberIds.length} members · Steward: {admin.name.split(' ')[0]}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => navigate('community-detail', { id: comm.id })}
                      >
                        Open
                      </button>
                      <button
                        className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
                        onClick={() => toggleJoinCommunity(comm.id)}
                      >
                        {joined ? 'Joined' : 'Join'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
