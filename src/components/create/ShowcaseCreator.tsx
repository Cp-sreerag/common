import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { COVER_PRESETS, INTEREST_CATEGORIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import type { Showcase } from '../../types';

export const ShowcaseCreator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, createShowcase, navigate } = useApp();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Photography');
  const [mediaType, setMediaType] = useState<Showcase['mediaType']>('Photography');
  const [mediaImage, setMediaImage] = useState<string>(COVER_PRESETS[1].src);
  const [skillsText, setSkillsText] = useState('Photography, Storytelling');
  const [openCollab, setOpenCollab] = useState(true);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      setError('Add a title for your work.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Share a quick note about the process or story behind this piece.');
      return;
    }
    setError('');
    const created = createShowcase({
      title: title.trim(),
      description: description.trim(),
      category,
      mediaImage,
      mediaType,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      openForCollaboration: openCollab,
      city: currentUser.location,
    });
    if (created) setDone(true);
  };

  if (done) {
    return (
      <div className="success-panel animate-pop">
        <div className="success-badge">
          <CheckCircle2 size={28} />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Showcase published</h2>
        <p className="muted">Your work is now featured in the unified Home feed.</p>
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
    <form className="creator-form-card" style={{ maxWidth: 720 }} onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="sh-title">
          Title *
        </label>
        <input
          id="sh-title"
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Wet-folded Paper Lamp — First Working Prototype"
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="sh-desc">
          Process &amp; story *
        </label>
        <textarea
          id="sh-desc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tell people how you built it, what surprised you, and what kind of feedback helps most."
        />
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="sh-cat">
            Category
          </label>
          <select
            id="sh-cat"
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
          <label className="field-label" htmlFor="sh-type">
            Medium
          </label>
          <select
            id="sh-type"
            className="select"
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as Showcase['mediaType'])}
          >
            {['Photography', 'Prototype', 'Art', 'Research', 'Music', 'Craft', 'Video'].map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Select preview visual (media upload placeholder)</span>
        <div className="cover-picker-grid">
          {COVER_PRESETS.map((p) => (
            <button
              key={p.src}
              type="button"
              className={`cover-picker-btn ${mediaImage === p.src ? 'cover-picker-btn--active' : ''}`}
              onClick={() => setMediaImage(p.src)}
              title={p.label}
            >
              <img src={p.src} alt={p.label} />
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="sh-skills">
          Skills / topics (comma separated)
        </label>
        <input
          id="sh-skills"
          className="input"
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
        />
      </div>

      <div className="field">
        <span className="field-label">Open to collaborate on a follow-up?</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${openCollab ? 'btn-accent' : 'btn-outline'}`}
            onClick={() => setOpenCollab(true)}
          >
            Yes, open to collaborate
          </button>
          <button
            type="button"
            className={`btn btn-sm ${!openCollab ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setOpenCollab(false)}
          >
            Just sharing
          </button>
        </div>
      </div>

      {error && <div className="field-error">{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Back
        </button>
        <button type="submit" className="btn btn-accent">
          Publish showcase
        </button>
      </div>
    </form>
  );
};
