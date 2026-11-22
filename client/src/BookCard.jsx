import React from 'react';
import { Link } from 'react-router-dom';

export default function BookCard({ book }) {
  const isAvailable = book.availableCopies > 0;

  return (
    <article className="book-card">
      <div className="book-card-header">
        {book.genre?.name && (
          <span className="genre-badge">{book.genre.name}</span>
        )}
        <span
          className={`availability-badge ${isAvailable ? 'available' : 'unavailable'}`}
          title={`${book.availableCopies} out of ${book.totalCopies} copies available`}
        >
          {isAvailable ? `${book.availableCopies} available` : 'Out of stock'}
        </span>
      </div>

      <div className="book-card-body">
        <h3 className="book-title">
          <Link to={`/books/${book.id}`} title={book.title}>
            {book.title}
          </Link>
        </h3>
        <p className="book-author">by {book.author}</p>
        <p className="book-isbn">
          <span className="isbn-label">ISBN:</span> {book.isbn}
        </p>
      </div>

      <div className="book-card-footer">
        <Link to={`/books/${book.id}`} className="view-details-btn">
          View Details &rarr;
        </Link>
      </div>
    </article>
  );
}
