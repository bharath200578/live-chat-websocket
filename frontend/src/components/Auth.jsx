import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, signup } = useContext(AuthContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isLogin && !email.trim().toLowerCase().endsWith('@gmail.com')) {
      setError('A valid Gmail address (@gmail.com) is required.');
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        await login(username, password);
      } else {
        await signup(username, password, email);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card glass-container fade-in">
      <div className="auth-header">
        <h1>{isLogin ? 'Welcome Back' : 'Get Started'}</h1>
        <p>{isLogin ? 'Enter your details to access your room' : 'Create an account to join live sessions'}</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            className="input-glow"
            placeholder="e.g. developer_ninja"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
          />
        </div>

        {!isLogin && (
          <div className="form-group">
            <label htmlFor="email">Gmail Address</label>
            <input
              id="email"
              type="email"
              className="input-glow"
              placeholder="e.g. dev@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input-glow"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>

        <button type="submit" className="btn-glowing" style={{ marginTop: '12px' }} disabled={loading}>
          {loading ? 'Authenticating...' : isLogin ? 'Sign In' : 'Create Account'}
        </button>
      </form>

      <div className="auth-toggle">
        {isLogin ? "Don't have an account?" : "Already have an account?"}
        <span
          className="auth-toggle-link"
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
          }}
        >
          {isLogin ? 'Sign Up' : 'Log In'}
        </span>
      </div>
    </div>
  );
}
