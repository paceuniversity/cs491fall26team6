import { collection, query, where, orderBy, getDocs, doc, runTransaction, serverTimestamp, deleteField
} from "firebase/firestore";
import { db } from "../firebase/firebase";

// Fetch open shifts, optionally filtered by category type.
async function getOpenShifts(type) {
const base = collection(db, "shifts");
const q = type
? query(
    base,
    where("status", "==", "open"),
    where("type", "==", type),
    orderBy("startTime", "asc")
    )
: query(base, where("status", "==", "open"), orderBy("startTime", "asc"));

const snapshot = await getDocs(q);
return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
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
const count = data.signedUpCount ?? 0;
if (!Number.isInteger(count) || count < 0 || !Number.isInteger(data.capacity) || count >= data.capacity) {
    throw new Error("This shift has no available spots.");
}
transaction.set(signupRef, {
    shiftId: shift.id,
    shiftTitle: data.title,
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


export { cancelSignup, completeSignup, getMySignupRecords, getMySignups, getOpenShifts, signUpForShift, undoCompleteSignup };

