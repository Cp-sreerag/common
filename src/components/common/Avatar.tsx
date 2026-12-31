import React from 'react';
import type { UserProfile } from '../../types';

interface AvatarProps {
  user: Pick<UserProfile, 'avatarColor' | 'avatarText' | 'name'>;
  size?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ user, size = 36 }) => (
  <span
    className="avatar"
    aria-label={user.name}
    style={{
      width: size,
      height: size,
      fontSize: Math.max(10, Math.round(size * 0.36)),
      backgroundColor: user.avatarColor,
    }}
  >
    {user.avatarText}
  </span>
);
