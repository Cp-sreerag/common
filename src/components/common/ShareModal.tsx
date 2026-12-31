import React, { useState } from 'react';
import { Check, Copy, Link2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Modal } from './Modal';

export const ShareModal: React.FC = () => {
  const { shareTarget, openShare, showToast } = useApp();
  const [copied, setCopied] = useState(false);

  if (!shareTarget) return null;

  const fullUrl = `${window.location.origin}${window.location.pathname}${shareTarget.hash}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      showToast('Shareable link copied');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Copy ready from the field below');
    }
  };

  return (
    <Modal title="Share public page" onClose={() => openShare(null)}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            padding: 16,
            borderRadius: 'var(--r-md)',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
          }}
        >
          <div className="type-label" style={{ marginBottom: 4 }}>
            <Link2 size={12} /> COMMON public link
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
            {shareTarget.title}
          </div>
          <div className="small muted" style={{ marginTop: 2 }}>
            {shareTarget.subtitle}
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="share-url-field">
            Link
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input id="share-url-field" className="input" value={fullUrl} readOnly />
            <button className="btn btn-primary" onClick={handleCopy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <span className="field-hint">
            Uses hash routing so shared links refresh reliably on GitHub Pages subpaths.
          </span>
        </div>
      </div>
    </Modal>
  );
};
