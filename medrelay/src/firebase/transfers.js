import { collection, doc, getDocs, orderBy, query, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

//transfers live in the "transfers" collection, one document per shipment of a supply from one
//organization to another. they are a permanent record: the app can add them but never edit or delete them.

//fields on each document:
//  supplyId          string    id of the supply in the "supplies" collection
//  supplyName        string    copied from the supply, so the record still reads right if the supply is removed later
//  supplyType        string
//  quantity          number    how many were sent
//  fromUid           string    user id of the sender (must own the supply)
//  fromOrganization  string
//  toUid             string    user id of the receiving account
//  toOrganization    string
//  note              string    optional, e.g. a tracking number
//  sentAt            timestamp set by the server

function toDate(value) {
    if (!value) return null;
    const date = typeof value.toDate === "function" ? value.toDate() : value;
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
}

function toTransfer(snapshot) {
    const data = snapshot.data();
    return {
        ...data,
        id: snapshot.id,
        quantity: Number(data.quantity) || 0,
        note: typeof data.note === "string" ? data.note : "",
        sentAt: toDate(data.sentAt),
    };
}

//read every transfer, newest first.
export const getAllTransfers = async () => {
    const snapshot = await getDocs(query(collection(db, "transfers"), orderBy("sentAt", "desc")));
    return snapshot.docs.map(toTransfer);
}

//send part (or all) of a supply to another organization.
//the transfer record and the lower supply count are saved together, so one is never saved without the other.
//returns the new transfer in the same shape as getAllTransfers().
export const recordTransfer = async ({ supply, quantity, from, to, note = "" }) => {
    const amount = Number(quantity);
    if (!supply?.id) throw new Error("recordTransfer needs a supply");
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("Quantity must be a whole number above zero.");
    if (amount > supply.count) throw new Error("Cannot send more than is in stock.");
    if (!from?.uid || !to?.uid) throw new Error("recordTransfer needs a sender and a recipient");
    if (from.uid === to.uid) throw new Error("Cannot send a supply to yourself.");

    const transferRef = doc(collection(db, "transfers"));
    const transfer = {
        supplyId: supply.id,
        supplyName: supply.name,
        supplyType: supply.type,
        quantity: amount,
        fromUid: from.uid,
        fromOrganization: from.organization,
        toUid: to.uid,
        toOrganization: to.organization,
        note: note.trim(),
    };
    const remaining = supply.count - amount;

    const batch = writeBatch(db);
    batch.set(transferRef, { ...transfer, sentAt: serverTimestamp() });
    batch.update(doc(db, "supplies", supply.id), { count: remaining });
    await batch.commit();

    return { ...transfer, id: transferRef.id, sentAt: new Date(), remaining };
}

//the name to show for an account on a transfer: its organization, or the person's name if it has none.
export const organizationName = (profile) =>
    profile?.organization?.trim() || profile?.name?.trim() || "Unknown organization";
