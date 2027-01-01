import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Camera,
  Copy,
  Flag,
  Flame,
  MapPin,
  MessageSquare,
  Settings,
} from 'lucide-react';
import {
  fetchPostsPage,
  getOrCreateDirectConversation,
  getUserProfile,
  listCommunities,
  recordAnalyticsEvent,
} from '../../services/firestoreService';
import { uploadMediaFile } from '../../services/storageService';
import { useApp } from '../../store/AppContext';
import type { Community, PostItem, UserProfile } from '../../types';
import { Avatar } from '../common/Avatar';
import { PostCard } from '../feed/PostCard';

type ProfTab = 'posts' | 'communities' | 'saved';

export const ProfileView: React.FC<{ userId?: string }> = ({ userId }) => {
  const {
    currentUser,
    followingIds,
    savedIds,
    joinedCommunityIds,
    toggleFollow,
    updateCurrentProfile,
    openReport,
    navigate,
    showToast,
  } = useApp();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [savedPosts, setSavedPosts] = useState<PostItem[]>([]);
  const [tab, setTab] = useState<ProfTab>('posts');
  const [loading, setLoading] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const isMe = !userId || userId === currentUser?.id;

  useEffect(() => {
    const targetId = userId || currentUser?.id;
    if (!targetId) return;
    setLoading(true);
    const loadProfile = isMe
      ? Promise.resolve(currentUser)
      : getUserProfile(targetId);

    Promise.all([
      loadProfile,
      fetchPostsPage({ authorId: targetId, pageSize: 30 }).then((r) => r.items).catch(() => []),
      listCommunities(40).catch(() => []),
    ])
      .then(([u, p, comms]) => {
        setProfile(u);
        setPosts(p);
        setCommunities(comms);
        if (u && currentUser && u.id !== currentUser.id) {
          recordAnalyticsEvent({
            ownerId: u.id,
            actorId: currentUser.id,
            kind: 'profile_view',
            targetId: u.id,
          }).catch(() => undefined);
        }
      })
      .finally(() => setLoading(false));
  }, [userId, currentUser?.id, isMe]);

  useEffect(() => {
    if (!isMe || tab !== 'saved' || savedIds.length === 0) return;
    fetchPostsPage({ pageSize: 50 })
      .then((r) => setSavedPosts(r.items.filter((p) => savedIds.includes(p.id))))
      .catch(() => setSavedPosts([]));
  }, [isMe, tab, savedIds]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    e.target.value = '';
    setUploadingPhoto(true);
    try {
      const url = await uploadMediaFile(`avatars/${currentUser.id}/${Date.now()}.jpg`, file);
      await updateCurrentProfile({ photoURL: url });
      setProfile((p) => (p ? { ...p, photoURL: url } : p));
    } catch (err) {
      showToast((err as Error)?.message || 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) return <div className="empty-state">Loading profile…</div>;
  if (!profile) {
    return (
      <div className="empty-state">
        <p>Profile not found.</p>
        <button className="btn btn-sm btn-outline" onClick={() => navigate('explore')}>
          Explore people
        </button>
      </div>
    );
  }

  const isFollowing = followingIds.includes(profile.id);
  const myCommunities = isMe
    ? communities.filter((c) => joinedCommunityIds.includes(c.id))
    : communities.filter((c) => c.adminId === profile.id);

  const handleMessage = async () => {
    if (!currentUser || profile.id === currentUser.id) return;
    try {
      const conv = await getOrCreateDirectConversation(
        currentUser,
        profile.id,
        isFollowing,
        'Direct message'
      );
      navigate('messages', conv.id);
    } catch (err) {
      showToast((err as Error)?.message || 'Could not start message.', 'error');
    }
  };

  return (
    <section className="animate-in">
      <div className="profile-header-card">
        <div className="profile-identity-row">
          <div className="profile-identity-main">
            <div style={{ position: 'relative' }}>
              <Avatar user={profile} size={76} />
              {isMe && (
                <label
                  title="Change profile photo"
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: 'var(--ink)',
                    color: 'var(--bg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    border: '2px solid var(--surface)',
                  }}
                >
                  <Camera size={12} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    style={{ display: 'none' }}
                    disabled={uploadingPhoto}
                  />
                </label>
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.15 }}>{profile.name}</h1>
              <div className="small muted" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 3 }}>
                <span>@{profile.username}</span>
                <button
                  className="chip-id"
                  title="Copy COMMON ID"
                  onClick={() => {
                    navigator.clipboard?.writeText(profile.commonId).catch(() => undefined);
                    showToast(`Copied ${profile.commonId}`);
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
                >
                  {profile.commonId} <Copy size={10} />
                </button>
              </div>
              <div className="small muted" style={{ marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MapPin size={13} /> {profile.location}, {profile.country}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {isMe ? (
              <>
                <button className="btn btn-sm btn-outline" onClick={() => navigate('analytics')}>
                  <BarChart3 size={14} /> Analytics
                </button>
                <button className="btn btn-sm btn-outline" onClick={() => navigate('challenges')}>
                  <Flame size={14} /> Challenges
                </button>
                <button className="btn btn-sm btn-primary" onClick={() => navigate('settings')}>
                  <Settings size={14} /> Settings
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-sm btn-outline" onClick={handleMessage}>
                  <MessageSquare size={14} /> Message
                </button>
                <button
                  className={`btn btn-sm ${isFollowing ? 'btn-outline' : 'btn-primary'}`}
                  onClick={() => toggleFollow(profile.id)}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  className="icon-btn"
                  aria-label="Report or block user"
                  onClick={() =>
                    openReport({
                      targetType: 'user',
                      targetId: profile.id,
                      targetOwnerId: profile.id,
                      targetLabel: profile.name,
                    })
                  }
                >
                  <Flag size={16} />
                </button>
              </>
            )}
          </div>
        </div>

        {profile.bio && (
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-soft)' }}>{profile.bio}</p>
        )}

        {profile.interests.length > 0 && (
          <div className="skills-row">
            {profile.interests.map((i) => (
              <span key={i} className="chip">{i}</span>
            ))}
          </div>
        )}

        <div className="profile-contrib-strip">
          <div className="contrib-stat">
            <strong>{posts.length}</strong>
            <span>Posts</span>
          </div>
          <div className="contrib-stat">
            <strong>{profile.followerCount}</strong>
            <span>Followers</span>
          </div>
          <div className="contrib-stat">
            <strong>{profile.followingCount}</strong>
            <span>Following</span>
          </div>
          <div className="contrib-stat">
            <strong>{profile.contributionsCount}</strong>
            <span>Contributions</span>
          </div>
        </div>
      </div>

      <div className="tabs-underline">
        <button className={`tab-u ${tab === 'posts' ? 'tab-u--active' : ''}`} onClick={() => setTab('posts')}>
          Posts ({posts.length})
        </button>
        <button className={`tab-u ${tab === 'communities' ? 'tab-u--active' : ''}`} onClick={() => setTab('communities')}>
          Communities ({myCommunities.length})
        </button>
        {isMe && (
          <button className={`tab-u ${tab === 'saved' ? 'tab-u--active' : ''}`} onClick={() => setTab('saved')}>
            Saved ({savedIds.length})
          </button>
        )}
      </div>

      {tab === 'posts' && (
        <div className="feed-list">
          {posts.length === 0 ? (
            <div className="empty-state">No posts published yet.</div>
          ) : (
            posts.map((p) => (
              <PostCard key={p.id} post={p} onDeleted={(id) => setPosts((prev) => prev.filter((x) => x.id !== id))} />
            ))
          )}
        </div>
      )}

      {tab === 'communities' && (
        myCommunities.length === 0 ? (
          <div className="empty-state">No communities yet.</div>
        ) : (
          <div className="grid-2">
            {myCommunities.map((c) => (
              <button
                key={c.id}
                className="resource-row"
                style={{ width: '100%', textAlign: 'left' }}
                onClick={() => navigate('community-detail', c.id)}
              >
                <div>
                  <strong>{c.name}</strong>
                  <div className="small muted">{c.category} · {c.memberCount} members</div>
                </div>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'saved' && isMe && (
        savedPosts.length === 0 ? (
          <div className="empty-state">No saved posts yet.</div>
        ) : (
          <div className="feed-list">
            {savedPosts.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        )
      )}
    </section>
  );
};
