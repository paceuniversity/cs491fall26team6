import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

// Profiles live in the "users" collection, one document per account, keyed by the Firebase Auth user ID.
export const doCreateUserProfile = (uid, profile) => {
    return setDoc(doc(db, "users", uid), {
        ...profile,
        dateJoined: serverTimestamp(),
    });
}
