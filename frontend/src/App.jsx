import React, { useState, useContext } from 'react';
import './App.css';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Auth from './components/Auth';
import Lobby from './components/Lobby';
import ChatRoom from './components/ChatRoom';

function MainApp() {
  const { user, loading } = useContext(AuthContext);
  const [activeRoom, setActiveRoom] = useState(null);

  if (loading) {
    return (
      <div className="app-wrapper">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div className="presence-dot" style={{ width: '16px', height: '16px', animation: 'pulseGlow 1.5s infinite' }}></div>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', letterSpacing: '0.05em' }}>CONNECTING...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      {!user ? (
        <Auth />
      ) : !activeRoom ? (
        <Lobby onJoinRoom={(code) => setActiveRoom(code)} />
      ) : (
        <ChatRoom roomCode={activeRoom} onLeaveRoom={() => setActiveRoom(null)} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
