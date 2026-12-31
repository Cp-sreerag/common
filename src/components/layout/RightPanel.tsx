import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatInr, TRENDING_INTERESTS } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { MediaFrame } from '../common/MediaFrame';

export const RightPanel: React.FC = () => {
  const { state, navigate, openDetail, setSearchQuery } = useApp();

  const upcoming = state.experiences.slice(0, 3);
  const topCommunities = state.communities.slice(0, 3);

  return (
    <aside className="right-panel" aria-label="Contextual highlights">
      <div className="rail-section">
        <div className="rail-heading">
          <h3>Upcoming near India</h3>
          <button className="rail-link" onClick={() => navigate('discover')}>
            See all
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {upcoming.map((exp) => {
            const parts = exp.dateLabel.split(' ');
            const day = parts[1] || '16';
            const mon = parts[2] || 'JAN';
            return (
              <button
                key={exp.id}
                className="rail-item"
                onClick={() => openDetail(exp)}
              >
                <div className="rail-date-box">
                  <strong>{day}</strong>
                  <span>{mon}</span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      lineHeight: 1.3,
                      color: 'var(--ink)',
                    }}
                  >
                    {exp.title}
                  </div>
                  <div className="small muted" style={{ fontSize: 11.5 }}>
                    {exp.format === 'online' ? 'Online' : exp.city} ·{' '}
                    {formatInr(exp.priceInr)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rail-section">
        <div className="rail-heading">
          <h3>Active communities</h3>
          <button className="rail-link" onClick={() => navigate('communities')}>
            Explore
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {topCommunities.map((comm) => (
            <button
              key={comm.id}
              className="rail-item"
              onClick={() => navigate('community-detail', { id: comm.id })}
            >
              <MediaFrame
                src={comm.coverImage}
                alt={comm.name}
                className="rail-thumb"
              />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    lineHeight: 1.28,
                    color: 'var(--ink)',
                  }}
                >
                  {comm.name}
                </div>
                <div className="small muted" style={{ fontSize: 11.5 }}>
                  {comm.category} · {comm.memberIds.length} members
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="rail-section">
        <div className="rail-heading">
          <h3>Rising sparks</h3>
          <button className="rail-link" onClick={() => navigate('discover')}>
            <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="skills-row">
          {TRENDING_INTERESTS.slice(0, 6).map((t) => (
            <button
              key={t.name}
              className="chip"
              onClick={() => {
                setSearchQuery(t.name.split(' ')[0]);
                navigate('discover');
              }}
              style={{ cursor: 'pointer' }}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          padding: '0 6px',
          fontSize: 11.5,
          color: 'var(--muted)',
          lineHeight: 1.5,
        }}
      >
        <strong style={{ color: 'var(--ink)' }}>COMMON</strong> · Prototype v0.1
        <br />
        Data is mocked &amp; saved locally in your browser. No API keys or real payments.
      </div>
    </aside>
  );
};
