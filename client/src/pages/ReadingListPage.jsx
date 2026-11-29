import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const [borrowSuccess, setBorrowSuccess] = useState(false);
  const navigate = useNavigate();

  const handleBorrowAll = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      // Direct them to login before borrowing
      navigate('/login', { state: { from: { pathname: '/reading-list' } } });
      return;
    }

    setBorrowSuccess(true);
    clearList();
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
            >
              Clear List
            </button>
            <button
              type="button"
              className="borrow-all-btn"
              onClick={handleBorrowAll}
            >
              Borrow All ({readingList.length})
            </button>
          </div>
        )}
      </div>

      {borrowSuccess && (
        <div className="borrow-success-banner">
          <span className="success-icon" aria-hidden="true">🎉</span>
          <div>
            <h3>Borrow Request Submitted!</h3>
            <p>
              Your request for the saved books has been logged. Pick up your physical copies at the library circulation desk.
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
