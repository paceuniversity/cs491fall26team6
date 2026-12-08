import { addDoc, Timestamp, collection, query, where, onSnapshot, getDocs, doc, runTransaction, serverTimestamp, deleteField
} from "firebase/firestore";
import { buildOpenShifts, createTransportShift, missingTransportRequests, validateTransportSchedule, validateTransportDetails } from "./transportShifts.js";
import { auth, db } from "../firebase/firebase";
import { validateShiftForm } from "./shiftForm.js";

export async function createVolunteerShift(form, timezone) {
    if (!auth.currentUser) throw new Error("Sign in to add a shift.");
    const values = validateShiftForm(form);
    return addDoc(collection(db, "shifts"), {
        ...values,
        startTime: Timestamp.fromDate(values.startTime),
        endTime: Timestamp.fromDate(values.endTime),
        timezone,
        status: "open",
        signedUpCount: 0,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
    });
}

export async function updateRequestTransport(requestId, values) {
    if (!auth.currentUser) throw new Error("Sign in to update transport details.");
    await ensureTransportShift(requestId);
    const shiftRef = doc(db, "shifts", `request-${requestId}`);
    await runTransaction(db, async (transaction) => {
        const shift = await transaction.get(shiftRef);
        const request = await transaction.get(doc(db, "request", requestId));
        if (!request.exists() || request.data().status !== "pending" || !shift.exists()) {
            throw new Error("This request is no longer pending. Refresh the request list.");
        }
        const details = validateTransportDetails(values, shift.data().signedUpCount ?? 0);
        const schedule = validateTransportSchedule(values, request.data());
        transaction.update(shiftRef, { ...details, ...schedule, startTime: schedule.startTime ? Timestamp.fromDate(schedule.startTime) : null });
    });
}

// Listen to both collections so request edits and receipts update available shifts.
function subscribeToOpenShifts(type, onChange, onError) {
let shifts;
let requests;
let active = true;
const initializing = new Set();
function emit() {
    if (!active || !shifts || !requests) return;
    onChange(buildOpenShifts(shifts, requests, type));
    for (const request of missingTransportRequests(shifts, requests)) {
        if (initializing.has(request.id)) continue;
        initializing.add(request.id);
        ensureTransportShift(request.id).catch((error) => {
            if (active) onError(error);
        });
    }
}
// Include closed shifts so historical records are never recreated or reset.
const stopShifts = onSnapshot(collection(db, "shifts"), (snapshot) => {
    shifts = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
    emit();
}, onError);
const stopRequests = onSnapshot(collection(db, "request"), (snapshot) => {
    requests = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
    emit();
}, onError);
return () => { active = false; stopShifts(); stopRequests(); };
}

// Old requests predate automatic shift creation. Concurrent viewers safely share
// the same deterministic shift; existing reservations are never overwritten.
async function ensureTransportShift(requestId) {
const shiftRef = doc(db, "shifts", `request-${requestId}`);
const requestRef = doc(db, "request", requestId);
await runTransaction(db, async (transaction) => {
    const shiftSnapshot = await transaction.get(shiftRef);
    const requestSnapshot = await transaction.get(requestRef);
    if (shiftSnapshot.exists() || !requestSnapshot.exists()
        || requestSnapshot.data().status !== "pending") return;
    transaction.set(shiftRef, createTransportShift({ ...requestSnapshot.data(), id: requestId }));
});
}

