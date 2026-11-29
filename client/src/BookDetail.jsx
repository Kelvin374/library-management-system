import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useReadingList } from './context/ReadingListContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { isInReadingList, addBook, removeBook } = useReadingList();

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetch(`${API_URL}/books/${id}`)
      .then((res) => {
        if (res.status === 404) {
          throw new Error(`Book #${id} was not found in the library database.`);
        }
        if (!res.ok) {
          throw new Error(`Failed to load book (HTTP ${res.status}: ${res.statusText})`);
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setBook(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'An unexpected error occurred while loading book details.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="detail-container">
        <nav className="detail-nav">
          <Link to="/" className="back-link">&larr; Back to catalog</Link>
        </nav>
        <div className="detail-loading-box">
          <div className="spinner" aria-hidden="true"></div>
          <p>Loading book information...</p>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="detail-container">
        <nav className="detail-nav">
          <Link to="/" className="back-link">&larr; Back to catalog</Link>
        </nav>
        <div className="error-banner">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <div className="error-content">
            <h3>Unable to display book</h3>
            <p>{error || 'Book data is not available.'}</p>
          </div>
          <Link to="/" className="retry-btn inline-btn">
            Return to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const isAvailable = book.availableCopies > 0;
  const copiesOnLoan = Math.max(0, (book.totalCopies || 0) - (book.availableCopies || 0));
  const inList = isInReadingList(book.id);

  const handleToggleReadingList = () => {
    if (inList) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <div className="detail-container">
      <nav className="detail-nav">
        <Link to="/" className="back-link">
          &larr; Back to catalog
        </Link>
      </nav>

      <article className="detail-card">
        <header className="detail-header">
          <div className="detail-header-top">
            <div className="detail-badges">
              {book.genre?.name && (
                <span className="genre-badge large">{book.genre.name}</span>
              )}
              <span className={`availability-badge large ${isAvailable ? 'available' : 'unavailable'}`}>
                {isAvailable ? `${book.availableCopies} Copies Available` : 'Currently Unavailable'}
              </span>
            </div>

            <button
              type="button"
              className={`reading-list-action-btn ${inList ? 'in-list' : ''}`}
              onClick={handleToggleReadingList}
            >
              {inList ? '✓ In Reading List' : '+ Add to Reading List'}
            </button>
          </div>

          <h1 className="detail-title">{book.title}</h1>
          <p className="detail-author">by <strong>{book.author}</strong></p>
        </header>

        <section className="detail-info-section">
          <h2 className="section-title">Book Specifications</h2>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Book ID</span>
              <span className="info-value">#{book.id}</span>
            </div>
            <div className="info-item">
              <span className="info-label">ISBN</span>
              <span className="info-value mono">{book.isbn}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Genre</span>
              <span className="info-value">{book.genre?.name || 'Uncategorized'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Genre Slug</span>
              <span className="info-value mono">{book.genre?.slug || 'n/a'}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Available Copies</span>
              <span className="info-value">
                <strong>{book.availableCopies}</strong> of {book.totalCopies}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Copies on Loan</span>
              <span className="info-value">{copiesOnLoan}</span>
            </div>
          </div>
        </section>

        {book.reviews && book.reviews.length > 0 && (
          <section className="detail-reviews-section">
            <h2 className="section-title">Community Reviews ({book.reviews.length})</h2>
            <div className="reviews-list">
              {book.reviews.map((rev) => (
                <div key={rev.id} className="review-card">
                  <div className="review-header">
                    <span className="review-stars" aria-label={`${rev.rating} out of 5 stars`}>
                      {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    </span>
                    <span className="review-date">
                      {new Date(rev.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  {rev.comment && <p className="review-comment">"{rev.comment}"</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
