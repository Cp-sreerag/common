import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, Plus, Upload } from 'lucide-react';
import {
  formatRelativeTime,
  getChallenge,
  subscribeChallengeSubmissions,
  submitChallengeEntry,
} from '../../services/firestoreService';
import { uploadMediaFile } from '../../services/storageService';
import { useApp } from '../../store/AppContext';
import type { Challenge, ChallengeSubmission, PostMediaItem } from '../../types';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

export const ChallengeDetailView: React.FC<{ challengeId?: string }> = ({ challengeId }) => {
  const {
    currentUser,
    joinedChallengeIds,
    likedIds,
    toggleJoinChallenge,
    toggleLike,
    getCachedUser,
    ensureUsers,
    navigate,
    showToast,
  } = useApp();

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [submissions, setSubmissions] = useState<ChallengeSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitOpen, setSubmitOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [externalLink, setExternalLink] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [media, setMedia] = useState<PostMediaItem[]>([]);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const joined = challengeId ? joinedChallengeIds.includes(challengeId) : false;

  useEffect(() => {
    if (!challengeId) return;
    getChallenge(challengeId)
      .then((ch) => {
        setChallenge(ch);
        if (ch) ensureUsers([ch.organizerId]);
      })
      .finally(() => setLoading(false));

    const unsub = subscribeChallengeSubmissions(challengeId, (list) => {
      setSubmissions(list);
      ensureUsers(list.map((s) => s.authorId));
    });
    return () => unsub();
  }, [challengeId]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser || !challengeId) return;
    e.target.value = '';
    try {
      setUploadPct(0);
      const url = await uploadMediaFile(
        `media/${currentUser.id}/challenges/${challengeId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
        file,
        setUploadPct
      );
      setMedia([{ url, type: file.type.startsWith('video/') ? 'video' : 'image', alt: title }]);
    } catch (err) {
      showToast((err as Error)?.message || 'Upload failed.', 'error');
    } finally {
      setUploadPct(null);
    }
  };

  const handleSubmitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !challengeId || !title.trim() || !caption.trim()) return;
    setBusy(true);
    try {
      await submitChallengeEntry({
        challengeId,
        authorId: currentUser.id,
        title: title.trim(),
        caption: caption.trim(),
        media,
        ...(externalLink.trim() ? { externalLink: externalLink.trim() } : {}),
        ...(progressNote.trim() ? { progressNote: progressNote.trim() } : {}),
      });
      setSubmitOpen(false);
      setTitle('');
      setCaption('');
      setExternalLink('');
      setProgressNote('');
      setMedia([]);
      showToast('Submission posted!', 'success');
    } catch (err) {
      showToast((err as Error)?.message || 'Could not submit entry.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="empty-state">Loading challenge…</div>;
  if (!challenge) {
    return (
      <div className="empty-state">
        <p>Challenge not found.</p>
        <button className="btn btn-sm btn-outline" onClick={() => navigate('challenges')}>
          Back to Challenges
        </button>
      </div>
    );
  }

  const organizer = getCachedUser(challenge.organizerId);

  return (
    <section className="animate-in">
      <button className="btn btn-sm btn-ghost" style={{ marginBottom: 12 }} onClick={() => navigate('challenges')}>
        <ArrowLeft size={15} /> All challenges
      </button>

      <div className="community-hero">
        <div className="community-hero-body">
          <div className="feed-meta-row">
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="chip chip-lime">{challenge.category}</span>
              <span className="chip chip-outline">{challenge.submissionFormat}</span>
              <span className="small muted">
                {challenge.startDateIso} → {challenge.endDateIso}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className={`btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'}`}
                onClick={() => toggleJoinChallenge(challenge.id)}
              >
                {joined ? (
                  <>
                    <Check size={14} /> Joined
                  </>
                ) : (
                  'Join challenge'
                )}
              </button>
              {joined && (
                <button className="btn btn-sm btn-accent" onClick={() => setSubmitOpen(true)}>
                  <Plus size={14} /> Submit work
                </button>
              )}
            </div>
          </div>

          <h1 style={{ fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 800 }}>{challenge.title}</h1>
          <p style={{ fontSize: 15, color: 'var(--ink-soft)', lineHeight: 1.6 }}>
            {challenge.description}
          </p>
          <p className="small muted">
            <strong>Requirements:</strong> {challenge.requirements}
          </p>
          {challenge.rules.length > 0 && (
            <ol style={{ paddingLeft: 18, listStyle: 'decimal', fontSize: 13, color: 'var(--ink-soft)' }}>
              {challenge.rules.map((r) => <li key={r}>{r}</li>)}
            </ol>
          )}
          <div className="small muted">
            Organized by <strong>{organizer?.name || 'Member'}</strong> · {challenge.participantsCount}{' '}
            participants · {submissions.length} submissions
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Submissions</h2>
      {submissions.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--ink)' }}>No submissions yet.</p>
          <p className="small">
            {joined ? 'Share your first progress update or finished piece!' : 'Join this challenge to submit your work.'}
          </p>
        </div>
      ) : (
        <div className="feed-list">
          {submissions.map((sub) => {
            const author = getCachedUser(sub.authorId);
            const liked = likedIds.includes(sub.id);
            return (
              <article key={sub.id} className="post-card">
                <div className="author-inline">
                  <Avatar user={author} size={32} />
                  <div>
                    <div className="author-name">{author?.name || 'Member'}</div>
                    <div className="author-meta">{formatRelativeTime(sub.createdAtMs)}</div>
                  </div>
                </div>
                <h3 className="post-card-title">{sub.title}</h3>
                <p className="post-card-caption">{sub.caption}</p>
                {sub.progressNote && <span className="chip chip-violet">{sub.progressNote}</span>}
                {sub.media.length > 0 && (
                  <MediaFrame src={sub.media[0].url} alt={sub.title} className="post-media-item" />
                )}
                {sub.externalLink && (
                  <a href={sub.externalLink} target="_blank" rel="noreferrer" className="small" style={{ color: 'var(--ink)', textDecoration: 'underline' }}>
                    {sub.externalLink}
                  </a>
                )}
                <div className="action-bar">
                  <button
                    className={`action-btn ${liked ? 'action-btn--active' : ''}`}
                    onClick={() => toggleLike('challenge_submissions', sub.id, sub.authorId)}
                  >
                    <Heart size={15} fill={liked ? 'currentColor' : 'none'} />
                    <span>{sub.likesCount}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {submitOpen && (
        <Modal
          title="Submit challenge entry"
          onClose={() => setSubmitOpen(false)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setSubmitOpen(false)}>Cancel</button>
              <button className="btn btn-accent" onClick={handleSubmitEntry} disabled={busy || uploadPct !== null}>
                {busy ? 'Submitting…' : 'Submit entry'}
              </button>
            </>
          }
        >
          <form onSubmit={handleSubmitEntry} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input className="input" placeholder="Submission title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <textarea className="textarea" placeholder="Describe what you made, learned, or experimented with…" value={caption} onChange={(e) => setCaption(e.target.value)} required />
            <input className="input" placeholder="Progress note (optional, e.g. Day 3 of 7)" value={progressNote} onChange={(e) => setProgressNote(e.target.value)} />
            <input className="input" placeholder="External link (optional https://…)" value={externalLink} onChange={(e) => setExternalLink(e.target.value)} />
            <label className="btn btn-sm btn-outline" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
              <Upload size={14} /> Attach photo / video
              <input type="file" accept="image/*,video/mp4,video/webm" onChange={handleFile} style={{ display: 'none' }} />
            </label>
            {uploadPct !== null && <span className="small muted">Uploading… {uploadPct}%</span>}
            {media[0] && <img src={media[0].url} alt="" style={{ maxHeight: 160, borderRadius: 10, objectFit: 'cover' }} />}
          </form>
        </Modal>
      )}
    </section>
  );
};
