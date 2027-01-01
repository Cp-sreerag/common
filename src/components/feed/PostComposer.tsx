import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Link as LinkIcon, Trash2, Upload } from 'lucide-react';
import { INTEREST_CATEGORIES } from '../../data/constants';
import {
  createPost,
  listChallenges,
  listCommunities,
  listProjects,
} from '../../services/firestoreService';
import { uploadMediaFile } from '../../services/storageService';
import { useApp } from '../../store/AppContext';
import type { Challenge, Community, PostItem, PostKind, PostMediaItem, Project } from '../../types';
import { Modal } from '../common/Modal';

const KIND_OPTIONS: { value: PostKind; label: string }[] = [
  { value: 'update', label: 'Update' },
  { value: 'project-progress', label: 'Project Progress' },
  { value: 'showcase', label: 'Creative Work' },
  { value: 'question', label: 'Question' },
  { value: 'discovery', label: 'Discovery' },
  { value: 'photo', label: 'Photography' },
];

interface Props {
  defaultCommunityId?: string;
  defaultProjectId?: string;
  defaultChallengeId?: string;
  onClose: () => void;
  onCreated: (post: PostItem) => void;
}

export const PostComposerModal: React.FC<Props> = ({
  defaultCommunityId,
  defaultProjectId,
  defaultChallengeId,
  onClose,
  onCreated,
}) => {
  const { currentUser, showToast } = useApp();
  const [kind, setKind] = useState<PostKind>(defaultProjectId ? 'project-progress' : 'update');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [topic, setTopic] = useState<string>(currentUser?.interests[0] || 'Technology');
  const [hashtagsText, setHashtagsText] = useState('');
  const [communityId, setCommunityId] = useState(defaultCommunityId || '');
  const [projectId, setProjectId] = useState(defaultProjectId || '');
  const [challengeId, setChallengeId] = useState(defaultChallengeId || '');
  const [media, setMedia] = useState<PostMediaItem[]>([]);
  const [linkUrl, setLinkUrl] = useState('');
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [communities, setCommunities] = useState<Community[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);

  useEffect(() => {
    Promise.all([
      listCommunities(25).catch(() => []),
      listProjects(25).catch(() => []),
      listChallenges(25).catch(() => []),
    ]).then(([c, p, ch]) => {
      setCommunities(c);
      setProjects(p);
      setChallenges(ch);
    });
  }, []);

  if (!currentUser) return null;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    for (const file of files.slice(0, 4 - media.length)) {
      try {
        setUploadPct(0);
        const path = `media/${currentUser.id}/posts/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const url = await uploadMediaFile(path, file, setUploadPct);
        setMedia((prev) => [
          ...prev,
          { url, type: file.type.startsWith('video/') ? 'video' : 'image', alt: file.name },
        ]);
      } catch (err) {
        setError((err as Error)?.message || 'Failed to upload file.');
        break;
      } finally {
        setUploadPct(null);
      }
    }
    e.target.value = '';
  };

  const handleAddExternalImage = () => {
    const clean = linkUrl.trim();
    if (!clean.startsWith('https://')) {
      setError('Enter a valid https:// image URL.');
      return;
    }
    setError('');
    setMedia((prev) => [...prev, { url: clean, type: 'image', alt: title || 'Attached media' }]);
    setLinkUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      setError('Write something about what you are creating, learning, or exploring.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const hashtags = hashtagsText
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#+/, '').toLowerCase().trim())
        .filter(Boolean)
        .slice(0, 8);
      const created = await createPost({
        authorId: currentUser.id,
        kind,
        ...(title.trim() ? { title: title.trim() } : {}),
        caption: caption.trim(),
        media,
        topic,
        hashtags,
        ...(communityId ? { communityId } : {}),
        ...(projectId ? { projectId } : {}),
        ...(challengeId ? { challengeId } : {}),
        city: currentUser.location,
      });
      showToast('Post published', 'success');
      onCreated(created);
      onClose();
    } catch (err) {
      setError((err as Error)?.message || 'Could not publish post.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Create a post"
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className="btn btn-accent"
            onClick={handleSubmit}
            disabled={busy || uploadPct !== null || !caption.trim()}
          >
            {busy ? 'Publishing…' : 'Publish post'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="filter-strip" style={{ marginBottom: 0 }}>
          {KIND_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`filter-tab ${kind === opt.value ? 'filter-tab--active' : ''}`}
              onClick={() => setKind(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional title (e.g., Built my first LoRa sensor node)"
          maxLength={140}
        />

        <textarea
          className="textarea"
          style={{ minHeight: 110 }}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Share what you are working on, learning, photographing, or wondering about…"
          maxLength={5000}
        />

        {/* Media attachment */}
        <div
          style={{
            padding: 12,
            borderRadius: 'var(--r-md)',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Upload photo / video
              <input
                type="file"
                accept="image/*,video/mp4,video/webm"
                multiple
                onChange={handleFilePick}
                style={{ display: 'none' }}
                disabled={media.length >= 4 || uploadPct !== null}
              />
            </label>
            <div style={{ display: 'flex', gap: 6, flex: '1 1 220px' }}>
              <input
                className="input"
                style={{ height: 32, fontSize: 12.5 }}
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="Or paste https:// image URL"
              />
              <button
                type="button"
                className="btn btn-sm btn-outline"
                onClick={handleAddExternalImage}
                disabled={!linkUrl.trim() || media.length >= 4}
              >
                <LinkIcon size={13} /> Add
              </button>
            </div>
          </div>

          {uploadPct !== null && (
            <div className="small muted">Compressing &amp; uploading… {uploadPct}%</div>
          )}

          {media.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 8 }}>
              {media.map((m, i) => (
                <div key={`${m.url}-${i}`} style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  {m.type === 'video' ? (
                    <video src={m.url} style={{ width: '100%', height: 90, objectFit: 'cover' }} />
                  ) : (
                    <img src={m.url} alt={m.alt || ''} style={{ width: '100%', height: 90, objectFit: 'cover' }} />
                  )}
                  <button
                    type="button"
                    aria-label="Remove media"
                    onClick={() => setMedia((prev) => prev.filter((_, idx) => idx !== i))}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'rgba(23,26,32,0.8)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="small muted" style={{ fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 5 }}>
            <ImageIcon size={12} /> Up to 4 photos or short videos. Images are compressed automatically before upload.
          </div>
        </div>

        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="cp-topic">Topic</label>
            <select id="cp-topic" className="select" value={topic} onChange={(e) => setTopic(e.target.value)}>
              {INTEREST_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="cp-tags">Hashtags</label>
            <input
              id="cp-tags"
              className="input"
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
              placeholder="#maker #esp32 #photography"
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="field">
            <label className="field-label" htmlFor="cp-comm">Community (optional)</label>
            <select id="cp-comm" className="select" value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
              <option value="">None</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="cp-proj">Project (optional)</label>
            <select id="cp-proj" className="select" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
        </div>

        {challenges.length > 0 && (
          <div className="field">
            <label className="field-label" htmlFor="cp-ch">Challenge (optional)</label>
            <select id="cp-ch" className="select" value={challengeId} onChange={(e) => setChallengeId(e.target.value)}>
              <option value="">None</option>
              {challenges.map((ch) => (
                <option key={ch.id} value={ch.id}>{ch.title}</option>
              ))}
            </select>
          </div>
        )}

        {error && <div role="alert" className="field-error">{error}</div>}
      </form>
    </Modal>
  );
};
