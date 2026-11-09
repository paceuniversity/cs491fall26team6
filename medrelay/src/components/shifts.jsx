import {
    addDoc,
    collection,
    doc,
    getDocs,
    increment,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where,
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

// Which shift IDs has this volunteer already signed up for?
async function getMySignupShiftIds(volunteerId) {
  const q = query(
    collection(db, "signups"),
    where("volunteerId", "==", volunteerId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data().shiftId);
}

// Export all helpers so components can call them.
export { getMySignupShiftIds, getOpenShifts, signUpForShift };

