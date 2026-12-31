import React from 'react';
import { Calendar, Check, Clock, Globe, MapPin } from 'lucide-react';
import { formatInr } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import type { Experience } from '../../types';
import { ActionBar } from '../common/ActionBar';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const ExperienceItem: React.FC<{ item: Experience }> = ({ item }) => {
  const {
    state,
    getUserById,
    navigate,
    openDetail,
    registerForExperience,
    cancelExperienceRegistration,
  } = useApp();

  const organizer = getUserById(item.organizerId);
  const isRegistered = item.participantIds.includes(state.currentUserId);
  const fillPct = Math.min(100, Math.round((item.participantIds.length / Math.max(1, item.capacity)) * 100));
  const spotsLeft = Math.max(0, item.capacity - item.participantIds.length);
  const parts = item.dateLabel.split(' ');
  const day = parts[1] || '16';
  const month = parts[2] || 'JAN';

  return (
    <article className="experience-item animate-in">
      <div className="experience-cover-wrap" onClick={() => openDetail(item)}>
        <MediaFrame src={item.coverImage} alt={item.title} className="experience-cover" />
        <div className="experience-date-badge">
          <strong>{day}</strong>
          <span>{month}</span>
        </div>
        <div className="experience-price-pill">{formatInr(item.priceInr)}</div>
      </div>

      <div className="experience-body">
        <div className="feed-meta-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="type-label">
              <span className="type-dot type-dot--experience" />
              Experience
            </span>
            <span className="chip">{item.category}</span>
            <span className="chip chip-outline">
              {item.format === 'online' ? 'Online' : 'In-person'}
            </span>
          </div>

          <button
            className="author-inline"
            onClick={() => navigate('user-profile', { id: organizer.id })}
          >
            <Avatar user={organizer} size={24} />
            <span className="author-meta">by {organizer.name}</span>
          </button>
        </div>

        <button className="experience-title" onClick={() => openDetail(item)}>
          {item.title}
        </button>

        <div className="experience-details-grid">
          <span className="experience-detail-line">
            <Calendar size={14} className="muted" />
            {item.dateLabel}
          </span>
          <span className="experience-detail-line">
            <Clock size={14} className="muted" />
            {item.timeLabel}
          </span>
          <span className="experience-detail-line">
            {item.format === 'online' ? (
              <Globe size={14} className="muted" />
            ) : (
              <MapPin size={14} className="muted" />
            )}
            {item.format === 'online' ? item.venue : `${item.venue}, ${item.city}`}
          </span>
        </div>

        <div className="experience-cta-row">
          <div className="capacity-wrap">
            <div className="capacity-bar" aria-hidden="true">
              <div className="capacity-fill" style={{ width: `${fillPct}%` }} />
            </div>
            <span>
              <strong style={{ color: 'var(--ink)' }}>{item.participantIds.length}</strong> /{' '}
              {item.capacity} going · {spotsLeft === 0 ? 'Full' : `${spotsLeft} left`}
            </span>
          </div>

          {isRegistered ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="chip chip-positive">
                <Check size={12} /> Registered
              </span>
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => cancelExperienceRegistration(item.id)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="btn btn-sm btn-accent"
              disabled={spotsLeft === 0}
              onClick={() => registerForExperience(item.id)}
            >
              {item.isFree ? 'Reserve Free Seat' : `Register · ${formatInr(item.priceInr)}`}
            </button>
          )}
        </div>

        <ActionBar item={item} commentCount={0} onComment={() => openDetail(item)} />
      </div>
    </article>
  );
};
