import { describe, expect, it } from "vitest";
import { SEAT_CAPACITY, SLOT_TIMES, combineDateTime } from "@/lib/reservations";

describe("reservation time parsing", () => {
  it("parses a valid date + time into a Date", () => {
    const d = combineDateTime("2030-01-15", "09:00");
    expect(d).toBeInstanceOf(Date);
    expect(d?.getFullYear()).toBe(2030);
    expect(d?.getHours()).toBe(9);
  });

  it("rejects malformed input", () => {
    expect(combineDateTime("nope", "09:00")).toBeNull();
    expect(combineDateTime("2030-01-15", "9am")).toBeNull();
  });

  it("exposes hourly seating slots and a positive capacity", () => {
    expect(SLOT_TIMES[0]).toBe("09:00");
    expect(SLOT_TIMES).toContain("21:00");
    expect(SEAT_CAPACITY).toBeGreaterThan(0);
  });
});
