import React, { useEffect, useState } from 'react';
import { Flame, Plus } from 'lucide-react';
import { INTEREST_CATEGORIES } from '../../data/constants';
import { createChallenge, listChallenges, listCommunities } from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { Challenge, Community } from '../../types';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

export const ChallengesView: React.FC = () => {
  const { currentUser, joinedChallengeIds, navigate, showToast } = useApp();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Photography');
  const [startDateIso, setStartDateIso] = useState(new Date().toISOString().slice(0, 10));
  const [endDateIso, setEndDateIso] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [requirements, setRequirements] = useState('');
  const [rulesText, setRulesText] = useState('');
  const [submissionFormat, setSubmissionFormat] = useState<Challenge['submissionFormat']>('Photo');
  const [communityId, setCommunityId] = useState('');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listChallenges(40)
      .then(setChallenges)
      .catch(() => setChallenges([]))
      .finally(() => setLoading(false));
    listCommunities(25)
      .then(setCommunities)
      .catch(() => setCommunities([]));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (title.trim().length < 4 || description.trim().length < 10) {
      setError('Add a clear title and description for the challenge.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await createChallenge(currentUser, {
        title: title.trim(),
        description: description.trim(),
        category,
        ...(communityId ? { communityId } : {}),
        startDateIso,
        endDateIso,
        rules: rulesText
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
        requirements: requirements.trim() || 'Share original work and document your process.',
        submissionFormat,
      });
      setChallenges((prev) => [created, ...prev]);
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setRulesText('');
      setRequirements('');
      showToast('Challenge launched!', 'success');
      navigate('challenge-detail', created.id);
    } catch (err) {
      setError((err as Error)?.message || 'Could not create challenge.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Creative Challenges</h1>
            <p className="page-subtitle">
              Join time-bound making, learning, photography, and coding activities with others.
            </p>
          </div>
          <button className="btn btn-accent" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Create challenge
          </button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Loading challenges…</div>
      ) : challenges.length === 0 ? (
        <div className="empty-state">
          <Flame size={22} />
          <p style={{ fontWeight: 700, color: 'var(--ink)' }}>
            No active challenges right now. Check back soon.
          </p>
          <p className="small">
            Organize a 7-day photography walk, sketching sprint, or weekend build challenge.
          </p>
          <button className="btn btn-sm btn-accent" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> Create first challenge
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {challenges.map((ch) => {
            const joined = joinedChallengeIds.includes(ch.id);
            return (
              <article key={ch.id} className="community-card">
                {ch.coverImage && (
                  <MediaFrame
                    src={ch.coverImage}
                    alt={ch.title}
                    className="community-card-cover"
                    onClick={() => navigate('challenge-detail', ch.id)}
                  />
                )}
                <div className="community-card-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="chip chip-lime">{ch.category}</span>
                    <span className="chip chip-outline">{ch.submissionFormat}</span>
                    {joined && <span className="chip chip-positive">Joined</span>}
                  </div>
                  <button
                    className="project-title"
                    style={{ fontSize: 18 }}
                    onClick={() => navigate('challenge-detail', ch.id)}
                  >
                    {ch.title}
                  </button>
                  <p className="small muted">{ch.description}</p>
                  <div className="community-card-footer">
                    <span className="small muted">
                      {ch.participantsCount} participants · {ch.submissionsCount} entries · Ends{' '}
                      {ch.endDateIso}
                    </span>
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={() => navigate('challenge-detail', ch.id)}
                    >
                      Open
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createOpen && (
        <Modal
          title="Create a creative challenge"
          onClose={() => setCreateOpen(false)}
          wide
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-accent" onClick={handleCreate} disabled={busy}>
                {busy ? 'Creating…' : 'Launch challenge'}
              </button>
            </>
          }
        >
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="ch-title">Challenge title</label>
              <input
                id="ch-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 7-Day Street Light & Shadow Challenge"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ch-desc">Description</label>
              <textarea
                id="ch-desc"
                className="textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what participants will make or explore together."
              />
            </div>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="ch-cat">Category</label>
                <select id="ch-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {INTEREST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="ch-fmt">Submission format</label>
                <select
                  id="ch-fmt"
                  className="select"
                  value={submissionFormat}
                  onChange={(e) => setSubmissionFormat(e.target.value as Challenge['submissionFormat'])}
                >
                  {['Photo', 'Video', 'Link / Project', 'Text & Media', 'Any'].map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="ch-start">Start date</label>
                <input id="ch-start" type="date" className="input" value={startDateIso} onChange={(e) => setStartDateIso(e.target.value)} />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="ch-end">End date</label>
                <input id="ch-end" type="date" className="input" value={endDateIso} onChange={(e) => setEndDateIso(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ch-comm">Community (optional)</label>
              <select id="ch-comm" className="select" value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
                <option value="">Independent</option>
                {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ch-req">Participation requirements</label>
              <input
                id="ch-req"
                className="input"
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="e.g., Original work only, share at least 1 progress update"
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ch-rules">Rules (one per line)</label>
              <textarea
                id="ch-rules"
                className="textarea"
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                placeholder="Credit collaborators&#10;Offer constructive feedback"
              />
            </div>
            {error && <div className="field-error">{error}</div>}
          </form>
        </Modal>
      )}
    </section>
  );
};
