import React, { useCallback, useEffect, useState } from 'react';
import type { DocumentSnapshot } from 'firebase/firestore';
import { Flame, Plus, Sparkles } from 'lucide-react';
import { INTEREST_CATEGORIES } from '../../data/constants';
import { fetchPostsPage, listChallenges } from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { Challenge, PostItem } from '../../types';
import { PostCard } from './PostCard';
import { PostComposerModal } from './PostComposer';

type FeedTab = 'for-you' | 'following' | 'latest' | 'topic';

export const HomeFeedView: React.FC = () => {
  const { currentUser, followingIds, blockedUserIds, navigate, ensureUsers } = useApp();
  const [tab, setTab] = useState<FeedTab>('latest');
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [cursor, setCursor] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeChallenges, setActiveChallenges] = useState<Challenge[]>([]);

  const loadPosts = useCallback(
    async (reset = true) => {
      if (reset) {
        setLoading(true);
        setError('');
      } else {
        setLoadingMore(true);
      }
      try {
        const res = await fetchPostsPage({
          pageSize: 12,
          cursor: reset ? null : cursor,
          topic: tab === 'topic' ? selectedTopic : 'All',
        });
        const nextItems = reset ? res.items : [...posts, ...res.items];
        setPosts(nextItems);
        setCursor(res.lastDoc);
        setHasMore(res.hasMore);
        ensureUsers(res.items.map((p) => p.authorId));
      } catch (err) {
        setError((err as Error)?.message || 'Could not load posts right now.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [cursor, posts, tab, selectedTopic, ensureUsers]
  );

  useEffect(() => {
    loadPosts(true);
  }, [tab, selectedTopic]);

  useEffect(() => {
    listChallenges(3)
      .then(setActiveChallenges)
      .catch(() => setActiveChallenges([]));
  }, []);

  // Transparent chronological / interest-based ranking (no opaque algorithms or streaks)
  const visiblePosts = posts
    .filter((p) => !blockedUserIds.includes(p.authorId))
    .filter((p) => (tab === 'following' ? followingIds.includes(p.authorId) || p.authorId === currentUser?.id : true))
    .sort((a, b) => {
      if (tab === 'for-you' && currentUser?.interests.length) {
        const aMatch = currentUser.interests.includes(a.topic) ? 1 : 0;
        const bMatch = currentUser.interests.includes(b.topic) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
      }
      return b.createdAtMs - a.createdAtMs;
    });

  return (
    <section className="animate-in">
      <div className="home-hero-bar">
        <div className="home-hero-text">
          <span className="home-hero-eyebrow">Activity Feed</span>
          <div className="home-hero-line">Share what you’re making, learning, or exploring</div>
        </div>
        <button className="btn btn-accent" onClick={() => setComposerOpen(true)}>
          <Plus size={16} /> Create post
        </button>
      </div>

      {/* Compact active challenges highlight (only shown when real challenges exist) */}
      {activeChallenges.length > 0 && (
        <div className="challenge-strip">
          <div className="section-header" style={{ marginBottom: 8 }}>
            <span className="type-label">
              <Flame size={13} /> Active Challenges
            </span>
            <button className="rail-link" onClick={() => navigate('challenges')}>
              View all
            </button>
          </div>
          <div className="challenge-strip-row">
            {activeChallenges.map((ch) => (
              <button
                key={ch.id}
                className="challenge-mini-card"
                onClick={() => navigate('challenge-detail', ch.id)}
              >
                <span className="chip chip-lime">{ch.category}</span>
                <strong>{ch.title}</strong>
                <span className="small muted">
                  {ch.participantsCount} joined · Ends {ch.endDateIso}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="filter-strip" role="tablist" aria-label="Feed view">
        {(
          [
            { k: 'for-you', l: 'For You' },
            { k: 'following', l: 'Following' },
            { k: 'latest', l: 'Latest' },
            { k: 'topic', l: 'Topics' },
          ] as { k: FeedTab; l: string }[]
        ).map((t) => (
          <button
            key={t.k}
            role="tab"
            aria-selected={tab === t.k}
            className={`filter-tab ${tab === t.k ? 'filter-tab--active' : ''}`}
            onClick={() => setTab(t.k)}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'topic' && (
        <div className="category-pills-grid" style={{ marginBottom: 16 }}>
          <button
            className={`cat-pill ${selectedTopic === 'All' ? 'cat-pill--active' : ''}`}
            onClick={() => setSelectedTopic('All')}
          >
            All topics
          </button>
          {INTEREST_CATEGORIES.map((c) => (
            <button
              key={c}
              className={`cat-pill ${selectedTopic === c ? 'cat-pill--active' : ''}`}
              onClick={() => setSelectedTopic(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="auth-error-banner" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading latest activity…</div>
      ) : visiblePosts.length === 0 ? (
        <div className="empty-state">
          <Sparkles size={22} />
          <p style={{ fontWeight: 700, color: 'var(--ink)' }}>
            Your community is just getting started. Discover people and ideas.
          </p>
          <p className="small">
            {tab === 'following'
              ? 'Follow creators from Explore to see their updates here.'
              : 'Be the first to share a project update, photo, question, or creative experiment.'}
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-sm btn-accent" onClick={() => setComposerOpen(true)}>
              <Plus size={14} /> Create first post
            </button>
            <button className="btn btn-sm btn-outline" onClick={() => navigate('explore')}>
              Explore people &amp; topics
            </button>
          </div>
        </div>
      ) : (
        <div className="feed-list">
          {visiblePosts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              onDeleted={(id) => setPosts((prev) => prev.filter((item) => item.id !== id))}
            />
          ))}
          {hasMore && (
            <button
              className="btn btn-outline"
              style={{ alignSelf: 'center' }}
              disabled={loadingMore}
              onClick={() => loadPosts(false)}
            >
              {loadingMore ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      )}

      {composerOpen && (
        <PostComposerModal
          onClose={() => setComposerOpen(false)}
          onCreated={(created) => setPosts((prev) => [created, ...prev])}
        />
      )}
    </section>
  );
};
