import { addDoc, collection, onSnapshot, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";

const urgencyRank = { high: 0, medium: 1, low: 2 };

// Both pages listen to the same collection, including changes from other accounts.
export function subscribeToSupplyRequests(onChange, onError) {
    return onSnapshot(collection(db, "request"), (snapshot) => {
        const requests = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                ...data,
                id: doc.id,
                createdAt: data.createdAt?.toDate?.() ?? null,
            };
        }).sort((a, b) =>
            (urgencyRank[a.urgency] ?? 3) - (urgencyRank[b.urgency] ?? 3)
            || (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
        );
        onChange(requests);
    }, onError);
}

export async function createSupplyRequest({ name, quantity, urgency }) {
    if (!auth.currentUser) throw new Error("Sign in to request supplies.");
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120
        || !Number.isSafeInteger(quantity) || quantity < 1
        || !Object.hasOwn(urgencyRank, urgency)) {
        throw new Error("Enter a valid supply name, quantity, and urgency.");
    }
    return addDoc(collection(db, "request"), {
        name: name.trim(),
        quantity,
        urgency,
        status: "pending",
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
    });
}
