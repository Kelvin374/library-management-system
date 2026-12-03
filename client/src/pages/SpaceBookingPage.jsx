import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';

const FALLBACK_SPACES = [
  { id: 1, name: 'Quiet Study Pod 1', location: 'Floor 1', capacity: 1 },
  { id: 2, name: 'Quiet Study Pod 2', location: 'Floor 1', capacity: 1 },
  { id: 3, name: 'Group Study Room A', location: 'Floor 2', capacity: 6 },
  { id: 4, name: 'Group Study Room B', location: 'Floor 2', capacity: 8 },
  { id: 5, name: 'Multimedia & Audio Studio', location: 'Floor 3', capacity: 4 },
  { id: 6, name: 'Conference & Seminar Hall', location: 'Floor 3', capacity: 30 },
  { id: 7, name: 'Silent Individual Research Carrel', location: 'Floor 4', capacity: 1 },
];

export default function SpaceBookingPage() {
  const [spaces, setSpaces] = useState(FALLBACK_SPACES);
  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [attendees, setAttendees] = useState(1);
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    apiFetch('/spaces')
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setSpaces(data);
        }
      })
      .catch(() => {
        // Keep fallback spaces if API is unreachable on load
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!space) {
      setError('Please select a space to book.');
      return;
    }
    if (!date) {
      setError('Please select a reservation date.');
      return;
    }
    if (!startTime || !endTime) {
      setError('Please specify both a start time and an end time.');
      return;
    }
    if (endTime <= startTime) {
      setError('End time must be later than the start time.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          spaceId: Number(space),
          date,
          startTime,
          endTime,
          attendees: Number(attendees) || 1,
          purpose: purpose.trim() || undefined,
        }),
      });

      setBookingSuccess({
        id: created.id,
        spaceName: created.space?.name || spaces.find((s) => String(s.id) === String(space))?.name || `Space #${space}`,
        date: String(created.date || date).slice(0, 10),
        startTime: created.startTime || startTime,
        endTime: created.endTime || endTime,
        attendees: created.attendees ?? attendees,
        purpose: created.purpose || purpose.trim() || 'General Study',
      });

      setSpace('');
      setDate('');
      setStartTime('');
      setEndTime('');
      setPurpose('');
    } catch (err) {
      setError(err.message || 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setBookingSuccess(null);
    setError(null);
  };

  return (
    <div className="space-booking-container">
      <div className="booking-header">
        <h1 className="booking-title">Book a Library Space</h1>
        <p className="booking-subtitle">
          Reserve private study pods, collaborative group rooms, or research carrels.
        </p>
      </div>

      {bookingSuccess ? (
        <div className="booking-confirmation-card">
          <div className="confirmation-icon" aria-hidden="true">🎉</div>
          <h2>Reservation Confirmed!</h2>
          <p className="confirmation-id">
            Booking Reference: <strong>#{bookingSuccess.id}</strong>
          </p>

          <div className="confirmation-details">
            <div className="detail-row">
              <span className="label">Reserved Space:</span>
              <span className="value font-semibold">{bookingSuccess.spaceName}</span>
            </div>
            <div className="detail-row">
              <span className="label">Date:</span>
              <span className="value">{bookingSuccess.date}</span>
            </div>
            <div className="detail-row">
              <span className="label">Time Slot:</span>
              <span className="value">{bookingSuccess.startTime} – {bookingSuccess.endTime}</span>
            </div>
            <div className="detail-row">
              <span className="label">Attendees:</span>
              <span className="value">{bookingSuccess.attendees}</span>
            </div>
            {bookingSuccess.purpose && (
              <div className="detail-row">
                <span className="label">Purpose:</span>
                <span className="value">{bookingSuccess.purpose}</span>
              </div>
            )}
          </div>

          <p className="confirmation-notice">
            Your reservation has been saved. Please present this reference when checking in at the front desk.
          </p>

          <button
            type="button"
            className="action-btn-primary"
            onClick={handleBookAnother}
          >
            Reserve Another Space
          </button>
        </div>
      ) : (
        <div className="booking-form-card">
          {error && (
            <div className="error-banner" role="alert">
              <span className="error-icon" aria-hidden="true">⚠️</span>
              <div className="error-content">
                <p>{error}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="booking-form">
            <div className="form-group">
              <label htmlFor="space-select" className="form-label">
                Select Space <span className="required-star">*</span>
              </label>
              <select
                id="space-select"
                className="form-input form-select"
                value={space}
                onChange={(e) => setSpace(e.target.value)}
                required
              >
                <option value="">-- Choose a Study Space or Room --</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.location ? `(${s.location} · Cap ${s.capacity})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="booking-date" className="form-label">
                Reservation Date <span className="required-star">*</span>
              </label>
              <input
                id="booking-date"
                type="date"
                className="form-input"
                min={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="start-time" className="form-label">
                  Start Time <span className="required-star">*</span>
                </label>
                <input
                  id="start-time"
                  type="time"
                  className="form-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="end-time" className="form-label">
                  End Time <span className="required-star">*</span>
                </label>
                <input
                  id="end-time"
                  type="time"
                  className="form-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="attendees" className="form-label">
                Number of People
              </label>
              <input
                id="attendees"
                type="number"
                min="1"
                max="100"
                className="form-input"
                value={attendees}
                onChange={(e) => setAttendees(parseInt(e.target.value, 10) || 1)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="purpose" className="form-label">
                Session Purpose (Optional)
              </label>
              <input
                id="purpose"
                type="text"
                className="form-input"
                placeholder="e.g. Research group meeting, quiet study"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <button type="submit" className="booking-submit-btn" disabled={submitting}>
              {submitting ? 'Reserving...' : 'Confirm Reservation'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
