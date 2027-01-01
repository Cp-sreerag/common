import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Flag,
  Image as ImageIcon,
  MessageSquarePlus,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  formatRelativeTime,
  getOrCreateDirectConversation,
  markConversationRead,
  markMessageReadBy,
  respondToMessageRequest,
  searchUsersGlobal,
  sendMessage,
  subscribeMessages,
} from '../../services/firestoreService';
import { uploadMediaFile } from '../../services/storageService';
import { useApp } from '../../store/AppContext';
import type { MessageItem, UserProfile } from '../../types';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

export const MessagesView: React.FC<{ activeConversationId?: string }> = ({
  activeConversationId,
}) => {
  const {
    currentUser,
    conversations,
    followingIds,
    blockedUserIds,
    getCachedUser,
    ensureUsers,
    openReport,
    blockUser,
    requestConfirm,
    navigate,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'chats' | 'requests'>('chats');
  const [selectedId, setSelectedId] = useState<string>(activeConversationId || '');
  const [convSearch, setConvSearch] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [msgLimit, setMsgLimit] = useState(40);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [actingRequest, setActingRequest] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const endRef = React.useRef<HTMLDivElement | null>(null);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [peopleQuery, setPeopleQuery] = useState('');
  const [peopleResults, setPeopleResults] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (activeConversationId) setSelectedId(activeConversationId);
  }, [activeConversationId]);

  const acceptedConvs = conversations.filter((c) => {
    const otherId = c.participantIds.find((id) => id !== currentUser?.id);
    if (otherId && blockedUserIds.includes(otherId)) return false;
    return c.status === 'accepted' || (c.status === 'pending' && c.initiatorId === currentUser?.id);
  });
  const requestConvs = conversations.filter(
    (c) => c.status === 'pending' && c.initiatorId !== currentUser?.id
  );

  const list = (tab === 'requests' ? requestConvs : acceptedConvs).filter((c) => {
    if (!convSearch.trim()) return true;
    const otherId = c.participantIds.find((id) => id !== currentUser?.id) || '';
    const other = getCachedUser(otherId);
    const q = convSearch.toLowerCase();
    return (
      (other?.name || '').toLowerCase().includes(q) ||
      (other?.username || '').toLowerCase().includes(q) ||
      (other?.commonId || '').toLowerCase().includes(q) ||
      c.lastMessageText.toLowerCase().includes(q)
    );
  });

  const activeConv = conversations.find((c) => c.id === selectedId);
  const otherId = activeConv?.participantIds.find((id) => id !== currentUser?.id) || '';
  const otherUser = otherId ? getCachedUser(otherId) : undefined;
  const isBlocked = otherId ? blockedUserIds.includes(otherId) : false;
  const isIncomingRequest =
    activeConv?.status === 'pending' && activeConv.initiatorId !== currentUser?.id;
  const isOutgoingPending =
    activeConv?.status === 'pending' && activeConv.initiatorId === currentUser?.id;
  const hasSentInitialRequest =
    isOutgoingPending && (Boolean(activeConv?.requestMessageSent) || messages.length > 0);
  const isDeclined = activeConv?.status === 'declined';

  useEffect(() => {
    if (!selectedId || !currentUser) {
      setMessages([]);
      setMessagesError('');
      return;
    }
    setMessagesError('');
    markConversationRead(selectedId, currentUser.id).catch(() => undefined);
    const unsub = subscribeMessages(
      selectedId,
      msgLimit,
      (list) => {
        setMessages(list);
        // Append-only read receipts for peer messages
        list
          .filter((m) => m.senderId !== currentUser.id && !(m.readBy || []).includes(currentUser.id))
          .forEach((m) => {
            markMessageReadBy(selectedId, m.id, currentUser.id).catch(() => undefined);
          });
        window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60);
      },
      (err) => {
        setMessagesError((err as Error)?.message || 'Could not load messages (check permissions).');
      }
    );
    return () => unsub();
  }, [selectedId, msgLimit, currentUser?.id]);

  useEffect(() => {
    if (!newChatOpen) return;
    const t = window.setTimeout(async () => {
      if (!peopleQuery.trim()) {
        setPeopleResults([]);
        return;
      }
      const res = await searchUsersGlobal(peopleQuery, 12).catch(() => []);
      setPeopleResults(res.filter((u) => u.id !== currentUser?.id && !blockedUserIds.includes(u.id)));
    }, 220);
    return () => window.clearTimeout(t);
  }, [peopleQuery, newChatOpen, currentUser?.id, blockedUserIds]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !currentUser || !draft.trim() || isBlocked) return;
    setSending(true);
    try {
      await sendMessage(activeConv, currentUser, { text: draft });
      setDraft('');
    } catch (err) {
      showToast((err as Error)?.message || 'Message failed to send.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleSendImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeConv || !currentUser || isBlocked) return;
    e.target.value = '';
    try {
      setUploadPct(0);
      const path = `messages/${activeConv.id}/${currentUser.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const url = await uploadMediaFile(path, file, setUploadPct);
      await sendMessage(activeConv, currentUser, { text: '', imageUrl: url });
    } catch (err) {
      showToast((err as Error)?.message || 'Image could not be sent.', 'error');
    } finally {
      setUploadPct(null);
    }
  };

  const handleStartWith = async (user: UserProfile) => {
    if (!currentUser) return;
    try {
      const conv = await getOrCreateDirectConversation(
        currentUser,
        user.id,
        followingIds.includes(user.id),
        'Direct message'
      );
      ensureUsers([user.id]);
      setNewChatOpen(false);
      setPeopleQuery('');
      setTab('chats');
      setSelectedId(conv.id);
      navigate('messages', conv.id);
    } catch (err) {
      showToast((err as Error)?.message || 'Could not start conversation.', 'error');
    }
  };

  return (
    <section className="animate-in">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Messages</h1>
            <p className="page-subtitle">Real-time private conversations &amp; message requests.</p>
          </div>
          <button className="btn btn-accent" onClick={() => setNewChatOpen(true)}>
            <MessageSquarePlus size={16} /> New message
          </button>
        </div>
      </div>

      <div className={`inbox-layout ${selectedId ? 'inbox-layout--chat-open' : ''}`}>
        <div className="inbox-list">
          <div style={{ padding: 12, borderBottom: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn btn-sm ${tab === 'chats' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTab('chats')}
              >
                Chats ({acceptedConvs.length})
              </button>
              <button
                className={`btn btn-sm ${tab === 'requests' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setTab('requests')}
              >
                Requests ({requestConvs.length})
              </button>
            </div>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                className="input"
                style={{ height: 34, paddingLeft: 32, fontSize: 13 }}
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Search conversations…"
              />
            </div>
          </div>

          {list.length === 0 ? (
            <div className="empty-state" style={{ border: 0, padding: '32px 18px' }}>
              <p className="small" style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {tab === 'requests'
                  ? 'No message requests.'
                  : 'No conversations yet. Find someone to connect with.'}
              </p>
              {tab === 'chats' && (
                <button className="btn btn-sm btn-outline" onClick={() => setNewChatOpen(true)}>
                  Find people
                </button>
              )}
            </div>
          ) : (
            list.map((c) => {
              const peerId = c.participantIds.find((id) => id !== currentUser?.id) || '';
              const peer = getCachedUser(peerId);
              const unread = currentUser ? c.unreadBy?.[currentUser.id] || 0 : 0;
              return (
                <button
                  key={c.id}
                  className={`inbox-thread-btn ${selectedId === c.id ? 'inbox-thread-btn--active' : ''}`}
                  onClick={() => {
                    setSelectedId(c.id);
                    navigate('messages', c.id);
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar user={peer} size={36} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <strong style={{ fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {peer?.name || 'COMMON Member'}
                        </strong>
                        <span className="small muted" style={{ fontSize: 11, flexShrink: 0 }}>
                          {formatRelativeTime(c.lastMessageAtMs)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, marginTop: 2 }}>
                        <span
                          className="small muted"
                          style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                        >
                          {c.lastMessageText || 'Say hello'}
                        </span>
                        {unread > 0 && <span className="nav-badge">{unread}</span>}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="inbox-chat-pane">
          {activeConv ? (
            <>
              <div className="inbox-chat-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <button
                    className="icon-btn inbox-back-btn"
                    onClick={() => {
                      setSelectedId('');
                      navigate('messages');
                    }}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <Avatar user={otherUser} size={34} />
                  <div style={{ minWidth: 0 }}>
                    <button
                      className="author-name"
                      style={{ display: 'block', textAlign: 'left' }}
                      onClick={() => otherId && navigate('user-profile', otherId)}
                    >
                      {otherUser?.name || 'COMMON Member'}
                    </button>
                    <div className="small muted">
                      {otherUser ? `@${otherUser.username} · ${otherUser.commonId}` : ''}
                    </div>
                  </div>
                </div>

                {otherId && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="icon-btn"
                      title="Report conversation"
                      onClick={() =>
                        openReport({
                          targetType: 'message',
                          targetId: activeConv.id,
                          targetOwnerId: otherId,
                          targetLabel: `Conversation with ${otherUser?.name || 'member'}`,
                        })
                      }
                    >
                      <Flag size={16} />
                    </button>
                    <button
                      className="icon-btn"
                      title="Block user"
                      onClick={() =>
                        requestConfirm({
                          title: `Block ${otherUser?.name || 'this user'}?`,
                          message: 'Blocked users cannot message you or appear in your feed.',
                          confirmLabel: 'Block',
                          danger: true,
                          onConfirm: async () => {
                            await blockUser(otherId);
                            setSelectedId('');
                          },
                        })
                      }
                    >
                      <Ban size={16} />
                    </button>
                  </div>
                )}
              </div>

              {isIncomingRequest && currentUser && (
                <div
                  style={{
                    padding: '12px 16px',
                    background: 'var(--secondary-soft)',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    flexWrap: 'wrap',
                    fontSize: 13,
                  }}
                >
                  <span>Accept message request from {otherUser?.name || 'this member'}?</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-sm btn-accent"
                      disabled={actingRequest}
                      onClick={async () => {
                        setActingRequest(true);
                        try {
                          await respondToMessageRequest(activeConv.id, currentUser, 'accepted');
                          showToast('Message request accepted', 'success');
                        } catch (err) {
                          showToast((err as Error)?.message || 'Could not accept request.', 'error');
                        } finally {
                          setActingRequest(false);
                        }
                      }}
                    >
                      <Check size={14} /> Accept
                    </button>
                    <button
                      className="btn btn-sm btn-outline"
                      disabled={actingRequest}
                      onClick={async () => {
                        setActingRequest(true);
                        try {
                          await respondToMessageRequest(activeConv.id, currentUser, 'declined');
                          showToast('Message request declined');
                          setSelectedId('');
                        } catch (err) {
                          showToast((err as Error)?.message || 'Could not decline request.', 'error');
                        } finally {
                          setActingRequest(false);
                        }
                      }}
                    >
                      <X size={14} /> Decline
                    </button>
                  </div>
                </div>
              )}

              {isOutgoingPending && (
                <div className="status-banner status-banner--info" style={{ justifyContent: 'flex-start' }}>
                  {hasSentInitialRequest
                    ? `Message request sent — waiting for ${otherUser?.name || 'this member'} to accept before you can send more messages.`
                    : `Send one introduction message. You can chat freely once ${otherUser?.name || 'this member'} accepts.`}
                </div>
              )}

              <div className="inbox-messages">
                {messagesError && (
                  <div role="alert" className="auth-error-banner">{messagesError}</div>
                )}
                {messages.length >= msgLimit && (
                  <button
                    className="btn btn-sm btn-ghost"
                    style={{ alignSelf: 'center' }}
                    onClick={() => setMsgLimit((n) => n + 40)}
                  >
                    Load older messages
                  </button>
                )}

                {messages.length === 0 ? (
                  <p className="small muted" style={{ textAlign: 'center', marginTop: 40 }}>
                    No messages yet. Say hello!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMe = m.senderId === currentUser?.id;
                    const seenByOther =
                      isMe &&
                      otherId &&
                      (activeConv.readAtBy?.[otherId] || 0) >= m.createdAtMs;
                    return (
                      <div key={m.id} className={`chat-bubble ${isMe ? 'chat-bubble--me' : ''}`}>
                        {m.imageUrl && (
                          <img
                            src={m.imageUrl}
                            alt="Shared image"
                            style={{
                              maxWidth: 240,
                              borderRadius: 10,
                              marginBottom: m.text ? 6 : 0,
                            }}
                          />
                        )}
                        {m.text && <div>{m.text}</div>}
                        <div style={{ fontSize: 10.5, marginTop: 4, opacity: 0.72 }}>
                          {formatRelativeTime(m.createdAtMs)}
                          {isMe ? (seenByOther ? ' · Read' : ' · Sent') : ''}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {uploadPct !== null && (
                <div className="small muted" style={{ padding: '4px 16px' }}>
                  Uploading image… {uploadPct}%
                </div>
              )}

              {!isBlocked && !isIncomingRequest && !isDeclined && !hasSentInitialRequest ? (
                <form className="inbox-composer" onSubmit={handleSend}>
                  <label className="icon-btn" title="Send image" style={{ cursor: 'pointer', flexShrink: 0 }}>
                    <ImageIcon size={17} />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSendImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <input
                    className="input"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={isOutgoingPending ? 'Write your initial message request…' : 'Type a message…'}
                    maxLength={3000}
                  />
                  <button type="submit" className="btn btn-primary" disabled={sending || !draft.trim()}>
                    <Send size={15} />
                  </button>
                </form>
              ) : (
                <div className="small muted" style={{ padding: 14, textAlign: 'center', borderTop: '1px solid var(--border)' }}>
                  {isBlocked
                    ? 'You have blocked this user.'
                    : isDeclined
                    ? 'This message request was declined.'
                    : hasSentInitialRequest
                    ? 'Initial message request sent. You can send more messages once accepted.'
                    : 'Accept the request above to reply.'}
                </div>
              )}
            </>
          ) : (
            <div className="empty-state" style={{ border: 0 }}>
              <p style={{ fontWeight: 600, color: 'var(--ink)' }}>Select a conversation</p>
              <p className="small">Or start a new chat using someone’s name, username, or COMMON ID.</p>
            </div>
          )}
        </div>
      </div>

      {newChatOpen && (
        <Modal title="New message" onClose={() => setNewChatOpen(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              className="input"
              autoFocus
              value={peopleQuery}
              onChange={(e) => setPeopleQuery(e.target.value)}
              placeholder="Search name, @username, or CMN-XXXXXX…"
            />
            {peopleResults.length === 0 ? (
              <p className="small muted">
                {peopleQuery.trim()
                  ? 'No matching members found.'
                  : 'Type a name, username, or unique COMMON ID to find someone.'}
              </p>
            ) : (
              peopleResults.map((u) => (
                <button
                  key={u.id}
                  className="resource-row"
                  style={{ width: '100%', textAlign: 'left', alignItems: 'center' }}
                  onClick={() => handleStartWith(u)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar user={u} size={36} />
                    <div>
                      <div className="author-name">{u.name}</div>
                      <div className="small muted">
                        @{u.username} · {u.commonId}
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </Modal>
      )}
    </section>
  );
};
