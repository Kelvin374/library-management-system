import { calculateFine } from "./fine-calculator";

describe("calculateFine", () => {
  const ratePerDay = 0.5;
  const dueDate = new Date("2026-03-10T00:00:00.000Z");

  it("returns 0 when the book is returned on time", () => {
    const returnDate = new Date("2026-03-09T15:30:00.000Z");

    expect(calculateFine(dueDate, returnDate, ratePerDay)).toBe(0);
  });

  it("returns 0 when the book is returned exactly on the due date", () => {
    const returnDate = new Date("2026-03-10T00:00:00.000Z");

    expect(calculateFine(dueDate, returnDate, ratePerDay)).toBe(0);
  });

  it("charges the daily rate for each started day late", () => {
    const returnDate = new Date("2026-03-13T12:00:00.000Z");

    // 3 days and 12 hours late rounds up to 4 started days.
    expect(calculateFine(dueDate, returnDate, ratePerDay)).toBe(2);
  });
});