// Stable IDs prevent concurrent requests from creating duplicate signups.
async function signUpForShift(shift, user) {
const shiftRef = doc(db, "shifts", shift.id);
const signupRef = doc(db, "signups", `${encodeURIComponent(shift.id)}:${encodeURIComponent(user.uid)}`);
// Preserve compatibility with existing signups that used random document IDs.
const existing = await getMySignups(user.uid);
if (existing[shift.id]) return;

await runTransaction(db, async (transaction) => {
const shiftSnapshot = await transaction.get(shiftRef);
const signupSnapshot = await transaction.get(signupRef);
if (signupSnapshot.exists()) return;
if (!shiftSnapshot.exists() || shiftSnapshot.data().status !== "open") {
    throw new Error("This shift is no longer open for sign-up.");
}
const data = shiftSnapshot.data();
let linkedRequest;
if (data.requestId) {
    const requestSnapshot = await transaction.get(doc(db, "request", data.requestId));
    if (!requestSnapshot.exists() || requestSnapshot.data().status !== "pending") {
        throw new Error("This supply request is no longer awaiting transport.");
    }
    linkedRequest = requestSnapshot.data();
}
const count = data.signedUpCount ?? 0;
if (!Number.isInteger(count) || count < 0 || !Number.isInteger(data.capacity) || count >= data.capacity) {
    throw new Error("This shift has no available spots.");
}
transaction.set(signupRef, {
    shiftId: shift.id,
    shiftTitle: linkedRequest ? `Transport ${linkedRequest.name}` : data.title,
    volunteerId: user.uid,
    volunteerName: user.displayName || user.email || "Volunteer",
    status: "scheduled",
    signedUpAt: serverTimestamp(),
});
transaction.update(shiftRef, { signedUpCount: count + 1 });
});
}

async function getMySignupRecords(volunteerId) {
const snapshot = await getDocs(query(
collection(db, "signups"),
where("volunteerId", "==", volunteerId)
));
return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }))
.sort((a, b) => (b.signedUpAt?.toMillis?.() ?? 0) - (a.signedUpAt?.toMillis?.() ?? 0));
}

async function getMySignups(volunteerId) {
const records = await getMySignupRecords(volunteerId);
return Object.fromEntries(records.map((record) => [record.shiftId, record.id]));
}

// Completion preserves the signup as a record and does not reopen its spot.
async function completeSignup(signupId, volunteerId) {
const signupRef = doc(db, "signups", signupId);
await runTransaction(db, async (transaction) => {
const snapshot = await transaction.get(signupRef);
if (!snapshot.exists()) throw new Error("This signup no longer exists. Reload your records.");
const signup = snapshot.data();
if (signup.volunteerId !== volunteerId) throw new Error("This signup does not belong to you.");
if (signup.status === "completed") return;
if (signup.status !== "scheduled") throw new Error("Only scheduled signups can be marked complete.");
transaction.update(signupRef, { status: "completed", completedAt: serverTimestamp() });
});
}

// Undo completion while keeping the volunteer's reserved spot.
async function undoCompleteSignup(signupId, volunteerId) {
const signupRef = doc(db, "signups", signupId);
await runTransaction(db, async (transaction) => {
const snapshot = await transaction.get(signupRef);
if (!snapshot.exists()) throw new Error("This signup no longer exists. Reload your records.");
const signup = snapshot.data();
if (signup.volunteerId !== volunteerId) throw new Error("This signup does not belong to you.");
if (signup.status === "scheduled") return;
if (signup.status !== "completed") throw new Error("Only completed signups can be restored.");
transaction.update(signupRef, { status: "scheduled", completedAt: deleteField() });
});
}

// Delete the signup and restore its spot together, at most once.
async function cancelSignup(shiftId, signupId, volunteerId) {
const signupRef = doc(db, "signups", signupId);
const shiftRef = doc(db, "shifts", shiftId);
await runTransaction(db, async (transaction) => {
const signupSnapshot = await transaction.get(signupRef);
if (!signupSnapshot.exists()) return;
const signup = signupSnapshot.data();
if (signup.shiftId !== shiftId || signup.volunteerId !== volunteerId) {
    throw new Error("This signup does not belong to you or this shift.");
}
if (signup.status !== "scheduled") {
    throw new Error("Only scheduled signups can be canceled.");
}
const shiftSnapshot = await transaction.get(shiftRef);
if (shiftSnapshot.exists()) {
    const count = shiftSnapshot.data().signedUpCount ?? 0;
    if (!Number.isInteger(count) || count < 0) {
    throw new Error("This shift's availability needs to be corrected before cancellation.");
    }
    transaction.update(shiftRef, { signedUpCount: Math.max(0, count - 1) });
}
transaction.delete(signupRef);
});
}


export { cancelSignup, completeSignup, getMySignupRecords, getMySignups, subscribeToOpenShifts, signUpForShift, undoCompleteSignup };

