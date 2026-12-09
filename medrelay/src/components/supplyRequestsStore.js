import { validatePickupDetails } from "./pickupDetails.js";
import { Timestamp, runTransaction, collection, deleteDoc, deleteField, doc, onSnapshot, serverTimestamp, updateDoc, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase/firebase";

import { validateSupplyRequest } from "./supplyRequestForm.js";
import { createTransportShift } from "./transportShifts.js";

const urgencyRank = { high: 0, medium: 1, low: 2 };

// Both pages listen to the same collection, including changes from other accounts.
export function subscribeToSupplyRequests(onChange, onError) {
    // includeMetadataChanges also tells us when a request saved offline reaches the server.
    return onSnapshot(collection(db, "request"), { includeMetadataChanges: true }, (snapshot) => {
        const requests = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                ...data,
                id: doc.id,
                createdAt: data.createdAt?.toDate?.() ?? null,
                confirmedAt: data.confirmedAt?.toDate?.() ?? null,
                // True while a new request is saved on this device but has not reached the server yet.
                waitingToSend: doc.metadata.hasPendingWrites && !data.createdAt,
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
    const saved = batch.commit();
    // Offline, the request is saved on this device and Firestore sends it when the connection
    // returns, so do not wait for the server here. It also survives closing the tab.
    const waitingToSend = !navigator.onLine;
    if (waitingToSend) {
        saved.catch((error) => console.error("A supply request saved offline was not accepted:", error));
    } else {
        await saved;
    }
    return { id: requestRef.id, waitingToSend };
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

// A transaction prevents two donors from claiming the same request.
export async function markSupplyAvailable(id, form) {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("Sign in as a donor to confirm supplies.");
    const values = validatePickupDetails(form);
    const ref = doc(db, "request", id);
    await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref);
        if (!snapshot.exists() || snapshot.data().status !== "pending") throw new Error("This request is no longer pending.");
        const donor = snapshot.data().availableBy;
        if (donor && donor !== uid) throw new Error("Another donor has already confirmed these supplies.");
        transaction.update(ref, { ...values, pickupReadyAt: Timestamp.fromDate(values.pickupReadyAt), availableBy: uid, availableAt: serverTimestamp() });
    });
}
