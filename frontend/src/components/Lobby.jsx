import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function Lobby({ onJoinRoom }) {
  const { user, token, logout } = useContext(AuthContext);
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateRoom = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/rooms/create/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create room');
      onJoinRoom(data.code);
    } catch (err) {
      setError(err.message || 'Error generating session room.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!roomCode.trim()) return;
    
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/rooms/join/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ code: roomCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Session not found. Check code.');
      onJoinRoom(data.code);
    } catch (err) {
      setError(err.message || 'Failed to join session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lobby-card glass-container fade-in">
      <div className="lobby-header">
        <div>
          <h2>Workspace Lobby</h2>
          <div className="user-tag" style={{ marginTop: '8px' }}>
            <span className="presence-dot"></span>
            <span>{user?.username}</span>
          </div>
        </div>
        <button onClick={logout} className="logout-btn">
          Sign Out
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="lobby-actions">
        <div className="action-section">
          <h3>Create Live Session</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Generate a secure unique room code for you and your colleagues to write code and chat in real-time.
          </p>
          <button 
            type="button" 
            onClick={handleCreateRoom} 
            className="btn-glowing" 
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Start New Session'}
          </button>
        </div>

        <div className="divider">OR</div>

        <div className="action-section">
          <h3>Join Existing Room</h3>
          <form onSubmit={handleJoinRoom} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="text"
              className="input-glow"
              placeholder="Enter Room Code (e.g. A9B8D3)"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={10}
              required
              disabled={loading}
            />
            <button 
              type="submit" 
              className="btn-secondary" 
              disabled={loading || !roomCode.trim()}
            >
              {loading ? 'Connecting...' : 'Join Session'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
