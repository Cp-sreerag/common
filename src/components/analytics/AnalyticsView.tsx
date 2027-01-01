import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import {
  fetchCreatorAnalyticsEvents,
  fetchPostsPage,
  listChallenges,
  listCommunities,
  listEvents,
} from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { AnalyticsEvent, Challenge, Community, EventItem, PostItem } from '../../types';

export const AnalyticsView: React.FC = () => {
  const { currentUser } = useApp();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [myPosts, setMyPosts] = useState<PostItem[]>([]);
  const [myCommunities, setMyCommunities] = useState<Community[]>([]);
  const [myChallenges, setMyChallenges] = useState<Challenge[]>([]);
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    Promise.all([
      fetchCreatorAnalyticsEvents(currentUser.id, days).catch(() => []),
      fetchPostsPage({ authorId: currentUser.id, pageSize: 30 }).then((r) => r.items).catch(() => []),
      listCommunities(40).then((list) => list.filter((c) => c.adminId === currentUser.id)).catch(() => []),
      listChallenges(40).then((list) => list.filter((c) => c.organizerId === currentUser.id)).catch(() => []),
      listEvents(40).then((list) => list.filter((e) => e.organizerId === currentUser.id)).catch(() => []),
    ])
      .then(([ev, posts, comms, ch, evs]) => {
        setEvents(ev);
        setMyPosts(posts);
        setMyCommunities(comms);
        setMyChallenges(ch);
        setMyEvents(evs);
      })
      .finally(() => setLoading(false));
  }, [currentUser?.id, days]);

  const metrics = useMemo(() => {
    const profileViews = events.filter((e) => e.kind === 'profile_view');
    const postViews = events.filter((e) => e.kind === 'post_view');
    const uniqueProfileViewers = new Set(profileViews.map((e) => e.actorId)).size;
    const uniquePostViewers = new Set(postViews.map((e) => e.actorId)).size;
    const likes = events.filter((e) => e.kind === 'post_like').length;
    const comments = events.filter((e) => e.kind === 'post_comment').length;
    const saves = events.filter((e) => e.kind === 'post_save').length;
    const shares = events.filter((e) => e.kind === 'post_share').length;
    const newFollows = events.filter((e) => e.kind === 'follow').length;

    // Simple daily bucket series for SVG bar chart (genuine recorded events only)
    const buckets: { label: string; count: number }[] = [];
    const now = Date.now();
    const stepDays = days === 7 ? 1 : days === 30 ? 3 : 9;
    const numBuckets = Math.ceil(days / stepDays);
    for (let i = numBuckets - 1; i >= 0; i--) {
      const start = now - (i + 1) * stepDays * 86400000;
      const end = now - i * stepDays * 86400000;
      const count = events.filter((e) => e.createdAtMs >= start && e.createdAtMs < end).length;
      const label = new Date(end).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      buckets.push({ label, count });
    }
    const maxCount = Math.max(1, ...buckets.map((b) => b.count));

    return {
      totalProfileViews: profileViews.length,
      uniqueProfileViewers,
      totalPostViews: postViews.length,
      uniquePostViewers,
      likes,
      comments,
      saves,
      shares,
      newFollows,
      buckets,
      maxCount,
    };
  }, [events, days]);

  const hasAnyActivity =
    events.length > 0 ||
    myPosts.length > 0 ||
    myCommunities.length > 0 ||
    myChallenges.length > 0 ||
    myEvents.length > 0;

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Creator Analytics</h1>
            <p className="page-subtitle">
              Real activity metrics recorded strictly from authenticated interactions — zero estimates or simulated numbers.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                className={`btn btn-sm ${days === d ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setDays(d)}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">Calculating real analytics…</div>
      ) : !hasAnyActivity ? (
        <div className="empty-state">
          <BarChart3 size={22} />
          <p style={{ fontWeight: 700, color: 'var(--ink)' }}>
            Your analytics will appear as people interact with your content.
          </p>
          <p className="small">Publish a post, project, community, or challenge to start tracking genuine engagement.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="grid-3">
            <div className="stat-tile">
              <span className="small muted">Profile views (unique / total)</span>
              <strong>{metrics.uniqueProfileViewers} / {metrics.totalProfileViews}</strong>
            </div>
            <div className="stat-tile">
              <span className="small muted">Post views (unique / total)</span>
              <strong>{metrics.uniquePostViewers} / {metrics.totalPostViews}</strong>
            </div>
            <div className="stat-tile">
              <span className="small muted">Followers (new in {days}d / total)</span>
              <strong>+{metrics.newFollows} / {currentUser?.followerCount || 0}</strong>
            </div>
            <div className="stat-tile">
              <span className="small muted">Likes ({days}d)</span>
              <strong>{metrics.likes}</strong>
            </div>
            <div className="stat-tile">
              <span className="small muted">Comments ({days}d)</span>
              <strong>{metrics.comments}</strong>
            </div>
            <div className="stat-tile">
              <span className="small muted">Saves &amp; Shares ({days}d)</span>
              <strong>{metrics.saves} / {metrics.shares}</strong>
            </div>
          </div>

          <div className="creator-form-card">
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Engagement trend (Last {days} days)</h2>
            <svg viewBox="0 0 600 180" style={{ width: '100%', height: 180 }} role="img" aria-label="Engagement bar chart">
              {metrics.buckets.map((b, i) => {
                const bw = 540 / Math.max(1, metrics.buckets.length);
                const h = Math.round((b.count / metrics.maxCount) * 120);
                const x = 30 + i * bw + 4;
                const y = 140 - h;
                return (
                  <g key={b.label}>
                    <rect
                      x={x}
                      y={y}
                      width={Math.max(8, bw - 8)}
                      height={Math.max(2, h)}
                      rx="4"
                      fill={b.count > 0 ? '#D9F36A' : 'var(--border)'}
                    />
                    <text
                      x={x + Math.max(8, bw - 8) / 2}
                      y="162"
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--muted)"
                    >
                      {b.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {myPosts.length > 0 && (
            <div className="creator-form-card">
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Individual post performance</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myPosts.map((p) => (
                  <div key={p.id} className="resource-row" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                      <strong style={{ fontSize: 14 }}>{p.title || p.caption.slice(0, 60)}</strong>
                      <div className="small muted">{p.topic}</div>
                    </div>
                    <div className="small muted" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      <span>Views: <strong>{p.viewsCount}</strong></span>
                      <span>Likes: <strong>{p.likesCount}</strong></span>
                      <span>Comments: <strong>{p.commentsCount}</strong></span>
                      <span>Saves: <strong>{p.savesCount}</strong></span>
                      <span>Shares: <strong>{p.sharesCount}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(myCommunities.length > 0 || myChallenges.length > 0 || myEvents.length > 0) && (
            <div className="grid-3">
              <div className="stat-tile">
                <span className="small muted">Communities organized</span>
                <strong>{myCommunities.length}</strong>
                <span className="small muted">
                  {myCommunities.reduce((s, c) => s + c.memberCount, 0)} total members
                </span>
              </div>
              <div className="stat-tile">
                <span className="small muted">Challenges organized</span>
                <strong>{myChallenges.length}</strong>
                <span className="small muted">
                  {myChallenges.reduce((s, c) => s + c.submissionsCount, 0)} submissions
                </span>
              </div>
              <div className="stat-tile">
                <span className="small muted">Events organized</span>
                <strong>{myEvents.length}</strong>
                <span className="small muted">
                  {myEvents.reduce((s, e) => s + e.participantCount, 0)} registrations
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
