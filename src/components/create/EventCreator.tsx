import React, { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Globe, MapPin } from 'lucide-react';
import {
  COVER_PRESETS,
  formatInr,
  INDIAN_CITIES,
  INTEREST_CATEGORIES,
} from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const EventCreator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, createExperience, navigate, state } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Crafts');
  const [coverImage, setCoverImage] = useState<string>(COVER_PRESETS[0].src);
  const [format, setFormat] = useState<'offline' | 'online'>('offline');
  const [city, setCity] = useState<string>(currentUser.location);
  const [venue, setVenue] = useState('');
  const [isoDate, setIsoDate] = useState('2027-02-06');
  const [timeLabel, setTimeLabel] = useState('10:00 AM – 12:30 PM IST');
  const [capacity, setCapacity] = useState('20');
  const [isFree, setIsFree] = useState(true);
  const [priceInr, setPriceInr] = useState('250');
  const [communityId, setCommunityId] = useState(state.communities[0]?.id || '');
  const [error, setError] = useState('');
  const [doneTitle, setDoneTitle] = useState('');

  const formattedDate = (() => {
    if (!isoDate) return 'Sat, 6 Feb';
    const d = new Date(`${isoDate}T09:00:00`);
    if (Number.isNaN(d.getTime())) return 'Sat, 6 Feb';
    return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  })();

  const parts = formattedDate.split(' ');
  const previewDay = parts[1]?.replace(',', '') || '6';
  const previewMonth = parts[2] || 'Feb';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 5) {
      setError('Please enter a descriptive experience title (at least 5 characters).');
      return;
    }
    if (description.trim().length < 15) {
      setError('Add a short description so participants know what to expect.');
      return;
    }
    if (format === 'offline' && !venue.trim()) {
      setError('Please provide a venue or neighbourhood for an in-person experience.');
      return;
    }
    setError('');
    const created = createExperience({
      title: title.trim(),
      description: description.trim(),
      category,
      coverImage,
      communityId: communityId || undefined,
      format,
      city,
      venue: format === 'online' ? 'Online Live Room (link after RSVP)' : venue.trim(),
      dateLabel: formattedDate,
      isoDate,
      timeLabel: timeLabel.trim() || '10:00 AM IST',
      isFree,
      priceInr: isFree ? 0 : Math.max(0, parseInt(priceInr, 10) || 0),
      capacity: Math.max(2, parseInt(capacity, 10) || 20),
      highlights: [
        isFree ? 'Free community gathering' : `UPI ready · ${formatInr(parseInt(priceInr, 10) || 0)}`,
        format === 'online' ? 'Online session' : `In-person · ${city}`,
      ],
    });
    if (created) setDoneTitle(created.title);
  };

  if (doneTitle) {
    return (
      <div className="success-panel animate-pop">
        <div className="success-badge">
          <CheckCircle2 size={28} />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Experience is live</h2>
        <p className="muted" style={{ maxWidth: 440 }}>
          “{doneTitle}” is now published to the Home feed and Discover page for people in{' '}
          {city}.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" onClick={onBack}>
            Create another
          </button>
          <button className="btn btn-accent" onClick={() => navigate('home')}>
            View in Home feed
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="creator-split">
      <form className="creator-form-card" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label" htmlFor="ev-title">
            Experience name *
          </label>
          <input
            id="ev-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Sunday Morning Sketchwalk — Fort Kochi"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="ev-desc">
            Description *
          </label>
          <textarea
            id="ev-desc"
            className="textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will people learn, make, or experience together? Mention if beginners are welcome."
          />
        </div>

        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="ev-cat">
              Category
            </label>
            <select
              id="ev-cat"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {INTEREST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="ev-comm">
              Host community (optional)
            </label>
            <select
              id="ev-comm"
              className="select"
              value={communityId}
              onChange={(e) => setCommunityId(e.target.value)}
            >
              <option value="">Independent</option>
              {state.communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <span className="field-label">Cover image</span>
          <div className="cover-picker-grid">
            {COVER_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.src}
                type="button"
                className={`cover-picker-btn ${coverImage === p.src ? 'cover-picker-btn--active' : ''}`}
                onClick={() => setCoverImage(p.src)}
                title={p.label}
              >
                <img src={p.src} alt={p.label} />
              </button>
            ))}
          </div>
        </div>

        <div className="form-row-2">
          <div className="field">
            <span className="field-label">Format</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${format === 'offline' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormat('offline')}
              >
                Offline
              </button>
              <button
                type="button"
                className={`btn btn-sm ${format === 'online' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setFormat('online')}
              >
                Online
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="ev-city">
              City
            </label>
            <select
              id="ev-city"
              className="select"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {format === 'offline' && (
          <div className="field">
            <label className="field-label" htmlFor="ev-venue">
              Venue / Area *
            </label>
            <input
              id="ev-venue"
              className="input"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Princess Street Courtyard, Fort Kochi"
            />
          </div>
        )}

        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="ev-date">
              Date
            </label>
            <input
              id="ev-date"
              type="date"
              className="input"
              value={isoDate}
              onChange={(e) => setIsoDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="ev-time">
              Time window
            </label>
            <input
              id="ev-time"
              className="input"
              value={timeLabel}
              onChange={(e) => setTimeLabel(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="ev-cap">
              Max participants
            </label>
            <input
              id="ev-cap"
              type="number"
              min="2"
              max="500"
              className="input"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          </div>
          <div className="field">
            <span className="field-label">Pricing (INR)</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className={`btn btn-sm ${isFree ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setIsFree(true)}
              >
                Free
              </button>
              <button
                type="button"
                className={`btn btn-sm ${!isFree ? 'btn-accent' : 'btn-outline'}`}
                onClick={() => setIsFree(false)}
              >
                Paid
              </button>
              {!isFree && (
                <input
                  type="number"
                  min="50"
                  className="input"
                  style={{ height: 34 }}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  aria-label="Ticket price in INR"
                />
              )}
            </div>
          </div>
        </div>

        {error && <div className="field-error">{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-outline" onClick={onBack}>
            Back
          </button>
          <button type="submit" className="btn btn-accent">
            Publish experience
          </button>
        </div>
      </form>

      {/* Live Preview */}
      <div className="creator-preview-sticky">
        <span className="type-label">Live event preview</span>
        <article className="experience-item">
          <div className="experience-cover-wrap">
            <MediaFrame src={coverImage} alt="Preview" className="experience-cover" />
            <div className="experience-date-badge">
              <strong>{previewDay}</strong>
              <span>{previewMonth}</span>
            </div>
            <div className="experience-price-pill">
              {isFree ? 'Free' : formatInr(parseInt(priceInr, 10) || 0)}
            </div>
          </div>
          <div className="experience-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="chip">{category}</span>
              <span className="chip chip-outline">
                {format === 'online' ? 'Online' : 'In-person'}
              </span>
            </div>
            <div className="experience-title" style={{ cursor: 'default' }}>
              {title.trim() || 'Your experience title will appear here'}
            </div>
            <p className="small muted">
              {description.trim() || 'Write a warm, clear summary of what attendees will make or explore.'}
            </p>
            <div className="experience-details-grid">
              <span className="experience-detail-line">
                <Calendar size={13} /> {formattedDate}
              </span>
              <span className="experience-detail-line">
                <Clock size={13} /> {timeLabel}
              </span>
              <span className="experience-detail-line">
                {format === 'online' ? <Globe size={13} /> : <MapPin size={13} />}
                {format === 'online' ? 'Online Live Room' : `${venue || 'Venue'}, ${city}`}
              </span>
            </div>
            <div className="experience-cta-row">
              <span className="author-inline">
                <Avatar user={currentUser} size={24} />
                <span className="small muted">Hosted by {currentUser.name}</span>
              </span>
              <span className="small muted">0 / {capacity || 20}</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
