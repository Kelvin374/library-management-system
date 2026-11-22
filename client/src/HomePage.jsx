import React, { useState, useEffect, useCallback } from 'react';
import SearchBar from './SearchBar';
import BookGrid from './BookGrid';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('title-asc');
  const [genres, setGenres] = useState([]);
  const [genresLoading, setGenresLoading] = useState(true);
  const [genresError, setGenresError] = useState(null);

  // Fetch genres from GET /genres
  useEffect(() => {
    let isMounted = true;
    setGenresLoading(true);
    setGenresError(null);

    fetch(`${API_URL}/genres`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load genres (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setGenres(Array.isArray(data) ? data : []);
          setGenresLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setGenresError(err.message || 'Error fetching genres');
          setGenresLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearch = useCallback((term) => {
    setSearch(term);
  }, []);

  return (
    <div className="home-page">
      <section className="hero-section">
        <h1 className="hero-title">Book Catalog</h1>
        <p className="hero-subtitle">
          Search and browse our library collection by title, author, or genre.
        </p>
      </section>

      <section className="filter-controls-card">
        <div className="filter-row">
          <div className="search-col">
            <SearchBar onSearch={handleSearch} />
          </div>

          <div className="dropdowns-col">
            <div className="filter-group">
              <label htmlFor="genre-filter" className="filter-label">Filter Genre</label>
              <select
                id="genre-filter"
                className="filter-select"
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                disabled={genresLoading}
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="sort-select" className="filter-label">Sort By</label>
              <select
                id="sort-select"
                className="filter-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="title-asc">Title (A - Z)</option>
                <option value="title-desc">Title (Z - A)</option>
                <option value="author-asc">Author (A - Z)</option>
                <option value="author-desc">Author (Z - A)</option>
              </select>
            </div>
          </div>
        </div>

        {genresError && (
          <p className="genres-warning">
            Note: Could not load genres ({genresError}).
          </p>
        )}
      </section>

      <BookGrid genreId={genreId} search={search} sortBy={sortBy} />
    </div>
  );
}
