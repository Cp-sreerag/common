import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import {
  formatRelativeTime,
  listModeratorReports,
  updateReportStatus,
} from '../../services/firestoreService';
import { useApp } from '../../store/AppContext';
import type { SafetyReport } from '../../types';

export const ModerationView: React.FC = () => {
  const { isModerator, showToast } = useApp();
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isModerator) return;
    listModeratorReports()
      .then(setReports)
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }, [isModerator]);

  if (!isModerator) {
    return (
      <div className="empty-state">
        <Shield size={22} />
        <p style={{ fontWeight: 700, color: 'var(--ink)' }}>Restricted area</p>
        <p className="small">Only authorized COMMON moderators can access the report queue.</p>
      </div>
    );
  }

  return (
    <section className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Moderation Queue</h1>
        <p className="page-subtitle">Review safety reports submitted by members.</p>
      </div>

      {loading ? (
        <div className="empty-state">Loading reports…</div>
      ) : reports.length === 0 ? (
        <div className="empty-state">No safety reports in the queue.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {reports.map((r) => (
            <div key={r.id} className="creator-form-card">
              <div className="feed-meta-row">
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="chip">{r.targetType}</span>
                  <span className={`chip ${r.status === 'open' ? 'chip-warning' : 'chip-positive'}`}>
                    {r.status}
                  </span>
                </div>
                <span className="small muted">{formatRelativeTime(r.createdAtMs)}</span>
              </div>
              <strong>{r.targetLabel}</strong>
              <p className="small muted">Reason: {r.reason}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['reviewed', 'dismissed', 'action_taken'] as const).map((status) => (
                  <button
                    key={status}
                    className="btn btn-sm btn-outline"
                    onClick={async () => {
                      await updateReportStatus(r.id, status);
                      setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status } : x)));
                      showToast(`Marked as ${status.replace('_', ' ')}`);
                    }}
                  >
                    Mark {status.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
