import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { COVER_PRESETS, INTEREST_CATEGORIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';

export const DiscussionCreator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, state, createDiscussion, navigate } = useApp();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<string>('Science');
  const [communityId, setCommunityId] = useState<string>('');
  const [image, setImage] = useState<string>('');
  const [tagsText, setTagsText] = useState('Open Question, India');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 8) {
      setError('Phrase a clear question or prompt (at least 8 characters).');
      return;
    }
    if (body.trim().length < 15) {
      setError('Add a little context so others can give thoughtful replies.');
      return;
    }
    setError('');
    const created = createDiscussion({
      title: title.trim(),
      body: body.trim(),
      category,
      communityId: communityId || undefined,
      image: image || undefined,
      city: currentUser.location,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    if (created) setDone(true);
  };

  if (done) {
    return (
      <div className="success-panel animate-pop">
        <div className="success-badge">
          <CheckCircle2 size={28} />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Discussion started</h2>
        <p className="muted">
          Your question is live — anyone can reply, follow, or even evolve it into a project.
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
    <form className="creator-form-card" style={{ maxWidth: 720 }} onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="di-title">
          Question or topic title *
        </label>
        <input
          id="di-title"
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., How can small towns build shared weekend tool libraries?"
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="di-body">
          Detailed context *
        </label>
        <textarea
          id="di-body"
          className="textarea"
          style={{ minHeight: 130 }}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share what sparked the question, what you’ve already tried, and what perspectives you’d love."
        />
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="di-cat">
            Category
          </label>
          <select
            id="di-cat"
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
          <label className="field-label" htmlFor="di-comm">
            Post inside community (optional)
          </label>
          <select
            id="di-comm"
            className="select"
            value={communityId}
            onChange={(e) => setCommunityId(e.target.value)}
          >
            <option value="">General COMMON feed</option>
            {state.communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="di-tags">
          Tags (comma separated)
        </label>
        <input
          id="di-tags"
          className="input"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
        />
      </div>

      <div className="field">
        <span className="field-label">Optional image</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <button
            type="button"
            className={`btn btn-sm ${!image ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setImage('')}
          >
            No image
          </button>
          {COVER_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.src}
              type="button"
              className={`btn btn-sm ${image === p.src ? 'btn-accent' : 'btn-outline'}`}
              onClick={() => setImage(p.src)}
            >
              {p.label.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="field-error">{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Back
        </button>
        <button type="submit" className="btn btn-accent">
          Publish discussion
        </button>
      </div>
    </form>
  );
};
