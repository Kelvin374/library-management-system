import React, { useState, useEffect } from 'react';
import BookCard from './BookCard';
import SkeletonCard from './SkeletonCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function BookGrid({ genreId, search, sortBy = 'title-asc' }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBooks = () => {
    setLoading(true);
    setError(null);

    const queryParams = new URLSearchParams();
    queryParams.append('page', '1');
    queryParams.append('limit', '50');

    if (genreId) {
      queryParams.append('genreId', genreId);
    }
    if (search && search.trim() !== '') {
      queryParams.append('search', search.trim());
    }

    fetch(`${API_URL}/books?${queryParams.toString()}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load books (HTTP ${res.status}: ${res.statusText})`);
        }
        return res.json();
      })
      .then((result) => {
        const bookList = Array.isArray(result) ? result : result.data || [];
        setBooks(bookList);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'An unexpected error occurred while fetching books.');
        setLoading(false);
      });
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    const queryParams = new URLSearchParams();
    queryParams.append('page', '1');
    queryParams.append('limit', '50');

    if (genreId) {
      queryParams.append('genreId', genreId);
    }
    if (search && search.trim() !== '') {
      queryParams.append('search', search.trim());
    }

    fetch(`${API_URL}/books?${queryParams.toString()}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load books (HTTP ${res.status}: ${res.statusText})`);
        }
        return res.json();
      })
      .then((result) => {
        if (isMounted) {
          const bookList = Array.isArray(result) ? result : result.data || [];
          setBooks(bookList);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'An unexpected error occurred while fetching books.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [genreId, search]);

  // Client-side sorting (stretch requirement)
  const sortedBooks = [...books].sort((a, b) => {
    if (sortBy === 'title-asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'title-desc') {
      return b.title.localeCompare(a.title);
    }
    if (sortBy === 'author-asc') {
      return a.author.localeCompare(b.author);
    }
    if (sortBy === 'author-desc') {
      return b.author.localeCompare(a.author);
    }
    return 0;
  });

  if (loading) {
    return (
      <div className="grid-status-container">
        <div className="book-grid">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid-status-container">
        <div className="error-banner">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <div className="error-content">
            <h3>Unable to load catalog</h3>
            <p>{error}</p>
          </div>
          <button
            type="button"
            className="retry-btn"
            onClick={fetchBooks}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon" aria-hidden="true">📖</div>
        <h3>No books found</h3>
        <p>
          No matching books found for your query. Try clearing your search term or picking a different genre filter.
        </p>
      </div>
    );
  }

  return (
    <div className="book-grid-wrapper">
      <div className="catalog-meta">
        <span className="results-count">
          Showing <strong>{sortedBooks.length}</strong> book{sortedBooks.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  );
}
