import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const BOOKING_STATUSES = ['CONFIRMED', 'PENDING', 'CANCELLED'];

function formatUtcDate(value) {
  if (!value) return '—';
  const iso = String(value).slice(0, 10);
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [spaceIdFilter, setSpaceIdFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const [editingBooking, setEditingBooking] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'CONFIRMED',
    attendees: 1,
    purpose: '',
  });

  useEffect(() => {
    apiFetch('/spaces')
      .then((data) => setSpaces(Array.isArray(data) ? data : []))
      .catch(() => setSpaces([]));
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '10');
    if (spaceIdFilter) params.set('spaceId', spaceIdFilter);
    if (dateFilter) params.set('date', dateFilter);
    if (statusFilter) params.set('status', statusFilter);

    try {
      const result = await apiFetch(`/bookings?${params.toString()}`);
      setBookings(Array.isArray(result?.data) ? result.data : []);
      setMeta(
        result?.meta || {
          total: result?.data?.length || 0,
          page,
          limit: 10,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(err.message || 'Failed to load space bookings.');
    } finally {
      setLoading(false);
    }
  }, [page, spaceIdFilter, dateFilter, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleUpdateBooking = async (bookingId, payload) => {
    setUpdatingId(bookingId);
    setActionError(null);
    setActionMessage(null);

    try {
      const updated = await apiFetch(`/bookings/${bookingId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      setBookings((prev) => prev.map((item) => (item.id === bookingId ? updated : item)));
      setActionMessage(`Booking #${bookingId} updated to ${updated.status}.`);
      fetchBookings();
    } catch (err) {
      setActionError(err.message || `Failed to update booking #${bookingId}.`);
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setEditForm({
      status: booking.status,
      attendees: booking.attendees || 1,
      purpose: booking.purpose || '',
    });
    setActionError(null);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingBooking) return;

    await handleUpdateBooking(editingBooking.id, {
      status: editForm.status,
      attendees: Number(editForm.attendees) || 1,
      purpose: editForm.purpose.trim(),
    });
    setEditingBooking(null);
  };

  const handleClearFilters = () => {
    setSpaceIdFilter('');
    setDateFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <span className="admin-eyebrow">Librarian Console</span>
          <h1 className="admin-title">Manage Space Bookings</h1>
          <p className="admin-subtitle">
            Review room reservations, filter schedules by space or date, and confirm or cancel bookings.
          </p>
        </div>
        <div className="admin-header-actions">
          <Link to="/admin/borrow-requests" className="admin-switch-btn">
            &larr; Manage Borrow Requests
          </Link>
        </div>
      </div>

      <section className="admin-stats-grid" aria-label="Bookings Summary">
        <div className="stat-card">
          <span className="stat-label">Matching Bookings</span>
          <span className="stat-value">{meta.total}</span>
        </div>
        <div className="stat-card stat-success">
          <span className="stat-label">Confirmed (This Page)</span>
          <span className="stat-value">{confirmedCount}</span>
        </div>
        <div className="stat-card stat-warning">
          <span className="stat-label">Pending (This Page)</span>
          <span className="stat-value">{pendingCount}</span>
        </div>
        <div className="stat-card stat-danger">
          <span className="stat-label">Cancelled (This Page)</span>
          <span className="stat-value">{cancelledCount}</span>
        </div>
      </section>

      <section className="filter-controls-card">
        <div className="admin-filter-grid">
          <div className="form-group">
            <label htmlFor="booking-space-filter" className="filter-label">Space</label>
            <select
              id="booking-space-filter"
              className="filter-select"
              value={spaceIdFilter}
              onChange={(e) => {
                setSpaceIdFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Spaces</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.location ? `(${s.location})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="booking-date-filter" className="filter-label">Date</label>
            <input
              id="booking-date-filter"
              type="date"
              className="form-input"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="booking-status-filter" className="filter-label">Status</label>
            <select
              id="booking-status-filter"
              className="filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {BOOKING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-filter-buttons">
            <button type="button" className="secondary-btn" onClick={handleClearFilters}>
              Reset
            </button>
            <button type="button" className="secondary-btn" onClick={fetchBookings} disabled={loading}>
              Refresh
            </button>
          </div>
        </div>
      </section>

      {actionMessage && (
        <div className="admin-alert admin-alert-success" role="status">
          <span>✓ {actionMessage}</span>
          <button type="button" className="alert-dismiss" onClick={() => setActionMessage(null)}>
            ✕
          </button>
        </div>
      )}

      {actionError && (
        <div className="admin-alert admin-alert-error" role="alert">
          <span>⚠️ {actionError}</span>
          <button type="button" className="alert-dismiss" onClick={() => setActionError(null)}>
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="detail-loading-box">
          <div className="spinner" aria-hidden="true"></div>
          <p>Loading space bookings...</p>
        </div>
      ) : error ? (
        <div className="error-banner" role="alert">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <div className="error-content">
            <h3>Unable to load space bookings</h3>
            <p>{error}</p>
          </div>
          <button type="button" className="retry-btn" onClick={fetchBookings}>
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">🗓️</div>
          <h3>No bookings found</h3>
          <p>No space bookings match your active filters.</p>
        </div>
      ) : (
        <div className="admin-table-card">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Space</th>
                  <th>Patron</th>
                  <th>Date &amp; Time</th>
                  <th>Attendees &amp; Purpose</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => {
                  const busy = updatingId === booking.id;

                  return (
                    <tr key={booking.id}>
                      <td className="mono">#{booking.id}</td>
                      <td>
                        <div className="cell-primary">
                          {booking.space?.name || `Space #${booking.spaceId}`}
                        </div>
                        <div className="cell-secondary">
                          {booking.space?.location || 'Library'} · Cap {booking.space?.capacity ?? '—'}
                        </div>
                      </td>
                      <td>
                        <div className="cell-primary">
                          {booking.user?.name || `User #${booking.userId}`}
                        </div>
                        <div className="cell-secondary">{booking.user?.email}</div>
                      </td>
                      <td>
                        <div className="cell-primary">{formatUtcDate(booking.date)}</div>
                        <div className="cell-secondary mono">
                          {booking.startTime} – {booking.endTime}
                        </div>
                      </td>
                      <td>
                        <div className="cell-primary">
                          {booking.attendees} {booking.attendees === 1 ? 'person' : 'people'}
                        </div>
                        <div className="cell-secondary">{booking.purpose || 'General Study'}</div>
                      </td>
                      <td>
                        <span className={`status-badge status-${booking.status.toLowerCase()}`}>
                          {booking.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          {booking.status !== 'CONFIRMED' && (
                            <button
                              type="button"
                              className="btn-xs btn-approve"
                              disabled={busy}
                              onClick={() => handleUpdateBooking(booking.id, { status: 'CONFIRMED' })}
                            >
                              Confirm
                            </button>
                          )}
                          {booking.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              className="btn-xs btn-reject"
                              disabled={busy}
                              onClick={() => handleUpdateBooking(booking.id, { status: 'CANCELLED' })}
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-xs btn-edit"
                            disabled={busy}
                            onClick={() => openEditModal(booking)}
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span className="pagination-info">
              Page <strong>{meta.page}</strong> of <strong>{Math.max(1, meta.totalPages)}</strong> ({meta.total} total)
            </span>
            <div className="pagination-buttons">
              <button
                type="button"
                className="secondary-btn"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &larr; Previous
              </button>
              <button
                type="button"
                className="secondary-btn"
                disabled={page >= meta.totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {editingBooking && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-booking-title">
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="edit-booking-title">Edit Booking #{editingBooking.id}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingBooking(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="modal-context">
              <strong>{editingBooking.space?.name}</strong> · {formatUtcDate(editingBooking.date)} (
              {editingBooking.startTime} – {editingBooking.endTime})
            </p>

            <form onSubmit={handleEditSubmit} className="modal-form">
              <div className="form-group">
                <label htmlFor="edit-booking-status" className="form-label">Status</label>
                <select
                  id="edit-booking-status"
                  className="form-input"
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {BOOKING_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="edit-booking-attendees" className="form-label">Attendees</label>
                <input
                  id="edit-booking-attendees"
                  type="number"
                  min="1"
                  max="100"
                  className="form-input"
                  value={editForm.attendees}
                  onChange={(e) => setEditForm((f) => ({ ...f, attendees: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-booking-purpose" className="form-label">Purpose</label>
                <input
                  id="edit-booking-purpose"
                  type="text"
                  className="form-input"
                  value={editForm.purpose}
                  onChange={(e) => setEditForm((f) => ({ ...f, purpose: e.target.value }))}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setEditingBooking(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="action-btn-primary"
                  disabled={updatingId === editingBooking.id}
                >
                  {updatingId === editingBooking.id ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
