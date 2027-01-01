import React, { useEffect, useState } from 'react';
import { Globe, Lock, Plus, Users } from 'lucide-react';
import { INDIAN_CITIES, INTEREST_CATEGORIES } from '../../data/constants';
import { createCommunity, listCommunities } from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { Community } from '../../types';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

export const CommunitiesView: React.FC = () => {
  const { currentUser, joinedCommunityIds, toggleJoinCommunity, navigate, showToast } = useApp();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [tab, setTab] = useState<'all' | 'joined'>('all');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Technology');
  const [city, setCity] = useState(currentUser?.location || 'Kochi');
  const [isPrivate, setIsPrivate] = useState(false);
  const [rulesText, setRulesText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listCommunities(50)
      .then(setCommunities)
      .catch(() => setCommunities([]))
      .finally(() => setLoading(false));
  }, []);

  const list =
    tab === 'joined'
      ? communities.filter((c) => joinedCommunityIds.includes(c.id))
      : communities;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (name.trim().length < 3 || description.trim().length < 10) {
      setError('Enter a community name and a short description.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await createCommunity(currentUser, {
        name: name.trim(),
        description: description.trim(),
        category,
        city,
        isPrivate,
        rules: rulesText
          .split('\n')
          .map((r) => r.trim())
          .filter(Boolean),
        tags: [category, city],
      });
      setCommunities((prev) => [created, ...prev]);
      setCreateOpen(false);
      setName('');
      setDescription('');
      setRulesText('');
      showToast('Community created!', 'success');
      navigate('community-detail', created.id);
    } catch (err) {
      setError((err as Error)?.message || 'Could not create community.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Communities</h1>
            <p className="page-subtitle">
              Real interest-based spaces with posts, projects, challenges, events, and guidelines.
            </p>
          </div>
          <button className="btn btn-accent" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> Create community
          </button>
        </div>
      </div>

      <div className="filter-strip">
        <button
          className={`filter-tab ${tab === 'all' ? 'filter-tab--active' : ''}`}
          onClick={() => setTab('all')}
        >
          All ({communities.length})
        </button>
        <button
          className={`filter-tab ${tab === 'joined' ? 'filter-tab--active' : ''}`}
          onClick={() => setTab('joined')}
        >
          Joined ({communities.filter((c) => joinedCommunityIds.includes(c.id)).length})
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading communities…</div>
      ) : list.length === 0 ? (
        <div className="empty-state">
          <Users size={22} />
          <p style={{ fontWeight: 700, color: 'var(--ink)' }}>
            Explore communities that match your interests.
          </p>
          <p className="small">
            {tab === 'joined'
              ? 'You have not joined a community yet.'
              : 'No communities exist yet — create the very first one.'}
          </p>
          <button className="btn btn-sm btn-accent" onClick={() => setCreateOpen(true)}>
            <Plus size={14} /> Create community
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {list.map((c) => {
            const joined = joinedCommunityIds.includes(c.id);
            return (
              <article key={c.id} className="community-card">
                {c.coverImage && (
                  <MediaFrame
                    src={c.coverImage}
                    alt={c.name}
                    className="community-card-cover"
                    onClick={() => navigate('community-detail', c.id)}
                  />
                )}
                <div className="community-card-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="chip">{c.category}</span>
                    <span className="chip chip-outline">
                      {c.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
                      {c.isPrivate ? 'Private' : 'Public'}
                    </span>
                    <span className="small muted">{c.city}</span>
                  </div>
                  <button
                    className="project-title"
                    style={{ fontSize: 18 }}
                    onClick={() => navigate('community-detail', c.id)}
                  >
                    {c.name}
                  </button>
                  <p className="small muted" style={{ lineHeight: 1.5 }}>{c.description}</p>
                  <div className="community-card-footer">
                    <span className="small muted">
                      {c.memberCount} members · {c.postsCount} posts
                    </span>
                    <button
                      className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
                      onClick={() => toggleJoinCommunity(c.id)}
                    >
                      {joined ? 'Joined' : 'Join'}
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
          title="Create a community"
          onClose={() => setCreateOpen(false)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setCreateOpen(false)}>Cancel</button>
              <button className="btn btn-accent" onClick={handleCreate} disabled={busy}>
                {busy ? 'Creating…' : 'Create community'}
              </button>
            </>
          }
        >
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="cm-name">Community name</label>
              <input id="cm-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Kerala Makers & Electronics" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="cm-desc">Description</label>
              <textarea id="cm-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What brings members together here?" />
            </div>
            <div className="form-row-2">
              <div className="field">
                <label className="field-label" htmlFor="cm-cat">Category</label>
                <select id="cm-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {INTEREST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cm-city">City</label>
                <select id="cm-city" className="select" value={city} onChange={(e) => setCity(e.target.value)}>
                  {INDIAN_CITIES.filter((c) => c !== 'All India').map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Visibility</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className={`btn btn-sm ${!isPrivate ? 'btn-primary' : 'btn-outline'}`} onClick={() => setIsPrivate(false)}>Public</button>
                <button type="button" className={`btn btn-sm ${isPrivate ? 'btn-primary' : 'btn-outline'}`} onClick={() => setIsPrivate(true)}>Private</button>
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="cm-rules">Guidelines (one per line)</label>
              <textarea id="cm-rules" className="textarea" value={rulesText} onChange={(e) => setRulesText(e.target.value)} placeholder="Be welcoming to beginners&#10;Share credit and sources" />
            </div>
            {error && <div className="field-error">{error}</div>}
          </form>
        </Modal>
      )}
    </section>
  );
};
