import assert from "node:assert/strict";
import test from "node:test";
import { buildOpenShifts, createTransportShift, missingTransportRequests, validateTransportDetails } from "./transportShifts.js";

const transport = { id: "request-r1", requestId: "r1", type: "Transportation", status: "open", capacity: 1, signedUpCount: 0 };
const request = { id: "r1", name: "Gloves", quantity: 20, urgency: "high", status: "pending" };

test("request edits appear in transport listings without overwriting reservations", () => {
    const [shift] = buildOpenShifts([{ ...transport, signedUpCount: 1 }], [{ ...request, name: "Masks", quantity: 50 }]);
    assert.equal(shift.title, "Transport Masks");
    assert.equal(shift.quantity, 50);
    assert.equal(shift.signedUpCount, 1);
});

test("completed and deleted requests disappear, and reopened requests return", () => {
    assert.deepEqual(buildOpenShifts([transport], [{ ...request, status: "completed" }]), []);
    assert.deepEqual(buildOpenShifts([transport], []), []);
    assert.equal(buildOpenShifts([transport], [request]).length, 1);
});

test("sample shifts remain available and category filters apply to both sources", () => {
    const sample = { id: "sample", type: "Delivery", status: "open", startTime: { toMillis: () => 1 } };
    assert.deepEqual(buildOpenShifts([transport, sample], [request], "Delivery"), [sample]);
    assert.deepEqual(buildOpenShifts([transport, sample], [request]).map((shift) => shift.id), ["sample", "request-r1"]);
    assert.deepEqual(buildOpenShifts([{ ...sample, status: "closed" }], []), []);
});


test("older pending requests get one missing shift; existing and closed shifts are preserved", () => {
    assert.deepEqual(missingTransportRequests([], [request]), [request]);
    assert.deepEqual(missingTransportRequests([transport], [request]), []);
    assert.deepEqual(missingTransportRequests([{ ...transport, status: "closed", signedUpCount: 1 }], [request]), []);
    assert.deepEqual(missingTransportRequests([], [{ ...request, status: "completed" }]), []);
    assert.deepEqual(missingTransportRequests([{ id: "request-r1" }], [request]), []);
    const created = createTransportShift(request);
    assert.equal(created.requestId, request.id);
    assert.equal(created.title, "Transport Gloves");
    assert.equal(created.signedUpCount, 0);
    assert.equal(created.capacity, 1);
    assert.equal(buildOpenShifts([{ ...created, id: "request-r1" }], [request], "Transportation").length, 1);
});

test("configured transport shows its destination and spots while keeping time TBD", () => {
    const [shift] = buildOpenShifts([{ ...transport, location: "Clinic, 12 Main St", capacity: 4, signedUpCount: 2, startTime: null }], [request]);
    assert.equal(shift.location, "Clinic, 12 Main St");
    assert.equal(shift.capacity - shift.signedUpCount, 2);
    assert.equal(shift.startTime, null);
});

test("transport details reject invalid capacity and preserve already reserved spots", () => {
    assert.deepEqual(validateTransportDetails({ location: " Clinic ", capacity: "4" }, 2), { location: "Clinic", capacity: 4 });
    for (const capacity of [0, 1, 1.5, 1001, "bad"]) {
        assert.throws(() => validateTransportDetails({ location: "Clinic", capacity }, 2));
    }
    assert.throws(() => validateTransportDetails({ location: " ", capacity: 2 }));
});

test("request location and event flow into volunteer shifts and follow request edits", () => {
    const locatedRequest = { ...request, location: "Affected area", eventTitle: "Storm" };
    const [shift] = buildOpenShifts([transport], [locatedRequest]);
    assert.equal(shift.location, "Affected area");
    assert.equal(shift.eventTitle, "Storm");
    assert.equal(shift.deliveryLocationConfirmed, false);
    const [updated] = buildOpenShifts([{ ...transport, signedUpCount: 1 }], [{ ...locatedRequest, location: "Relief center" }]);
    assert.equal(updated.location, "Relief center");
    assert.equal(updated.signedUpCount, 1);
    const [configured] = buildOpenShifts([{ ...transport, location: "Confirmed meeting point" }], [locatedRequest]);
    assert.equal(configured.location, "Confirmed meeting point");
    assert.equal(configured.requestLocation, "Affected area");
    assert.equal(configured.deliveryLocationConfirmed, true);
});
