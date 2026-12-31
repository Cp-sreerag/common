import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { COMMON_SKILLS, COVER_PRESETS, INTEREST_CATEGORIES } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import type { ProjectStatus } from '../../types';

export const ProjectCreator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser, state, createProject, navigate } = useApp();
  const [title, setTitle] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Technology');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['ESP32', 'Industrial Design']);
  const [targetCollaborators, setTargetCollaborators] = useState('6');
  const [openParticipation, setOpenParticipation] = useState(true);
  const [status, setStatus] = useState<ProjectStatus>('Recruiting');
  const [coverImage, setCoverImage] = useState<string>(COVER_PRESETS[2].src);
  const [error, setError] = useState('');
  const [doneTitle, setDoneTitle] = useState('');

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 5) {
      setError('Give your project a clear, memorable title.');
      return;
    }
    if (problemStatement.trim().length < 15) {
      setError('Add a concise problem statement so collaborators know what you’re solving.');
      return;
    }
    setError('');
    const created = createProject({
      title: title.trim(),
      problemStatement: problemStatement.trim(),
      description: description.trim() || problemStatement.trim(),
      category,
      coverImage,
      communityId: state.communities[0]?.id,
      requiredSkills: selectedSkills.length ? selectedSkills : ['Community Building'],
      status,
      openParticipation,
      targetCollaborators: Math.max(2, parseInt(targetCollaborators, 10) || 6),
      city: currentUser.location,
      milestones: [{ label: 'Kick off first contributor sync', done: false }],
    });
    if (created) setDoneTitle(created.title);
  };

  if (doneTitle) {
    return (
      <div className="success-panel animate-pop">
        <div className="success-badge">
          <CheckCircle2 size={28} />
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Project launched</h2>
        <p className="muted" style={{ maxWidth: 440 }}>
          “{doneTitle}” is now live and open for collaborators to discover and join.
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
    <form className="creator-form-card" style={{ maxWidth: 740 }} onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="pr-title">
          Project title *
        </label>
        <input
          id="pr-title"
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Low-cost Solar Soil Moisture Network for Kitchen Gardens"
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pr-prob">
          Problem statement *
        </label>
        <textarea
          id="pr-prob"
          className="textarea"
          value={problemStatement}
          onChange={(e) => setProblemStatement(e.target.value)}
          placeholder="What gap, curiosity, or community challenge does this project address?"
        />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pr-desc">
          Detailed description
        </label>
        <textarea
          id="pr-desc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Outline approach, materials, timeline, or how someone can contribute their first hour."
        />
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="pr-cat">
            Category
          </label>
          <select
            id="pr-cat"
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
          <label className="field-label" htmlFor="pr-status">
            Project status
          </label>
          <select
            id="pr-status"
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          >
            <option value="Recruiting">Recruiting</option>
            <option value="Active Build">Active Build</option>
            <option value="Research">Research</option>
            <option value="Prototype Ready">Prototype Ready</option>
          </select>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Required skills (tap to select)</span>
        <div className="skills-row">
          {COMMON_SKILLS.slice(0, 12).map((s) => (
            <button
              key={s}
              type="button"
              className={`cat-pill ${selectedSkills.includes(s) ? 'cat-pill--active' : ''}`}
              onClick={() => toggleSkill(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="form-row-2">
        <div className="field">
          <label className="field-label" htmlFor="pr-collab">
            Collaborators needed
          </label>
          <input
            id="pr-collab"
            type="number"
            min="2"
            max="100"
            className="input"
            value={targetCollaborators}
            onChange={(e) => setTargetCollaborators(e.target.value)}
          />
        </div>
        <div className="field">
          <span className="field-label">Participation</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`btn btn-sm ${openParticipation ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setOpenParticipation(true)}
            >
              Open to all
            </button>
            <button
              type="button"
              className={`btn btn-sm ${!openParticipation ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setOpenParticipation(false)}
            >
              Invite / Review
            </button>
          </div>
        </div>
      </div>

      <div className="field">
        <span className="field-label">Optional visual</span>
        <div className="cover-picker-grid">
          {COVER_PRESETS.slice(2, 6).map((p) => (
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

      {error && <div className="field-error">{error}</div>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-outline" onClick={onBack}>
          Back
        </button>
        <button type="submit" className="btn btn-accent">
          Launch project
        </button>
      </div>
    </form>
  );
};
