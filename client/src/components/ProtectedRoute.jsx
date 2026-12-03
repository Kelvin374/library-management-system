import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { getStoredToken, getStoredUser } from '../utils/api';

export default function ProtectedRoute({ children, allowedRoles }) {
  const location = useLocation();
  const token = getStoredToken();

  if (!token) {
    // Redirect to login page and preserve the intended destination
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const user = getStoredUser();
    if (!user || !allowedRoles.includes(user.role)) {
      return (
        <div className="empty-state" role="alert">
          <div className="empty-state-icon" aria-hidden="true">🔒</div>
          <h3>Librarian Access Required</h3>
          <p>
            You need a librarian account to access this administration page.
          </p>
          <Link to="/" className="action-btn-primary inline-btn">
            Return to Catalog
          </Link>
        </div>
      );
    }
  }

  return children;
}
