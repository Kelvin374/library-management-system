import React, { useState } from 'react';

const AVAILABLE_SPACES = [
  { id: 'quiet-pod-1', name: 'Quiet Study Pod 1 (Floor 1)' },
  { id: 'quiet-pod-2', name: 'Quiet Study Pod 2 (Floor 1)' },
  { id: 'group-room-a', name: 'Group Study Room A - 6 People (Floor 2)' },
  { id: 'group-room-b', name: 'Group Study Room B - 8 People (Floor 2)' },
  { id: 'multimedia-studio', name: 'Multimedia & Audio Studio (Floor 3)' },
  { id: 'conference-hall', name: 'Conference & Seminar Hall (Floor 3)' },
  { id: 'silent-carrel', name: 'Silent Individual Research Carrel (Floor 4)' },
];

export default function SpaceBookingPage() {
  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [attendees, setAttendees] = useState(1);
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // Today's date in YYYY-MM-DD for min date attribute
  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    // Validate inputs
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

    const selectedSpaceObj = AVAILABLE_SPACES.find((s) => s.id === space);
    const spaceName = selectedSpaceObj ? selectedSpaceObj.name : space;

    const newBooking = {
      id: `BK-${Date.now().toString().slice(-6)}`,
      space,
      spaceName,
      date,
      startTime,
      endTime,
      attendees,
      purpose: purpose.trim() || 'General Study',
      createdAt: new Date().toISOString(),
    };

    // Save locally
    try {
      const existing = JSON.parse(localStorage.getItem('library_space_bookings') || '[]');
      localStorage.setItem('library_space_bookings', JSON.stringify([newBooking, ...existing]));
    } catch (saveErr) {
      console.warn('Could not persist booking to localStorage:', saveErr);
    }

    setBookingSuccess(newBooking);
    // Reset form fields
    setSpace('');
    setDate('');
    setStartTime('');
    setEndTime('');
    setPurpose('');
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
            A confirmation has been saved to your account. Please present this reference when checking in at the front desk.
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
                {AVAILABLE_SPACES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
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
                max="30"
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

            <button type="submit" className="booking-submit-btn">
              Confirm Reservation
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
