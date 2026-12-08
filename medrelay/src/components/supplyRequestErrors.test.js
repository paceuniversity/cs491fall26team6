import assert from "node:assert/strict";
import test from "node:test";
import { getSupplyRequestErrorMessage } from "./supplyRequestErrors.js";

test("permission errors explain that published rules can block an owner's edit", () => {
    for (const action of ["edit", "undo"]) {
        const message = getSupplyRequestErrorMessage({ code: "firestore/permission-denied" }, action);
        assert.match(message, /access was denied/);
        assert.match(message, /publish the latest supply-request rules/);
    }
});

test("missing records and expired sessions keep actionable messages", () => {
    assert.match(getSupplyRequestErrorMessage({ code: "not-found" }, "edit"), /no longer exists/);
    assert.match(getSupplyRequestErrorMessage({ code: "unauthenticated" }, "edit"), /sign in again/);
});
