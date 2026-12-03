import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { apiFetch, getStoredToken } from '../utils/api';

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [borrowSuccess, setBorrowSuccess] = useState(false);
  const navigate = useNavigate();

  const handleBorrowAll = async () => {
    const token = getStoredToken();
    if (!token) {
      navigate('/login', { state: { from: { pathname: '/reading-list' } } });
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await apiFetch('/borrow-requests', {
        method: 'POST',
        body: JSON.stringify({
          bookIds: readingList.map((book) => book.id),
        }),
      });
      setBorrowSuccess(true);
      clearList();
    } catch (err) {
      setError(err.message || 'Unable to submit borrow request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="reading-list-container">
      <div className="reading-list-header">
        <div>
          <h1 className="reading-list-title">My Reading List</h1>
          <p className="reading-list-subtitle">
            Books you have saved to explore or borrow.
          </p>
        </div>

        {readingList.length > 0 && (
          <div className="reading-list-actions">
            <button
              type="button"
              className="clear-list-btn"
              onClick={clearList}
              disabled={submitting}
            >
              Clear List
            </button>
            <button
              type="button"
              className="borrow-all-btn"
              onClick={handleBorrowAll}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : `Borrow All (${readingList.length})`}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <div className="error-content">
            <h3>Borrow Request Failed</h3>
            <p>{error}</p>
          </div>
        </div>
      )}

      {borrowSuccess && (
        <div className="borrow-success-banner">
          <span className="success-icon" aria-hidden="true">🎉</span>
          <div>
            <h3>Borrow Request Submitted!</h3>
            <p>
              Your request for the saved books has been sent to the librarian for approval. Pick up your physical copies once approved.
            </p>
          </div>
          <button
            type="button"
            className="action-btn-primary"
            onClick={() => setBorrowSuccess(false)}
          >
            Dismiss
          </button>
        </div>
      )}

      {readingList.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">📚</div>
          <h3>Your reading list is empty</h3>
          <p>
            Browse the catalog to add books you're interested in reading or borrowing.
          </p>
          <Link to="/" className="action-btn-primary inline-btn">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="reading-list-grid">
          {readingList.map((book) => (
            <div key={book.id} className="reading-list-item-card">
              <div className="item-main">
                {book.genre?.name && (
                  <span className="genre-badge">{book.genre.name}</span>
                )}
                <h3 className="item-title">
                  <Link to={`/books/${book.id}`}>{book.title}</Link>
                </h3>
                <p className="item-author">by {book.author}</p>
                <p className="item-isbn">ISBN: {book.isbn}</p>
              </div>

              <div className="item-actions">
                <Link to={`/books/${book.id}`} className="view-details-btn">
                  View &rarr;
                </Link>
                <button
                  type="button"
                  className="remove-item-btn"
                  onClick={() => removeBook(book.id)}
                  aria-label={`Remove ${book.title} from reading list`}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
