import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../utils/api';

const BORROW_STATUSES = ['PENDING', 'APPROVED', 'RETURNED', 'REJECTED', 'CANCELLED'];

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function toDateInputValue(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

function isOverdue(request) {
  if (request.status !== 'APPROVED' || !request.dueDate) return false;
  return new Date(request.dueDate).getTime() < Date.now();
}

export default function AdminBorrowRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('');
  const [userIdFilter, setUserIdFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Modal state for editing or returning a borrow request
  const [editingRequest, setEditingRequest] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'PENDING',
    dueDate: '',
    returnDate: '',
    notes: '',
  });

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '10');
    if (statusFilter) params.set('status', statusFilter);
    if (userIdFilter.trim()) params.set('userId', userIdFilter.trim());

    try {
      const result = await apiFetch(`/borrow-requests?${params.toString()}`);
      setRequests(Array.isArray(result?.data) ? result.data : []);
      setMeta(
        result?.meta || {
          total: result?.data?.length || 0,
          page,
          limit: 10,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(err.message || 'Failed to load borrow requests.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, userIdFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleQuickStatusUpdate = async (requestId, status, extraPayload = {}) => {
    setUpdatingId(requestId);
    setActionError(null);
    setActionMessage(null);

    try {
      const updated = await apiFetch(`/borrow-requests/${requestId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...extraPayload }),
      });

      setRequests((prev) => prev.map((item) => (item.id === requestId ? updated : item)));
      setActionMessage(`Request #${requestId} updated to ${updated.status}.`);
      // Refresh to get up-to-date availableCopies across all rows for the same book
      fetchRequests();
    } catch (err) {
      setActionError(err.message || `Failed to update request #${requestId}.`);
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (reqItem, presetStatus) => {
    const targetStatus = presetStatus || reqItem.status;
    setEditingRequest(reqItem);
    setEditForm({
      status: targetStatus,
      dueDate: toDateInputValue(reqItem.dueDate),
      returnDate:
        targetStatus === 'RETURNED'
          ? toDateInputValue(reqItem.returnDate || new Date().toISOString())
          : '',
      notes: reqItem.notes || '',
    });
    setActionError(null);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingRequest) return;

    const payload = {
      status: editForm.status,
      notes: editForm.notes.trim(),
    };
    if (editForm.dueDate) {
      payload.dueDate = new Date(`${editForm.dueDate}T00:00:00.000Z`).toISOString();
    }
    if (editForm.status === 'RETURNED' && editForm.returnDate) {
      payload.returnDate = new Date(`${editForm.returnDate}T12:00:00.000Z`).toISOString();
    }

    await handleQuickStatusUpdate(editingRequest.id, editForm.status, payload);
    setEditingRequest(null);
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setUserIdFilter('');
    setSearchQuery('');
    setPage(1);
  };

  const filteredRequests = requests.filter((reqItem) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      reqItem.book?.title?.toLowerCase().includes(q) ||
      reqItem.book?.isbn?.toLowerCase().includes(q) ||
      reqItem.user?.name?.toLowerCase().includes(q) ||
      reqItem.user?.email?.toLowerCase().includes(q) ||
      String(reqItem.id) === q
    );
  });

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const overdueCount = requests.filter(isOverdue).length;
  const totalFines = requests.reduce((sum, r) => sum + (Number(r.fineAmount) || 0), 0);

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <span className="admin-eyebrow">Librarian Console</span>
          <h1 className="admin-title">Manage Borrow Requests</h1>
          <p className="admin-subtitle">
            Approve loans, track due dates, record book returns, and review overdue fines.
          </p>
        </div>
        <div className="admin-header-actions">
          <Link to="/admin/bookings" className="admin-switch-btn">
            Manage Bookings &rarr;
          </Link>
        </div>
      </div>

      <section className="admin-stats-grid" aria-label="Page Summary">
        <div className="stat-card">
          <span className="stat-label">Matching Requests</span>
          <span className="stat-value">{meta.total}</span>
        </div>
        <div className="stat-card stat-warning">
          <span className="stat-label">Pending (This Page)</span>
          <span className="stat-value">{pendingCount}</span>
        </div>
        <div className="stat-card stat-info">
          <span className="stat-label">On Loan / Overdue</span>
          <span className="stat-value">
            {approvedCount}
            {overdueCount > 0 && <span className="stat-sub"> ({overdueCount} overdue)</span>}
          </span>
        </div>
        <div className="stat-card stat-success">
          <span className="stat-label">Fines (This Page)</span>
          <span className="stat-value">${totalFines.toFixed(2)}</span>
        </div>
      </section>

      <section className="filter-controls-card">
        <div className="admin-filter-grid">
          <div className="form-group">
            <label htmlFor="borrow-search" className="filter-label">Quick Filter (Book / Patron / ID)</label>
            <input
              id="borrow-search"
              type="text"
              className="form-input"
              placeholder="Filter current results by title, ISBN, patron..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="borrow-status-filter" className="filter-label">Status</label>
            <select
              id="borrow-status-filter"
              className="filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {BORROW_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="borrow-user-filter" className="filter-label">Patron User ID</label>
            <input
              id="borrow-user-filter"
              type="number"
              min="1"
              className="form-input"
              placeholder="e.g. 1"
              value={userIdFilter}
              onChange={(e) => {
                setUserIdFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="admin-filter-buttons">
            <button type="button" className="secondary-btn" onClick={handleClearFilters}>
              Reset
            </button>
            <button type="button" className="secondary-btn" onClick={fetchRequests} disabled={loading}>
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
          <p>Loading borrow requests...</p>
        </div>
      ) : error ? (
        <div className="error-banner" role="alert">
          <span className="error-icon" aria-hidden="true">⚠️</span>
          <div className="error-content">
            <h3>Unable to load borrow requests</h3>
            <p>{error}</p>
          </div>
          <button type="button" className="retry-btn" onClick={fetchRequests}>
            Retry
          </button>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon" aria-hidden="true">📋</div>
          <h3>No borrow requests found</h3>
          <p>No borrow requests match your active filters.</p>
        </div>
      ) : (
        <div className="admin-table-card">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Book</th>
                  <th>Patron</th>
                  <th>Status</th>
                  <th>Requested / Due</th>
                  <th>Return / Fine</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((reqItem) => {
                  const busy = updatingId === reqItem.id;
                  const overdue = isOverdue(reqItem);
                  const noCopies = (reqItem.book?.availableCopies ?? 0) <= 0;

                  return (
                    <tr key={reqItem.id} className={overdue ? 'row-overdue' : ''}>
                      <td className="mono">#{reqItem.id}</td>
                      <td>
                        <div className="cell-primary">
                          <Link to={`/books/${reqItem.bookId}`} className="table-link">
                            {reqItem.book?.title || `Book #${reqItem.bookId}`}
                          </Link>
                        </div>
                        <div className="cell-secondary">
                          {reqItem.book?.author} · ISBN {reqItem.book?.isbn}
                        </div>
                        <div className="cell-tertiary">
                          Copies available: <strong>{reqItem.book?.availableCopies ?? 0}</strong> /{' '}
                          {reqItem.book?.totalCopies ?? 0}
                        </div>
                      </td>
                      <td>
                        <div className="cell-primary">{reqItem.user?.name || `User #${reqItem.userId}`}</div>
                        <div className="cell-secondary">{reqItem.user?.email}</div>
                        <div className="cell-tertiary">ID #{reqItem.userId}</div>
                      </td>
                      <td>
                        <span className={`status-badge status-${reqItem.status.toLowerCase()}`}>
                          {reqItem.status}
                        </span>
                        {overdue && <span className="overdue-pill">OVERDUE</span>}
                        {reqItem.notes && (
                          <div className="cell-note" title={reqItem.notes}>
                            Note: {reqItem.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="cell-secondary">Req: {formatDate(reqItem.requestedAt)}</div>
                        <div className={`cell-primary ${overdue ? 'text-danger' : ''}`}>
                          Due: {formatDate(reqItem.dueDate)}
                        </div>
                      </td>
                      <td>
                        <div className="cell-secondary">Ret: {formatDate(reqItem.returnDate)}</div>
                        <div className={`cell-primary ${reqItem.fineAmount > 0 ? 'text-danger' : ''}`}>
                          Fine: ${(Number(reqItem.fineAmount) || 0).toFixed(2)}
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          {reqItem.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                className="btn-xs btn-approve"
                                disabled={busy || noCopies}
                                title={noCopies ? 'No copies available to approve' : 'Approve request'}
                                onClick={() => handleQuickStatusUpdate(reqItem.id, 'APPROVED')}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="btn-xs btn-reject"
                                disabled={busy}
                                onClick={() => handleQuickStatusUpdate(reqItem.id, 'REJECTED')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {reqItem.status === 'APPROVED' && (
                            <button
                              type="button"
                              className="btn-xs btn-return"
                              disabled={busy}
                              onClick={() => openEditModal(reqItem, 'RETURNED')}
                            >
                              Mark Returned
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-xs btn-edit"
                            disabled={busy}
                            onClick={() => openEditModal(reqItem)}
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

      {editingRequest && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-borrow-title">
          <div className="modal-card">
            <div className="modal-header">
              <h2 id="edit-borrow-title">Update Borrow Request #{editingRequest.id}</h2>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setEditingRequest(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <p className="modal-context">
              <strong>{editingRequest.book?.title}</strong> · Requested by{' '}
              {editingRequest.user?.name || editingRequest.user?.email}
            </p>

            <form onSubmit={handleEditSubmit} className="modal-form">
              <div className="form-group">
                <label htmlFor="edit-borrow-status" className="form-label">Status</label>
                <select
                  id="edit-borrow-status"
                  className="form-input"
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                >
                  {BORROW_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="edit-due-date" className="form-label">Due Date</label>
                <input
                  id="edit-due-date"
                  type="date"
                  className="form-input"
                  value={editForm.dueDate}
                  onChange={(e) => setEditForm((f) => ({ ...f, dueDate: e.target.value }))}
                />
              </div>

              {editForm.status === 'RETURNED' && (
                <div className="form-group">
                  <label htmlFor="edit-return-date" className="form-label">Return Date</label>
                  <input
                    id="edit-return-date"
                    type="date"
                    className="form-input"
                    value={editForm.returnDate}
                    onChange={(e) => setEditForm((f) => ({ ...f, returnDate: e.target.value }))}
                  />
                  <span className="field-hint">
                    Overdue fines ($0.50/day) are automatically calculated on the server from due date &amp; return date.
                  </span>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="edit-borrow-notes" className="form-label">Notes</label>
                <textarea
                  id="edit-borrow-notes"
                  className="form-input"
                  rows="3"
                  placeholder="Optional librarian notes..."
                  value={editForm.notes}
                  onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setEditingRequest(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="action-btn-primary"
                  disabled={updatingId === editingRequest.id}
                >
                  {updatingId === editingRequest.id ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
