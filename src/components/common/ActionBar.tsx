import React from 'react';
import { Bookmark, Heart, MessageCircle, Share2 } from 'lucide-react';
import type { FeedItem } from '../../types';
import { useApp } from '../../store/AppContext';

interface ActionBarProps {
  item: FeedItem;
  commentCount: number;
  onComment: () => void;
  extraRight?: React.ReactNode;
}

export const ActionBar: React.FC<ActionBarProps> = ({ item, commentCount, onComment, extraRight }) => {
  const { state, toggleLike, toggleSave, openShare } = useApp();
  const liked = state.likedIds.includes(item.id);
  const saved = state.savedIds.includes(item.id);

  const shareTitle = item.title;
  const shareSub =
    item.type === 'experience'
      ? `${item.dateLabel} · ${item.city}`
      : item.type === 'project'
      ? `Open collaboration · ${item.category}`
      : item.type === 'discussion'
      ? `Discussion · ${item.category}`
      : `Showcase · ${item.category}`;

  return (
    <div className="action-bar">
      <div className="action-group">
        <button
          className={`action-btn ${liked ? 'action-btn--active' : ''}`}
          onClick={() => toggleLike(item.id, item.type)}
          aria-pressed={liked}
          aria-label="Appreciate"
        >
          <Heart
            size={15}
            fill={liked ? 'currentColor' : 'none'}
            className={liked ? 'animate-heart' : ''}
          />
          <span>{item.likes}</span>
        </button>

        <button className="action-btn" onClick={onComment} aria-label="Open responses">
          <MessageCircle size={15} />
          <span>{commentCount}</span>
        </button>

        <button
          className={`action-btn ${saved ? 'action-btn--saved' : ''}`}
          onClick={() => toggleSave(item.id)}
          aria-pressed={saved}
          aria-label="Save item"
        >
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
          <span>{saved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          className="action-btn"
          onClick={() =>
            openShare({
              title: shareTitle,
              subtitle: shareSub,
              hash: '#/',
            })
          }
          aria-label="Share"
        >
          <Share2 size={15} />
        </button>
      </div>

      {extraRight && <div className="action-group">{extraRight}</div>}
    </div>
  );
};
