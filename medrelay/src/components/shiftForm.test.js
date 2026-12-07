import assert from "node:assert/strict";
import test from "node:test";
import { SHIFT_CATEGORIES, validateShiftForm } from "./shiftForm.js";

const now = new Date("2030-01-01T12:00:00Z");
const form = { title: "  Pack medical kits  ", type: "Medical Support", location: "  Community clinic  ",
    description: "Bring closed-toe shoes.", capacity: "5", startTime: "2030-01-02T14:00:00Z", endTime: "2030-01-02T16:00:00Z" };

test("all categories produce trimmed, dated shifts with numeric capacity", () => {
    for (const type of SHIFT_CATEGORIES) {
        const result = validateShiftForm({ ...form, type }, now);
        assert.equal(result.type, type);
        assert.equal(result.title, "Pack medical kits");
        assert.equal(result.location, "Community clinic");
        assert.equal(result.capacity, 5);
        assert.equal(result.startTime.toISOString(), "2030-01-02T14:00:00.000Z");
    }
});

test("invalid and past schedules cannot be posted", () => {
    for (const values of [{ startTime: "" }, { startTime: "2029-12-31T14:00:00Z" },
        { endTime: form.startTime }, { endTime: "2030-01-02T13:00:00Z" }, { endTime: "bad date" }]) {
        assert.throws(() => validateShiftForm({ ...form, ...values }, now));
    }
});

test("reject missing fields, unsupported categories and invalid capacity", () => {
    for (const values of [{ title: " " }, { location: "" }, { type: "Unsupported" }, { capacity: "0" },
        { capacity: "1.5" }, { capacity: "1001" }, { description: "x".repeat(1001) }]) {
        assert.throws(() => validateShiftForm({ ...form, ...values }, now));
    }
});
