import React from 'react';
import { Modal } from './Modal';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const ConfirmModal: React.FC<{
  options: ConfirmOptions | null;
  onClose: () => void;
}> = ({ options, onClose }) => {
  const [busy, setBusy] = React.useState(false);
  if (!options) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await options.onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={options.title}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            className={`btn ${options.danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? 'Please wait…' : options.confirmLabel}
          </button>
        </>
      }
    >
      <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-soft)' }}>{options.message}</p>
    </Modal>
  );
};
