import { collection, deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";

import { validateSupplyRequest } from "./supplyRequestForm.js";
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

export async function createSupplyRequest(form) {
    if (!auth.currentUser) throw new Error("Sign in to request supplies.");
    const values = validateSupplyRequest(form);
    const requestRef = doc(collection(db, "request"));
    const batch = writeBatch(db);
    batch.set(requestRef, {
        ...values,
        status: "pending",
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
    });
    batch.set(doc(db, "shifts", `request-${requestRef.id}`),
        createTransportShift({ id: requestRef.id, name: values.name }));
    await batch.commit();
    return requestRef;
}

export async function updateSupplyRequest(id, form) {
    if (!auth.currentUser) throw new Error("Sign in to edit requests.");
    const values = validateSupplyRequest(form);
    // Firestore rules enforce ownership; preserve the author, status and submission date.
    return updateDoc(doc(db, "request", id), values);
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
