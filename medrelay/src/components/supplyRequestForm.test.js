import assert from "node:assert/strict";
import test from "node:test";
import { validateSupplyRequest } from "./supplyRequestForm.js";

const form = { name: " Gloves ", quantity: 20, urgency: "high", location: " Community clinic " };

test("manual requests save a location without requiring a map event", () => {
    assert.deepEqual(validateSupplyRequest(form), {
        name: "Gloves", quantity: 20, urgency: "high", location: "Community clinic", eventId: "", eventTitle: "",
    });
});

test("requests retain their selected event and manually entered location", () => {
    const result = validateSupplyRequest({ ...form, eventId: "eonet-1", eventTitle: "Storm", location: "Relief center" });
    assert.equal(result.eventId, "eonet-1");
    assert.equal(result.eventTitle, "Storm");
    assert.equal(result.location, "Relief center");
});

test("invalid request fields and oversized location metadata are rejected", () => {
    for (const values of [{ location: " " }, { location: "x".repeat(201) }, { location: null },
        { eventId: "x".repeat(121) }, { eventTitle: "x".repeat(301) }, { eventTitle: {} },
        { name: "" }, { quantity: 0 }, { quantity: 1.5 }, { urgency: "invalid" }]) {
        assert.throws(() => validateSupplyRequest({ ...form, ...values }));
    }
});
