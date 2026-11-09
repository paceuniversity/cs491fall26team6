kimport { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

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
