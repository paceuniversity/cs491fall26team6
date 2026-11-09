import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    increment,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where
} from "firebase/firestore";
import { db } from "../firebase/firebase";

// Shifts live in the "shifts" collection; signups link a volunteer to a shift.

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
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Sign a volunteer up for a shift: create a signup doc and bump the count.
async function signUpForShift(shift, user) {
  await addDoc(collection(db, "signups"), {
    shiftId: shift.id,
    shiftTitle: shift.title,
    volunteerId: user.uid,
    volunteerName: user.displayName || user.email || "Volunteer",
    status: "scheduled",
    signedUpAt: serverTimestamp(),
  });

  await updateDoc(doc(db, "shifts", shift.id), {
    signedUpCount: increment(1),
  });
}

// Which shifts has this volunteer signed up for?
// Returns a map of shiftId -> signupDocId so we can cancel later.
async function getMySignups(volunteerId) {
  const q = query(
    collection(db, "signups"),
    where("volunteerId", "==", volunteerId)
  );
  const snapshot = await getDocs(q);
  const map = {};
  snapshot.docs.forEach((d) => {
    map[d.data().shiftId] = d.id;
  });
  return map;
}

// Cancel a signup: delete the signup doc and free up the spot.
async function cancelSignup(shiftId, signupId) {
  await deleteDoc(doc(db, "signups", signupId));
  await updateDoc(doc(db, "shifts", shiftId), {
    signedUpCount: increment(-1),
  });
}

// Export all helpers so components can call them.
export { cancelSignup, getMySignups, getOpenShifts, signUpForShift };

