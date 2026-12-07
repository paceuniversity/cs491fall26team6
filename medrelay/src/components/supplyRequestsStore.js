import { collection, deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";

import { createTransportShift } from "./transportShifts.js";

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
                confirmedAt: data.confirmedAt?.toDate?.() ?? null,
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
    const requestRef = doc(collection(db, "request"));
    const batch = writeBatch(db);
    batch.set(requestRef, {
        name: name.trim(),
        quantity,
        urgency,
        status: "pending",
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
    });
    batch.set(doc(db, "shifts", `request-${requestRef.id}`),
        createTransportShift({ id: requestRef.id, name: name.trim() }));
    await batch.commit();
    return requestRef;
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

export async function setSupplyRequestCompleted(id, completed) {
    if (!auth.currentUser) throw new Error("Sign in to update requests.");
    return updateDoc(doc(db, "request", id), completed ? {
        status: "completed",
        confirmedBy: auth.currentUser.uid,
        confirmedAt: serverTimestamp(),
    } : {
        status: "pending",
        confirmedBy: deleteField(),
        confirmedAt: deleteField(),
    });
}
