import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const userJson = localStorage.getItem('user');
  let user = null;
  if (userJson) {
    try {
      user = JSON.parse(userJson);
    } catch {
      user = null;
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="header-content">
        <Link to="/" className="brand-link">
          <span className="brand-icon" aria-hidden="true">📚</span>
          <span className="brand-title">Library Catalog</span>
        </Link>

        <nav className="header-nav" aria-label="Main Navigation">
          <Link to="/" className="nav-link">
            Catalog
          </Link>

          <Link to="/reading-list" className="nav-link reading-list-link">
            <span>Reading List</span>
            <span className="reading-list-badge" aria-label={`${count} books in reading list`}>
              {count}
            </span>
          </Link>

          <Link to="/space-booking" className="nav-link">
            Book a Space
          </Link>

          {token ? (
            <div className="nav-auth-group">
              <span className="user-greeting" title={user?.email || 'Logged in user'}>
                👤 {user?.name || user?.email || 'Member'}
              </span>
              <button
                type="button"
                className="logout-btn"
                onClick={handleLogout}
              >
                Log Out
              </button>
            </div>
          ) : (
            <div className="nav-auth-group">
              <Link to="/login" className="nav-link login-link">
                Log In
              </Link>
              <Link to="/register" className="nav-link register-btn">
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
