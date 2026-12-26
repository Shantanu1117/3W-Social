import { useEffect, useRef, useState } from 'react';
import { ImagePlus, MessageCircle, Plus, Send, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { UserAvatar } from '../components/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { extractApiError } from '../services/api';
import {
  createConversationRequest,
  fetchConversationsRequest,
  fetchMessagesRequest,
  searchUsersRequest,
  sendMessageRequest
} from '../services/socialService';
import { formatRelativeTime } from '../utils/formatters';

export const MessagesPage = () => {
  const { user, patchUser, refreshUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const messagesEndRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [sending, setSending] = useState(false);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [people, setPeople] = useState([]);

  const loadConversations = async (selectId = null) => {
    try {
      const data = await fetchConversationsRequest();
      const list = data.conversations || [];
      setConversations(list);
      const totalUnread = list.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      patchUser({ unreadMessages: totalUnread });
      if (selectId) {
        const match = list.find((c) => c.id === selectId);
        if (match) setActiveConv(match);
      } else if (!activeConv && list.length > 0) {
        setActiveConv(list[0]);
      }
    } catch {
      return;
    }
  };

  useEffect(() => {
    const startUserId = location.state?.recipientId;
    if (startUserId) {
      createConversationRequest(startUserId)
        .then((res) => loadConversations(res.conversation.id))
        .catch((err) => showToast(extractApiError(err, 'Could not start chat.'), 'error'));
    } else {
      loadConversations();
    }
  }, [location.state?.recipientId]);

  useEffect(() => {
    if (!activeConv) return;
    fetchMessagesRequest(activeConv.id)
      .then((res) => {
        setMessages(res.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConv.id ? { ...c, unreadCount: 0 } : c))
        );
        refreshUser();
      })
      .catch(() => {});
  }, [activeConv?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    if (!newChatOpen) return;
    searchUsersRequest(userSearch)
      .then((res) => setPeople((res.users || []).filter((p) => p.id !== user.id)))
      .catch(() => {});
  }, [newChatOpen, userSearch, user.id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeConv || (!text.trim() && !imageFile)) return;
    setSending(true);
    try {
      const res = await sendMessageRequest(activeConv.id, { text, file: imageFile });
      setMessages((prev) => [...prev, res.message]);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, lastMessageText: text.trim() || 'Sent an image', lastMessageAt: new Date().toISOString() }
            : c
        )
      );
      setText('');
      setImageFile(null);
    } catch (err) {
      showToast(extractApiError(err, 'Could not send message.'), 'error');
    } finally {
      setSending(false);
    }
  };

  const handleStartChat = async (recipientId) => {
    try {
      const res = await createConversationRequest(recipientId);
      setNewChatOpen(false);
      await loadConversations(res.conversation.id);
    } catch (err) {
      showToast(extractApiError(err, 'Could not start conversation.'), 'error');
    }
  };

  return (
    <MainLayout showRightSidebar={false}>
      <section className="card messages-shell">
        <aside className="conv-list-pane">
          <div className="conv-list-head">
            <h1 style={{ fontSize: '1.05rem', fontWeight: 800 }}>Messages</h1>
            <button
              type="button"
              className="btn btn-soft btn-icon"
              onClick={() => setNewChatOpen(true)}
              aria-label="New message"
              title="New message"
            >
              <Plus size={18} />
            </button>
          </div>

          <div className="conv-list-scroll">
            {conversations.length === 0 ? (
              <div style={{ padding: '24px 16px', fontSize: '0.84rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                No conversations yet. Click + to message someone.
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  className={`conv-item ${activeConv?.id === conv.id ? 'active' : ''}`}
                  onClick={() => setActiveConv(conv)}
                >
                  <UserAvatar
                    username={conv.participant?.displayName || conv.participant?.username || 'User'}
                    src={conv.participant?.avatar || ''}
                    size="sm"
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.87rem' }}>
                        {conv.participant?.displayName || conv.participant?.username}
                      </strong>
                      {conv.unreadCount > 0 && (
                        <span className="left-nav-badge" style={{ height: '18px', minWidth: '18px', fontSize: '0.66rem' }}>
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="conv-preview">{conv.lastMessageText || 'Start chatting...'}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        <div className="chat-pane">
          {!activeConv ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', color: 'var(--text-muted)', padding: '32px' }}>
              <MessageCircle size={36} color="var(--accent-primary)" />
              <p>Select a conversation or start a new chat.</p>
            </div>
          ) : (
            <>
              <div className="chat-head">
                <UserAvatar
                  username={activeConv.participant?.displayName || activeConv.participant?.username}
                  src={activeConv.participant?.avatar}
                  size="sm"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                    {activeConv.participant?.displayName || activeConv.participant?.username}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    @{activeConv.participant?.username}
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {messages.map((msg) => (
                  <div key={msg.id} className={`chat-bubble ${msg.senderId === user.id ? 'mine' : ''}`}>
                    {msg.mediaUrl && <img src={msg.mediaUrl} alt="Sent attachment" />}
                    {msg.text && <div>{msg.text}</div>}
                    <span className="chat-time">{formatRelativeTime(msg.createdAt)}</span>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <form className="chat-compose" onSubmit={handleSend}>
                <label className="btn btn-ghost btn-icon" style={{ cursor: 'pointer' }} title="Attach image">
                  <ImagePlus size={18} />
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
                {imageFile && (
                  <span className="badge badge-accent" style={{ gap: '4px' }}>
                    Image ready
                    <button type="button" onClick={() => setImageFile(null)}>
                      <X size={12} />
                    </button>
                  </span>
                )}
                <input
                  className="comment-input"
                  placeholder="Write a message..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={sending || (!text.trim() && !imageFile)}
                >
                  {sending ? <span className="spinner" /> : <Send size={14} />}
                </button>
              </form>
            </>
          )}
        </div>
      </section>

      {newChatOpen && (
        <div className="modal-backdrop" onClick={() => setNewChatOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Message</h2>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setNewChatOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <input
              className="input"
              placeholder="Search people by name or username..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto' }}>
              {people.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  className="search-dropdown-item"
                  onClick={() => handleStartChat(person.id)}
                >
                  <UserAvatar username={person.displayName || person.username} src={person.avatar} size="sm" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{person.displayName || person.username}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>@{person.username}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  );
};
