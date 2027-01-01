import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useApp } from '../../store/AppContext';

interface MediaFrameProps {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export const MediaFrame: React.FC<MediaFrameProps> = ({ src, alt, className, onClick }) => {
  const { lowBandwidthMode } = useApp();
  const [reveal, setReveal] = useState(false);
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`low-bw-frame ${className || ''}`} aria-label={alt}>
        <ImageOff size={18} />
        <span style={{ fontWeight: 600, color: 'var(--ink-soft)' }}>{alt}</span>
        <span>Image preview unavailable</span>
      </div>
    );
  }

  if (lowBandwidthMode && !reveal) {
    return (
      <div
        className={`low-bw-frame ${className || ''}`}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          setReveal(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setReveal(true);
          }
        }}
      >
        <ImageOff size={18} />
        <span>Image paused (Low-bandwidth mode)</span>
        <span style={{ fontWeight: 600, color: 'var(--ink)' }}>Tap to load</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onClick={onClick}
      onError={() => setFailed(true)}
    />
  );
};
