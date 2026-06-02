import React, { useState, useEffect, useRef, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const WS_URL = import.meta.env.VITE_WS_URL || (API_URL.startsWith('https') ? API_URL.replace('https', 'wss') : API_URL.replace('http', 'ws'));

export default function ChatRoom({ roomCode, onLeaveRoom }) {
  const { user, token } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isCodeMode, setIsCodeMode] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connError, setConnError] = useState('');

  const socketRef = useRef(null);
  const scrollRef = useRef(null);

  // Languages list for Code Snippet Mode
  const LANGUAGES = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'python', label: 'Python' },
    { value: 'html', label: 'HTML' },
    { value: 'css', label: 'CSS' },
    { value: 'cpp', label: 'C++' },
    { value: 'rust', label: 'Rust' },
    { value: 'sql', label: 'SQL' },
    { value: 'json', label: 'JSON' }
  ];

  // 1. Fetch historical messages of this room
  useEffect(() => {
    fetch(`${API_URL}/api/rooms/${roomCode}/messages/`, {
      headers: {
        'Authorization': `Token ${token}`
      }
    })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Failed to load message history.');
      })
      .then(data => {
        setMessages(data);
        scrollToBottom();
      })
      .catch(err => setConnError(err.message));
  }, [roomCode, token]);

  // 2. Setup WebSocket connection
  useEffect(() => {
    const wsUrl = `${WS_URL}/ws/chat/${roomCode}/?token=${token}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setConnError('');
    };

    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type === 'message') {
        setMessages((prev) => [...prev, payload.data]);
        scrollToBottom();
      } else if (payload.type === 'presence') {
        setMembers(payload.users);
      }
    };

    ws.onerror = () => {
      setConnError('WebSocket connection error.');
    };

    ws.onclose = (event) => {
      setConnected(false);
      if (event.code === 4001) {
        setConnError('Authentication failed.');
      } else if (event.code === 4004) {
        setConnError('Session room not found.');
      } else {
        setConnError('Session disconnected.');
      }
    };

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [roomCode, token]);

  // Helper to scroll to bottom of chat
  const scrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 50);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || !connected) return;

    const data = {
      message: inputValue,
      is_code: isCodeMode,
      code_language: isCodeMode ? codeLanguage : ''
    };

    socketRef.current.send(jsonStr(data));
    setInputValue('');
    // Auto-disable code snippet mode after sending a snippet
    if (isCodeMode) {
      setIsCodeMode(false);
    }
  };

  const jsonStr = (obj) => {
    return JSON.stringify(obj);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="chat-container glass-container fade-in" style={{ width: '90%', height: '85%' }}>
      {/* 1. Sidebar - Online Members */}
      <div className="members-sidebar">
        <div className="sidebar-header">
          <h3>Online Members ({members.length})</h3>
        </div>
        <div className="members-list">
          {members.map((username, idx) => (
            <div key={idx} className="member-item">
              <span className="presence-dot"></span>
              <span style={{ fontWeight: username === user?.username ? '600' : '400' }}>
                {username} {username === user?.username ? '(You)' : ''}
              </span>
            </div>
          ))}
        </div>
        <div style={{ padding: '24px', borderTop: '1px solid var(--glass-border)' }}>
          <button onClick={onLeaveRoom} className="btn-secondary" style={{ padding: '10px' }}>
            Leave Room
          </button>
        </div>
      </div>

      {/* 2. Chat Window */}
      <div className="chat-window">
        {/* Header */}
        <div className="chat-header">
          <div className="room-info">
            <h2>Room Session</h2>
            <span className="room-badge">{roomCode}</span>
          </div>
          <div className="chat-actions">
            <button onClick={copyRoomCode} className="copy-btn">
              {copied ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  Copy Code
                </>
              )}
            </button>
          </div>
        </div>

        {/* Connection Error Banner */}
        {connError && (
          <div style={{ background: 'rgba(239, 68, 68, 0.15)', padding: '10px 32px', color: '#fca5a5', borderBottom: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '0.9rem' }}>
            {connError}. Real-time features may be unavailable.
          </div>
        )}

        {/* Message History Scroller */}
        <div className="messages-scroller" ref={scrollRef}>
          {messages.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', gap: '8px' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <p style={{ fontSize: '0.95rem' }}>No messages yet. Send a greeting or drop some code!</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender === user?.username;
              return (
                <div key={msg.id} className={`message-wrapper ${isMe ? 'outgoing' : 'incoming'}`}>
                  <div className="message-meta">
                    <span style={{ fontWeight: '500' }}>{msg.sender}</span>
                    <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="message-bubble">
                    {msg.is_code ? (
                      <div className="code-wrapper">
                        <div className="code-header">
                          <span>{msg.code_language.toUpperCase()}</span>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>SNIPPET</span>
                        </div>
                        <div className="code-body">{msg.content}</div>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Message Input Area */}
        <div className="input-area">
          {/* Code Mode Controls */}
          {isCodeMode && (
            <div className="code-mode-controls">
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Code Snippet Settings:</span>
              <select 
                className="lang-select" 
                value={codeLanguage} 
                onChange={(e) => setCodeLanguage(e.target.value)}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>{lang.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="input-container">
            <button 
              type="button" 
              className={`copy-btn ${isCodeMode ? 'active' : ''}`}
              onClick={() => setIsCodeMode(!isCodeMode)}
              style={{ height: '48px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', border: isCodeMode ? '1px solid var(--success)' : '1px solid var(--border-color)', color: isCodeMode ? 'var(--success)' : 'var(--text-primary)' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
              <span>{isCodeMode ? 'Code Snippet: ON' : 'Send Code'}</span>
            </button>

            <div className="input-wrapper">
              <textarea
                className="chat-input"
                placeholder={isCodeMode ? "Paste or write your code block here..." : "Type a message..."}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
              />
            </div>

            <button 
              type="button" 
              onClick={() => handleSend()} 
              className="send-btn"
              disabled={!inputValue.trim() || !connected}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
