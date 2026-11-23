import { Bytes, doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

// Organization verification.
//
// An organization proves it is real by uploading two documents. The files are saved inside
// Firestore, one database document per file, because Firebase Storage needs a paid plan.
// A Firestore document cannot be larger than about 1 MB, so each file is limited to 900 KB.
//
// Where things are saved, all keyed by the account's user ID:
//   users/{uid}.verificationStatus     "pending", "verified" or "rejected". Public, shown as a badge.
//   verifications/{uid}                when it was submitted, and a list describing the two files. Private.
//   verifications/{uid}/files/{type}   the files themselves. Private.

// The two documents an organization has to upload.
export const VERIFICATION_DOCUMENTS = [
    { type: "registrationCertificate", label: "Registration certificate" },
    { type: "taxId", label: "Tax ID document" },
];

// Display names for the verificationStatus values saved on a profile.
export const VERIFICATION_STATUS_LABELS = {
    pending: "Pending",
    verified: "Verified",
    rejected: "Rejected",
};

export const MAX_DOCUMENT_BYTES = 900 * 1024;
export const ALLOWED_DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"];

// Checks one chosen file before uploading. Returns a message to show the user,
// or an empty string when the file is fine.
export function checkDocumentFile(file) {
    if (!file) return "Please choose a file.";
    if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) return "The file must be a PDF, JPG or PNG.";
    if (file.size === 0) return "That file is empty.";
    if (file.size > MAX_DOCUMENT_BYTES) return "The file must be 900 KB or smaller.";
    return "";
}

// Saves both documents, the verification record and the "pending" status in one batch, so
// either everything is saved or nothing is. files is an object with one File per document
// type: { registrationCertificate: File, taxId: File }. Throws if anything fails.
export const submitVerification = async (uid, files) => {
    const batch = writeBatch(db);
    const documents = [];

    for (const { type } of VERIFICATION_DOCUMENTS) {
        const file = files[type];
        const bytes = new Uint8Array(await file.arrayBuffer());
        const name = file.name.slice(0, 200);
        batch.set(doc(db, "verifications", uid, "files", type), {
            name,
            contentType: file.type,
            size: bytes.length,
            data: Bytes.fromUint8Array(bytes),
            uploadedAt: serverTimestamp(),
        });
        documents.push({ type, name, contentType: file.type, size: bytes.length });
    }

    batch.set(doc(db, "verifications", uid), { submittedAt: serverTimestamp(), documents });
    batch.update(doc(db, "users", uid), { verificationStatus: "pending" });
    await batch.commit();
}

// Read one account's verification record. Returns null if they never submitted one.
// Only the account itself and administrators are allowed to read it.
export const getVerificationRecord = async (uid) => {
    const snapshot = await getDoc(doc(db, "verifications", uid));
    return snapshot.exists() ? { ...snapshot.data(), uid: snapshot.id } : null;
}

// Load one uploaded document and return a link the browser can open, with its file name.
// Returns null if that document was never uploaded.
export const getVerificationDocumentUrl = async (uid, type) => {
    const snapshot = await getDoc(doc(db, "verifications", uid, "files", type));
    if (!snapshot.exists()) return null;
    const { data, contentType, name } = snapshot.data();
    const blob = new Blob([data.toUint8Array()], { type: contentType });
    return { url: URL.createObjectURL(blob), name };
}
