import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, Smartphone } from 'lucide-react';
import { formatInr } from '../../data/constants';
import { useApp } from '../../store/AppContext';
import { Modal } from './Modal';

export const UpiSheet: React.FC = () => {
  const { paymentExperience, openPayment, registerForExperience } = useApp();
  const [app, setApp] = useState<'GPay' | 'PhonePe' | 'BHIM UPI'>('GPay');
  const [upiId, setUpiId] = useState('ananya@okicici');
  const [processing, setProcessing] = useState(false);

  if (!paymentExperience) return null;

  const handleConfirm = () => {
    setProcessing(true);
    window.setTimeout(() => {
      registerForExperience(paymentExperience.id, true);
      setProcessing(false);
    }, 650);
  };

  return (
    <Modal
      title="Confirm seat & UPI preview"
      onClose={() => {
        setProcessing(false);
        openPayment(null);
      }}
      footer={
        <>
          <button className="btn btn-outline" onClick={() => openPayment(null)} disabled={processing}>
            Cancel
          </button>
          <button className="btn btn-accent" onClick={handleConfirm} disabled={processing}>
            <CheckCircle2 size={16} />
            {processing ? 'Confirming…' : `Simulate UPI ${formatInr(paymentExperience.priceInr)}`}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 12,
            borderRadius: 'var(--r-md)',
            background: 'var(--warning-bg)',
            color: 'var(--warning)',
            fontSize: 12.5,
            fontWeight: 500,
          }}
        >
          <ShieldAlert size={16} style={{ flexShrink: 0 }} />
          <span>
            Prototype simulation only — no real money is charged and no payment gateway is connected.
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            padding: 16,
            borderRadius: 'var(--r-md)',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
          }}
        >
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15.5 }}>
              {paymentExperience.title}
            </div>
            <div className="small muted">
              {paymentExperience.dateLabel} · {paymentExperience.timeLabel}
            </div>
            <div className="small muted">{paymentExperience.venue}</div>
          </div>
          <span className="chip chip-lime" style={{ fontSize: 13 }}>
            {formatInr(paymentExperience.priceInr)}
          </span>
        </div>

        <div className="upi-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13.5 }}>
            <Smartphone size={16} /> Select UPI placeholder method
          </div>
          <div className="upi-app-row">
            {(['GPay', 'PhonePe', 'BHIM UPI'] as const).map((name) => (
              <button
                key={name}
                className={`upi-app-btn ${app === name ? 'upi-app-btn--active' : ''}`}
                onClick={() => setApp(name)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="field">
            <label className="field-label" htmlFor="upi-id-demo">
              Demo UPI handle ({app})
            </label>
            <input
              id="upi-id-demo"
              className="input"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="name@upi"
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};
