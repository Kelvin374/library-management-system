import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { mergeList } = useReadingList();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please check your credentials.');
      }

      // Store JWT token and user profile
      const token = data.access_token || data.token;
      if (token) {
        localStorage.setItem('token', token);
      }
      if (data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      // Stretch: Merge guest's localStorage reading list into their account on login
      try {
        const userKey = `reading_list_user_${data.user?.id || data.user?.email || 'account'}`;
        const guestReadingList = JSON.parse(localStorage.getItem('library_reading_list') || '[]');
        const userReadingList = JSON.parse(localStorage.getItem(userKey) || '[]');

        const combinedMap = new Map();
        userReadingList.forEach((b) => {
          if (b && b.id) combinedMap.set(b.id, b);
        });
        guestReadingList.forEach((b) => {
          if (b && b.id) combinedMap.set(b.id, b);
        });

        const merged = Array.from(combinedMap.values());
        localStorage.setItem(userKey, JSON.stringify(merged));
        localStorage.setItem('library_reading_list', JSON.stringify(merged));
        mergeList(merged);
      } catch (mergeError) {
        console.warn('Could not merge guest reading list:', mergeError);
      }

      // Redirect to intended route or homepage
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to manage your reading list and book study spaces.</p>
        </div>

        {error && (
          <div className="error-banner auth-error" role="alert">
            <span className="error-icon" aria-hidden="true">⚠️</span>
            <div className="error-content">
              <p>{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Don't have an account?{' '}
            <Link to="/register" className="auth-link">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
