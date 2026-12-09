import {
    addDoc,
    Bytes,
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    orderBy,
    query,
    serverTimestamp,
    where,
    writeBatch,
} from "firebase/firestore";
import { auth, db } from "./firebase";

// Organization verification.
//
// An organization proves it is real by uploading two documents. The files are saved inside
// Firestore, one database document per file, because Firebase Storage needs a paid plan.
// A Firestore document cannot be larger than about 1 MB, so each file is limited to 900 KB.
//
// Where things are saved, all keyed by the account's user ID:
//   users/{uid}.verificationStatus     "pending", "verified" or "rejected". Public, shown as a badge.
//   verifications/{uid}                when it was submitted, and a list describing the two files. Private.
//   verifications/{uid}/files/{type}   the files themselves. Private. Removed once an administrator decides.
//   admins/{uid}                       marks an administrator. Added by hand in the Firebase console.
//   verificationLogs/{id}              who opened or decided on which organization, and when. Administrators only.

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
    // Only ever hand the browser a PDF or an image, whatever type was saved with the file.
    const blobType = ALLOWED_DOCUMENT_TYPES.includes(contentType) ? contentType : "application/octet-stream";
    const blob = new Blob([data.toUint8Array()], { type: blobType });
    return { url: URL.createObjectURL(blob), name };
}

// Is this account an administrator? Administrators have a document in the "admins" collection
// under their own user ID. Those documents are added by hand in the Firebase console.
export const isAdministrator = async (uid) => {
    const snapshot = await getDoc(doc(db, "admins", uid));
    return snapshot.exists();
}

// Every profile whose organization is waiting for review, sorted by organization name.
export const getPendingOrganizations = async () => {
    const pending = query(collection(db, "users"), where("verificationStatus", "==", "pending"));
    const snapshot = await getDocs(pending);
    return snapshot.docs
        .map((d) => ({ ...d.data(), uid: d.id }))
        .sort((a, b) => (a.organization || "").localeCompare(b.organization || ""));
}

// One entry for the verification log: which administrator did what, for which organization,
// and when. action is "viewed", "verified" or "rejected". The security rules only accept an
// entry under the signed-in administrator's own user ID, and entries can never be changed.
function newLogEntry(organizationId, action) {
    return {
        adminId: auth.currentUser.uid,
        organizationId,
        action,
        at: serverTimestamp(),
    };
}

// Record that the signed-in administrator opened an organization's documents.
export const logDocumentsViewed = (organizationId) => {
    return addDoc(collection(db, "verificationLogs"), newLogEntry(organizationId, "viewed"));
}

// Display names for the actions saved in the verification log.
export const VERIFICATION_LOG_ACTION_LABELS = {
    viewed: "Opened documents",
    verified: "Marked verified",
    rejected: "Marked rejected",
};

// The 50 most recent entries of the verification log, newest first. The security rules only
// allow administrators to read it.
export const getVerificationLog = async () => {
    const recent = query(collection(db, "verificationLogs"), orderBy("at", "desc"), limit(50));
    const snapshot = await getDocs(recent);
    return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
}

// Mark an organization "verified" or "rejected", and record when. The two uploaded files are
// removed in the same save, because they are not needed once the review is done. Their names
// stay in the verification record. The decision is also written to the verification log.
// The security rules only allow administrators to do this.
export const reviewOrganization = (uid, decision) => {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid), {
        verificationStatus: decision,
        verificationReviewedAt: serverTimestamp(),
    });
    for (const { type } of VERIFICATION_DOCUMENTS) {
        batch.delete(doc(db, "verifications", uid, "files", type));
    }
    batch.set(doc(collection(db, "verificationLogs")), newLogEntry(uid, decision));
    return batch.commit();
}
