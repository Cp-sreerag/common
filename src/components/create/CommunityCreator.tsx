import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { COVER_PRESETS, INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';

export const CommunityCreator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, createCommunity, navigate } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Literature');
  const [city, setCity] = useState<string>(currentUser.location);
  const [coverImage, setCoverImage] = useState<string>(COVER_PRESETS[6].src);
  const [isPrivate, setIsPrivate] = useState(false);
  const [rulesText, setRulesText] = useState(
    'Be generous with feedback.\nCredit sources and collaborators.\nKeep discussions welcoming to newcomers.'
  );
  const [error, setError] = useState('');
  const [createdId, setCreatedId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 4) {
      setError('Please name your community.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Describe what brings members together.');
      return;
    }
    setError('');
    const comm = createCommunity({
      name: name.trim(),
      description: description.trim(),
      category,
      city,
      coverImage,
      isPrivate,
      tags: [category, city, 'Open Circle'],
      rules: rulesText
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean),
    });
    if (comm) setCreatedId(comm.id);
  };

  if (createdId) {
    return (
      <div className="success-panel animate-pop">
        <div className="success-badge">
          <CheckCircle2 size={28} />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Community created</h2>
        <p className="muted" style={{ maxWidth: 440 }}>
          “{name}” is ready for founding members, discussions, events, and shared resources.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline" onClick={onBack}>
            Back to Create
          </button>
          <button
            className="btn btn-accent"
            onClick={() => navigate('community-detail', { id: createdId })}
          >
            Open community page
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="creator-form-card" style={{ maxWidth: 720 }} onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="cm-name">
          Community name *
        </label>
        <input
          id="cm-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Malayalam Sci-Fi Readers Club"
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="cm-desc">
          Purpose &amp; description *
        </label>
        <textarea
          id="cm-desc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Who is this community for? What kinds of projects, discussions, or meetups will happen here?"
        />
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="cm-cat">
            Category
          </label>
          <select
            id="cm-cat"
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
          <label className="field-label" htmlFor="cm-city">
            Home city
          </label>
          <select
            id="cm-city"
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

      <div className="field">
        <span className="field-label">Cover image</span>
        <div className="cover-picker-grid">
          {COVER_PRESETS.slice(4, 8).map((p) => (
            <button
              key={p.src}
              type="button"
              className={`cover-picker-btn ${coverImage === p.src ? 'cover-picker-btn--active' : ''}`}
              onClick={() => setCoverImage(p.src)}
            >
              <img src={p.src} alt={p.label} />
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">Visibility</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${!isPrivate ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setIsPrivate(false)}
          >
            Public
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isPrivate ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setIsPrivate(true)}
          >
            Private (approval)
          </button>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="cm-rules">
          Community norms (one per line)
        </label>
        <textarea
          id="cm-rules"
          className="textarea"
          value={rulesText}
          onChange={(e) => setRulesText(e.target.value)}
        />
      </div>

      {error && <div className="field-error">{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Back
        </button>
        <button type="submit" className="btn btn-accent">
          Create community
        </button>
      </div>
    </form>
  );
};
