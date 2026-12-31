import React from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { Showcase } from '../../types';
import { ActionBar } from '../common/ActionBar';
import { Avatar } from '../common/Avatar';
import { MediaFrame } from '../common/MediaFrame';

export const ShowcaseItem: React.FC<{ item: Showcase }> = ({ item }) => {
  const { getUserById, navigate, openDetail, startConversationWith } = useApp();
  const creator = getUserById(item.creatorId);

  return (
    <article className="showcase-item animate-in">
      <div className="feed-meta-row">
        <button
          className="author-inline"
          onClick={() => navigate('user-profile', { id: creator.id })}
        >
          <Avatar user={creator} size={32} />
          <div>
            <div className="author-name">{creator.name}</div>
            <div className="author-meta">
              {item.city} · {item.createdAt}
            </div>
          </div>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="type-label">
            <span className="type-dot type-dot--showcase" />
            Showcase
          </span>
          <span className="chip">{item.category}</span>
        </div>
      </div>

      <div className="showcase-media-wrap" onClick={() => openDetail(item)}>
        <MediaFrame src={item.mediaImage} alt={item.title} className="showcase-media" />
        <span className="showcase-media-tag">
          <Sparkles size={12} /> {item.mediaType}
        </span>
        {item.openForCollaboration && (
          <span className="showcase-collab-tag">Open to collaborate</span>
        )}
      </div>

      <div className="showcase-caption-head">
        <button className="showcase-title" onClick={() => openDetail(item)}>
          {item.title}
        </button>
      </div>

      <p className="showcase-desc">{item.description}</p>

      <ActionBar
        item={item}
        commentCount={item.comments.length}
        onComment={() => openDetail(item)}
        extraRight={
          item.openForCollaboration && (
            <button
              className="btn btn-sm btn-outline"
              onClick={() => {
                const id = startConversationWith(
                  creator.id,
                  `Collab inquiry · ${item.title}`
                );
                if (id) navigate('inbox', { id });
              }}
            >
              Collaborate
            </button>
          )
        }
      />
    </article>
  );
};
