import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { getStoredToken, getStoredUser } from '../utils/api';

export default function Navbar() {
  const { count } = useReadingList();
  const navigate = useNavigate();
  const location = useLocation();

  const token = getStoredToken();
  const user = getStoredUser();
  const isLibrarian = user?.role === 'LIBRARIAN';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const isActive = (path) => (location.pathname === path ? 'active' : '');

  return (
    <header className="app-header">
      <div className="header-content">
        <Link to="/" className="brand-link">
          <span className="brand-icon" aria-hidden="true">📚</span>
          <span className="brand-title">Library Catalog</span>
        </Link>

        <nav className="header-nav" aria-label="Main Navigation">
          <Link to="/" className={`nav-link ${isActive('/')}`}>
            Catalog
          </Link>

          <Link to="/reading-list" className={`nav-link reading-list-link ${isActive('/reading-list')}`}>
            <span>Reading List</span>
            <span className="reading-list-badge" aria-label={`${count} books in reading list`}>
              {count}
            </span>
          </Link>

          <Link to="/space-booking" className={`nav-link ${isActive('/space-booking')}`}>
            Book a Space
          </Link>

          {token && isLibrarian && (
            <div className="nav-admin-group">
              <Link
                to="/admin/borrow-requests"
                className={`nav-link admin-nav-link ${isActive('/admin/borrow-requests')}`}
              >
                Borrow Requests
              </Link>
              <Link
                to="/admin/bookings"
                className={`nav-link admin-nav-link ${isActive('/admin/bookings')}`}
              >
                Manage Bookings
              </Link>
            </div>
          )}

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
