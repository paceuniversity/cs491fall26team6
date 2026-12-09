import assert from "node:assert/strict";
import test from "node:test";
import { validatePickupDetails } from "./pickupDetails.js";
import { buildOpenShifts, validateTransportSchedule } from "./transportShifts.js";

const now = new Date("2026-12-08T12:00:00Z");
const form = { pickupLocation: "  12 Main Street  ", pickupReadyAt: "2026-12-09T12:00:00Z", pickupTimezone: "America/New_York" };

test("pickup requires a future date, address and valid timezone", () => {
    const valid = validatePickupDetails(form, now);
    assert.equal(valid.pickupLocation, "12 Main Street");
    assert.equal(valid.pickupReadyAt.toISOString(), form.pickupReadyAt.replace('Z', '.000Z'));
    for (const changes of [
        { pickupLocation: " " }, { pickupLocation: "a".repeat(201) },
        { pickupReadyAt: "invalid" }, { pickupReadyAt: "" }, { pickupReadyAt: now.toISOString() },
        { pickupReadyAt: "2026-12-01T12:00:00Z" }, { pickupTimezone: "invalid" }, { pickupTimezone: "" },
    ]) assert.throws(() => validatePickupDetails({ ...form, ...changes }, now));
});

test("donor readiness does not publish a shift; only the NGO schedule reaches volunteers", () => {
    const shift = { id: "request-r1", requestId: "r1", status: "open", type: "Transportation", startTime: null, location: "NGO clinic", capacity: 8, signedUpCount: 3 };
    const pickupReadyAt = { toMillis: () => 100 };
    const request = { id: "r1", status: "pending", name: "Gloves", availableBy: "donor", pickupReadyAt, pickupTimezone: "America/New_York", pickupLocation: "Warehouse" };
    const [result] = buildOpenShifts([shift], [request]);
    assert.equal(result.startTime, null);
    assert.equal(result.pickupLocation, "");
    assert.equal(result.location, "NGO clinic");
    assert.equal(result.timezone, undefined);
    assert.equal(result.signedUpCount, 3);
    assert.equal(result.suppliesAvailable, true);
    const scheduled = { ...shift, startTime: { toMillis: () => 200 }, timezone: "America/New_York", pickupLocation: "NGO-confirmed warehouse" };
    const [published] = buildOpenShifts([scheduled], [{ ...request, pickupReadyAt: { toMillis: () => 300 }, pickupLocation: "New warehouse" }]);
    assert.equal(published.startTime, scheduled.startTime);
    assert.equal(published.pickupLocation, "NGO-confirmed warehouse");
    assert.equal(published.timezone, "America/New_York");
    assert.deepEqual(buildOpenShifts([shift], [{ ...request, status: "completed" }]), []);
});

test("NGO scheduling requires donor readiness and cannot precede pickup availability", () => {
    const ready = { availableBy: "donor", pickupReadyAt: { toDate: () => new Date("2026-12-09T12:00:00Z") } };
    const schedule = { startTime: "2026-12-09T13:00:00Z", timezone: "America/New_York", pickupLocation: "Warehouse" };
    assert.equal(validateTransportSchedule(schedule, ready, now).startTime.toISOString(), "2026-12-09T13:00:00.000Z");
    assert.throws(() => validateTransportSchedule(schedule, {}, now));
    assert.throws(() => validateTransportSchedule({ ...schedule, startTime: "2026-12-09T11:00:00Z" }, ready, now));
    assert.throws(() => validateTransportSchedule({ ...schedule, pickupLocation: " " }, ready, now));
    assert.throws(() => validateTransportSchedule({ ...schedule, startTime: "bad" }, ready, now));
    assert.deepEqual(validateTransportSchedule({ startTime: "" }, {}, now), { startTime: null, timezone: "", pickupLocation: "" });
});
