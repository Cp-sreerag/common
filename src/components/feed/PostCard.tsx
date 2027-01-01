import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Flag,
  Flame,
  GitBranch,
  Heart,
  MessageCircle,
  Send,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import {
  addComment,
  deleteComment,
  deletePost,
  formatRelativeTime,
  incrementPostShare,
  recordAnalyticsEvent,
  subscribeComments,
} from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { CommentItem, PostItem } from '../../types';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';
import { Modal } from '../common/Modal';

const KIND_LABELS: Record<PostItem['kind'], string> = {
  update: 'Update',
  photo: 'Photography',
  video: 'Video',
  'project-progress': 'Project Progress',
  question: 'Question',
  discovery: 'Discovery',
  showcase: 'Creative Work',
};

export const PostCard: React.FC<{
  post: PostItem;
  onDeleted?: (postId: string) => void;
}> = ({ post, onDeleted }) => {
  const {
    currentUser,
    isModerator,
    getCachedUser,
    ensureUsers,
    likedIds,
    savedIds,
    followingIds,
    toggleLike,
    toggleSavePost,
    toggleFollow,
    navigate,
    openShare,
    openReport,
    requestConfirm,
    showToast,
  } = useApp();

  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [savesCount, setSavesCount] = useState(post.savesCount);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [replyText, setReplyText] = useState('');
  const [postingReply, setPostingReply] = useState(false);

  const author = getCachedUser(post.authorId);
  const isLiked = likedIds.includes(post.id);
  const isSaved = savedIds.includes(post.id);
  const isFollowing = followingIds.includes(post.authorId);
  const isMine = currentUser?.id === post.authorId;

  useEffect(() => {
    ensureUsers([post.authorId]);
    // Record genuine view once per mount when another user views it
    if (currentUser && currentUser.id !== post.authorId) {
      recordAnalyticsEvent({
        ownerId: post.authorId,
        actorId: currentUser.id,
        kind: 'post_view',
        targetId: post.id,
      }).catch(() => undefined);
    }
  }, [post.id, post.authorId, currentUser?.id]);

  useEffect(() => {
    if (!commentsOpen) return;
    const unsub = subscribeComments(post.id, (items) => {
      setComments(items);
      setCommentsCount(items.length);
      ensureUsers(items.map((c) => c.authorId));
    });
    return () => unsub();
  }, [commentsOpen, post.id]);

  const handleLike = async () => {
    const prevLiked = isLiked;
    setLikesCount((c) => Math.max(0, c + (prevLiked ? -1 : 1)));
    const next = await toggleLike('posts', post.id, post.authorId);
    if (next === prevLiked) {
      setLikesCount((c) => Math.max(0, c + (prevLiked ? 1 : -1)));
    }
  };

  const handleSave = async () => {
    const prevSaved = isSaved;
    setSavesCount((c) => Math.max(0, c + (prevSaved ? -1 : 1)));
    const next = await toggleSavePost(post.id, post.authorId);
    if (next === prevSaved) {
      setSavesCount((c) => Math.max(0, c + (prevSaved ? 1 : -1)));
    }
  };

  const handleShare = () => {
    if (currentUser) {
      incrementPostShare(post.id, post.authorId, currentUser.id).catch(() => undefined);
    }
    openShare({
      title: post.title || `${author?.name || 'Member'} on COMMON`,
      subtitle: post.caption.slice(0, 90),
      hash: '#/',
    });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !replyText.trim()) return;
    setPostingReply(true);
    try {
      await addComment(currentUser, {
        targetType: 'post',
        targetId: post.id,
        targetOwnerId: post.authorId,
        text: replyText,
      });
      setReplyText('');
    } catch (err) {
      showToast((err as Error)?.message || 'Could not post comment.', 'error');
    } finally {
      setPostingReply(false);
    }
  };

  const handleDelete = () => {
    requestConfirm({
      title: 'Delete post?',
      message: 'This permanently removes the post from COMMON. This action cannot be undone.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deletePost(post);
        showToast('Post deleted');
        onDeleted?.(post.id);
      },
    });
  };

  return (
    <article className="post-card animate-in">
      <div className="feed-meta-row">
        <button
          className="author-inline"
          onClick={() => navigate('user-profile', post.authorId)}
        >
          <Avatar user={author} size={36} />
          <div>
            <div className="author-name">{author?.name || 'COMMON Member'}</div>
            <div className="author-meta">
              {author ? `@${author.username} · ` : ''}
              {formatRelativeTime(post.createdAtMs)}
              {post.city ? ` · ${post.city}` : ''}
            </div>
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="chip">{KIND_LABELS[post.kind] || 'Update'}</span>
          {!isMine && currentUser && (
            <button
              className={`btn btn-sm ${isFollowing ? 'btn-ghost' : 'btn-outline'}`}
              onClick={() => toggleFollow(post.authorId)}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
      </div>

      {post.title && <h3 className="post-card-title">{post.title}</h3>}
      <p className="post-card-caption">{post.caption}</p>

      {post.media.length > 0 && (
        <div
          className={`post-media-grid ${
            post.media.length === 1 ? 'post-media-grid--1' : 'post-media-grid--multi'
          }`}
        >
          {post.media.map((m, idx) =>
            m.type === 'video' ? (
              <video
                key={`${m.url}-${idx}`}
                src={m.url}
                controls
                preload="metadata"
                className="post-media-item"
              />
            ) : (
              <MediaFrame
                key={`${m.url}-${idx}`}
                src={m.url}
                alt={m.alt || post.title || 'Post image'}
                className="post-media-item"
              />
            )
          )}
        </div>
      )}

      {(post.topic || post.hashtags.length > 0 || post.communityId || post.projectId || post.challengeId) && (
        <div className="skills-row">
          {post.topic && <span className="chip chip-violet">{post.topic}</span>}
          {post.communityId && (
            <button
              className="chip chip-outline"
              onClick={() => navigate('community-detail', post.communityId)}
            >
              <Users size={11} /> Community
            </button>
          )}
          {post.projectId && (
            <button
              className="chip chip-outline"
              onClick={() => navigate('communities')}
            >
              <GitBranch size={11} /> Project
            </button>
          )}
          {post.challengeId && (
            <button
              className="chip chip-lime"
              onClick={() => navigate('challenge-detail', post.challengeId)}
            >
              <Flame size={11} /> Challenge
            </button>
          )}
          {post.hashtags.map((tag) => (
            <span key={tag} className="chip chip-outline">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="action-bar">
        <div className="action-group">
          <button
            className={`action-btn ${isLiked ? 'action-btn--active' : ''}`}
            onClick={handleLike}
            aria-pressed={isLiked}
          >
            <Heart size={15} fill={isLiked ? 'currentColor' : 'none'} />
            <span>{likesCount}</span>
          </button>

          <button className="action-btn" onClick={() => setCommentsOpen(true)}>
            <MessageCircle size={15} />
            <span>{commentsCount}</span>
          </button>

          <button
            className={`action-btn ${isSaved ? 'action-btn--saved' : ''}`}
            onClick={handleSave}
            aria-pressed={isSaved}
          >
            <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
            <span>{savesCount > 0 ? savesCount : 'Save'}</span>
          </button>

          <button className="action-btn" onClick={handleShare} aria-label="Share post">
            <Share2 size={15} />
          </button>
        </div>

        <div className="action-group">
          {isMine || isModerator ? (
            <button
              className="action-btn"
              onClick={handleDelete}
              aria-label="Delete post"
              title="Delete post"
            >
              <Trash2 size={14} />
            </button>
          ) : (
            <button
              className="action-btn"
              onClick={() =>
                openReport({
                  targetType: 'post',
                  targetId: post.id,
                  targetOwnerId: post.authorId,
                  targetLabel: post.title || post.caption.slice(0, 60),
                })
              }
              aria-label="Report post"
              title="Report post"
            >
              <Flag size={14} />
            </button>
          )}
        </div>
      </div>

      {commentsOpen && (
        <Modal title={`Comments (${comments.length})`} onClose={() => setCommentsOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {comments.length === 0 ? (
              <p className="small muted">No comments yet. Start the conversation below.</p>
            ) : (
              comments.map((c) => {
                const cAuthor = getCachedUser(c.authorId);
                return (
                  <div key={c.id} className="reply-card">
                    <div className="feed-meta-row">
                      <button
                        className="author-inline"
                        onClick={() => {
                          setCommentsOpen(false);
                          navigate('user-profile', c.authorId);
                        }}
                      >
                        <Avatar user={cAuthor} size={24} />
                        <span className="author-name">{cAuthor?.name || 'Member'}</span>
                        <span className="author-meta">· {formatRelativeTime(c.createdAtMs)}</span>
                      </button>
                      {(currentUser?.id === c.authorId || isModerator) && (
                        <button
                          className="action-btn"
                          style={{ height: 26, padding: '0 6px' }}
                          onClick={() => deleteComment(c)}
                          aria-label="Delete comment"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                    <p style={{ fontSize: 14, lineHeight: 1.5 }}>{c.text}</p>
                  </div>
                );
              })
            )}

            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <input
                className="input"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a comment…"
                maxLength={2500}
              />
              <button type="submit" className="btn btn-primary" disabled={postingReply || !replyText.trim()}>
                <Send size={14} /> Post
              </button>
            </form>
          </div>
        </Modal>
      )}
    </article>
  );
};
