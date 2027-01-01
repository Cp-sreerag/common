import React, { useState } from 'react';
import type { UserProfile } from '../../types';

interface AvatarProps {
  user?: Partial<Pick<UserProfile, 'avatarColor' | 'avatarText' | 'name' | 'photoURL'>>;
  size?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ user, size = 36 }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const label = user?.name || 'Member';
  const initials =
    user?.avatarText ||
    label
      .trim()
      .split(/\s+/)
      .map((p) => p[0] || '')
      .join('')
      .slice(0, 2)
      .toUpperCase() ||
    'CM';

  if (user?.photoURL && !imgFailed) {
    return (
      <img
        src={user.photoURL}
        alt={label}
        onError={() => setImgFailed(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid var(--border)',
        }}
      />
    );
  }

  return (
    <span
      className="avatar"
      aria-label={label}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        backgroundColor: user?.avatarColor || '#D9F36A',
      }}
    >
      {initials}
    </span>
  );
};
