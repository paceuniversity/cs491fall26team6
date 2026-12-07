import { collection, getDocs, addDoc, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

//supplies live in the "supplies" collection, one document per item. signed in users can add supplies from inventory page, and edit or remove the ones they added.

//expected fields on each document:
//  name           string
//  type           string    (category, e.g. "PPE")
//  location       latitude / longitude numbers
//  count          number
//  minCount       number
//  expirationDate timestamp (or a "YYYY-MM-DD" string)
//  createdAt      timestamp set by the server when the supply was donated (missing on older supplies)

//turn a Firestore timestamp or date into a "YYYY-MM-DD" string in local time
//returns null if
//the value is missing or not a date.
function toDateString(value) {
    if (!value) return null;
    if (typeof value === "string") {
        return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
    }
    const date = typeof value.toDate === "function" ? value.toDate() : value;
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

//turns latitude, longitude into a plain object of numbers.
//returns null if either coordinate is missing or not a number.
function toLocation(value) {
    if (!value) return null;
    const latitude = Number(value.latitude);
    const longitude = Number(value.longitude);
    return Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
}

function toNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
}

//clean up one supply document so hand-entered data (counts saved as text, dates saved as timestamps).
function toSupply(snapshot) {
    const data = snapshot.data();
    return {
        ...data,
        id: snapshot.id,
        name: typeof data.name === "string" ? data.name : "",
        type: typeof data.type === "string" ? data.type : "",
        location: toLocation(data.location),
        count: toNumber(data.count),
        minCount: toNumber(data.minCount),
        expirationDate: toDateString(data.expirationDate),
        createdAt: typeof data.createdAt?.toDate === "function" ? data.createdAt.toDate() : null,
    };
}

//read every supply, sorted by name.
export const getAllSupplies = async () => {
    const snapshot = await getDocs(collection(db, "supplies"));
    return snapshot.docs
        .map(toSupply)
        .sort((a, b) => a.name.localeCompare(b.name));
}

//clean up the form values shared by adding and editing a supply
function toSupplyFields({ name, type, count, minCount, expirationDate, location }) {
    return {
        name: name.trim(),
        type: type.trim(),
        count: toNumber(count),
        minCount: toNumber(minCount),
        expirationDate,
        location: toLocation(location),
    };
}

//add new supply document. returns in the same shape as getAllSupplies()
export const addSupply = async (uid, fields) => {
    const supply = { ...toSupplyFields(fields), createdBy: uid };
    const ref = await addDoc(collection(db, "supplies"), { ...supply, createdAt: serverTimestamp() });
    return { ...supply, id: ref.id, createdAt: new Date() };
}

//change the fields of an existing supply, e.g. to fix a wrong expiration date.
//createdBy and createdAt are left as they are. returns the cleaned fields that were saved.
//firestore rules only allow this for the user whose uid matches the supply's createdBy.
export const updateSupply = async (supplyId, fields) => {
    if (!supplyId) throw new Error("updateSupply needs a supply id");
    const changes = toSupplyFields(fields);
    await updateDoc(doc(db, "supplies", supplyId), changes);
    return changes;
}

//permanently delete one supply document by its id (the same id getAllSupplies() returns).
//firestore rules only allow this for the user whose uid matches the supply's createdBy.
export const removeSupply = async (supplyId) => {
    if (!supplyId) throw new Error("removeSupply needs a supply id");
    await deleteDoc(doc(db, "supplies", supplyId));
}
