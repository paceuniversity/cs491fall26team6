import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

// Display names for the accountType values saved on each profile.
export const ACCOUNT_TYPE_LABELS = {
    hospital: "Hospital",
    ngo: "NGO",
    donor: "Donor",
    volunteer: "Volunteer",
};

// Profiles live in the "users" collection, one document per account, keyed by the Firebase Auth user ID.
export const doCreateUserProfile = (uid, profile) => {
    return setDoc(doc(db, "users", uid), {
        ...profile,
        dateJoined: serverTimestamp(),
    });
}

// Read one profile by account ID. Returns null if that account has no profile saved yet.
export const getUserProfile = async (uid) => {
    const snapshot = await getDoc(doc(db, "users", uid));
    return snapshot.exists() ? { ...snapshot.data(), uid: snapshot.id } : null;
}

// Read every profile, sorted by name, for the People page.
export const getAllUserProfiles = async () => {
    const snapshot = await getDocs(collection(db, "users"));
    return snapshot.docs
        .map((d) => ({ ...d.data(), uid: d.id }))
        .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
}

// Save changes to an existing profile. Only the fields passed in are changed.
export const doUpdateUserProfile = (uid, changes) => {
    return updateDoc(doc(db, "users", uid), changes);
}
