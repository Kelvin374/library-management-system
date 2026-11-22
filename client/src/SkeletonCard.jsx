import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="book-card skeleton-card" aria-hidden="true">
      <div className="book-card-header">
        <div className="skeleton skeleton-badge"></div>
        <div className="skeleton skeleton-badge-small"></div>
      </div>
      <div className="book-card-body">
        <div className="skeleton skeleton-title"></div>
        <div className="skeleton skeleton-subtitle"></div>
        <div className="skeleton skeleton-text"></div>
      </div>
      <div className="book-card-footer">
        <div className="skeleton skeleton-button"></div>
      </div>
    </div>
  );
}
