import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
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

function validateRequest({ name, quantity, urgency }) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120
        || !Number.isSafeInteger(quantity) || quantity < 1
        || !Object.hasOwn(urgencyRank, urgency)) {
        throw new Error("Enter a valid supply name, quantity, and urgency.");
    }
}

export async function createSupplyRequest({ name, quantity, urgency }) {
    if (!auth.currentUser) throw new Error("Sign in to request supplies.");
    validateRequest({ name, quantity, urgency });
    return addDoc(collection(db, "request"), {
        name: name.trim(),
        quantity,
        urgency,
        status: "pending",
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
    });
}

export async function updateSupplyRequest(id, { name, quantity, urgency }) {
    if (!auth.currentUser) throw new Error("Sign in to edit requests.");
    validateRequest({ name, quantity, urgency });
    // Firestore rules enforce ownership; preserve the author, status and submission date.
    return updateDoc(doc(db, "request", id), { name: name.trim(), quantity, urgency });
}

export async function undoSupplyRequest(id) {
    if (!auth.currentUser) throw new Error("Sign in to undo requests.");
    return deleteDoc(doc(db, "request", id));
}
