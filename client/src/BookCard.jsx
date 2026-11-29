import React from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from './context/ReadingListContext';

export default function BookCard({ book }) {
  const { isInReadingList, addBook, removeBook } = useReadingList();
  const isAvailable = book.availableCopies > 0;
  const inList = isInReadingList(book.id);

  const handleToggleReadingList = (e) => {
    e.preventDefault();
    if (inList) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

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
          Details &rarr;
        </Link>
        <button
          type="button"
          className={`reading-list-toggle-btn ${inList ? 'in-list' : ''}`}
          onClick={handleToggleReadingList}
          aria-label={inList ? `Remove ${book.title} from reading list` : `Add ${book.title} to reading list`}
        >
          {inList ? '✓ In Reading List' : '+ Add to List'}
        </button>
      </div>
    </article>
  );
}
