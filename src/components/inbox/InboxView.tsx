import React, { useState } from 'react';
import { LogIn, Send } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Avatar } from '../common/Avatar';

export const InboxView: React.FC<{ activeConversationId?: string }> = ({
  activeConversationId,
}) => {
  const { state, isAuthenticated, isFirebaseConfigured, openAuthModal, getUserById, sendMessage } =
    useApp();
  const [selectedId, setSelectedId] = useState<string>(
    activeConversationId || state.conversations[0]?.id || ''
  );
  const [draft, setDraft] = useState('');

  if (!isAuthenticated) {
    return (
      <section className="animate-in">
        <div className="success-panel" style={{ padding: '44px 28px' }}>
          <div className="success-badge" style={{ background: 'var(--secondary-soft)' }}>
            <LogIn size={24} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Contextual Inbox</h1>
          <p className="muted" style={{ maxWidth: 440 }}>
            Sign in to exchange lightweight messages with collaborators, event organizers, and
            community members.
          </p>
          <button
            className="btn btn-accent"
            onClick={() => openAuthModal(isFirebaseConfigured ? 'login' : 'welcome')}
          >
            {isFirebaseConfigured ? 'Sign in to message' : 'See auth setup'}
          </button>
        </div>
      </section>
    );
  }

  const active =
    state.conversations.find((c) => c.id === selectedId) || state.conversations[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !draft.trim()) return;
    sendMessage(active.id, draft);
    setDraft('');
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <h1 className="page-title">Contextual Inbox</h1>
        <p className="page-subtitle">
          Lightweight threads connected directly to your projects, events, and communities — no
          endless chat clutter.
        </p>
      </div>

      <div className="inbox-layout">
        <div className="inbox-list">
          {state.conversations.map((conv) => {
            const last = conv.messages[conv.messages.length - 1];
            return (
              <button
                key={conv.id}
                className={`inbox-thread-btn ${
                  active?.id === conv.id ? 'inbox-thread-btn--active' : ''
                }`}
                onClick={() => setSelectedId(conv.id)}
              >
                <span className="chip" style={{ alignSelf: 'flex-start', fontSize: 10.5 }}>
                  {conv.contextLabel}
                </span>
                <strong style={{ fontSize: 13.5 }}>{conv.title}</strong>
                <span
                  className="small muted"
                  style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {last ? last.text : 'New conversation started'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="inbox-chat-pane">
          {active ? (
            <>
              <div className="inbox-chat-header">
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 700 }}>{active.title}</h2>
                  <div className="small muted">{active.contextLabel}</div>
                </div>
                <div className="contributor-stack">
                  {active.participantIds.map((pid) => (
                    <Avatar key={pid} user={getUserById(pid)} size={28} />
                  ))}
                </div>
              </div>

              <div className="inbox-messages">
                {active.messages.length === 0 ? (
                  <p className="small muted" style={{ textAlign: 'center', marginTop: 40 }}>
                    Send a quick note to kick off this collaboration.
                  </p>
                ) : (
                  active.messages.map((m) => {
                    const isMe = m.senderId === state.currentUserId;
                    const sender = getUserById(m.senderId);
                    return (
                      <div
                        key={m.id}
                        className={`chat-bubble ${isMe ? 'chat-bubble--me' : ''}`}
                      >
                        {!isMe && (
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              marginBottom: 2,
                              color: 'var(--ink)',
                            }}
                          >
                            {sender.name}
                          </div>
                        )}
                        <div>{m.text}</div>
                        <div
                          style={{
                            fontSize: 10.5,
                            marginTop: 4,
                            opacity: 0.7,
                          }}
                        >
                          {m.timeLabel}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form className="inbox-composer" onSubmit={handleSend}>
                <input
                  className="input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a concise update or question…"
                />
                <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
                  <Send size={15} /> Send
                </button>
              </form>
            </>
          ) : (
            <div className="empty-state" style={{ border: 0 }}>
              Select a conversation thread.
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
