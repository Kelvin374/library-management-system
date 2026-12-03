/**
 * Fine policy for overdue borrow requests. Keeping the rate here means the
 * service and any reporting code use the same value.
 */
export const FINE_RATE_PER_DAY = 0.5;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type DateLike = Date | string | number;

/**
 * Calculates the overdue fine for a borrowed book.
 *
 * A return on or before the due date is free. Each started late day is
 * charged at `ratePerDay`, and the result is rounded to two decimal places
 * so it can be stored as a currency amount.
 *
 * This function is pure: it does not read the clock or touch the database.
 */
export function calculateFine(
  dueDate: DateLike,
  returnDate: DateLike,
  ratePerDay: number,
): number {
  const due = new Date(dueDate);
  const returned = new Date(returnDate);

  if (Number.isNaN(due.getTime()) || Number.isNaN(returned.getTime())) {
    throw new TypeError("calculateFine requires valid dueDate and returnDate values");
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay <= 0) {
    return 0;
  }

  const lateMilliseconds = returned.getTime() - due.getTime();
  if (lateMilliseconds <= 0) {
    return 0;
  }

  const daysLate = Math.ceil(lateMilliseconds / MILLISECONDS_PER_DAY);
  return Math.round(daysLate * ratePerDay * 100) / 100;
}
