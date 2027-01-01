import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Modal } from './Modal';

const REASONS = [
  'Spam or misleading promotion',
  'Harassment or disrespectful conduct',
  'Impersonation or stolen creative work',
  'Unsafe or inappropriate content',
  'Other community guideline concern',
];

export const ReportModal: React.FC = () => {
  const { reportTarget, openReport, submitReport, blockUser, showToast } = useApp();
  const [reason, setReason] = useState(REASONS[0]);
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!reportTarget) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submitReport(reportTarget, reason);
      if (alsoBlock && reportTarget.targetOwnerId) {
        await blockUser(reportTarget.targetOwnerId);
      }
      openReport(null);
    } catch {
      showToast('Could not submit report. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Report content or safety concern"
      onClose={() => openReport(null)}
      footer={
        <>
          <button className="btn btn-outline" onClick={() => openReport(null)} disabled={busy}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={busy}>
            {busy ? 'Submitting…' : 'Submit report'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: 'var(--r-md)',
            background: 'var(--warning-bg)',
            color: 'var(--warning)',
            fontSize: 13,
          }}
        >
          <ShieldAlert size={16} style={{ flexShrink: 0 }} />
          <span>Reports are reviewed confidentially by authorized moderators.</span>
        </div>

        <div className="field">
          <span className="field-label">Reporting: {reportTarget.targetLabel}</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            {REASONS.map((r) => (
              <label
                key={r}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 'var(--r-sm)',
                  border: `1px solid ${reason === r ? 'var(--ink)' : 'var(--border)'}`,
                  cursor: 'pointer',
                  fontSize: 13.5,
                }}
              >
                <input
                  type="radio"
                  name="report-reason"
                  checked={reason === r}
                  onChange={() => setReason(r)}
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </div>

        {reportTarget.targetOwnerId && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13.5,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={alsoBlock}
              onChange={(e) => setAlsoBlock(e.target.checked)}
            />
            <span>Also block this person from messaging or appearing in my feed</span>
          </label>
        )}
      </form>
    </Modal>
  );
};
