import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
    clearIndexedDbPersistence,
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
    terminate,
    waitForPendingWrites,
} from "firebase/firestore";

// The Firebase config is read from environment variables instead of being written here.
// On your own computer they live in medrelay/.env.local (copy .env.example to make one).
// On the deployed site they are set in the Vercel project settings.
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Stop with a clear message if a value is missing, instead of a confusing Firebase error later.
const requiredKeys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
const missingKeys = requiredKeys.filter((key) => !firebaseConfig[key]);
if (missingKeys.length > 0) {
    throw new Error(
        `Firebase config is missing: ${missingKeys.join(", ")}. ` +
        "Copy medrelay/.env.example to medrelay/.env.local, fill in the values, and restart the dev server."
    );
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Offline storage: Firestore keeps a copy on this device of everything the user has loaded.
// With no connection, pages still show that copy, and changes made offline are sent when the
// connection returns. It is shared by every open tab. If the browser does not allow it (some
// private windows do not), Firestore carries on without the saved copy.
const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// Waits until changes that are still on their way to the server have arrived, but never longer
// than five seconds. Used before signing out, so a save made a moment earlier is not lost.
export const finishPendingSaves = () => {
    return Promise.race([
        waitForPendingWrites(db),
        new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
}

// Removes the saved copy from this device, so the next person to use this computer cannot see
// what the last user loaded. Firestore has to be shut down first, so the page must be reloaded
// straight afterwards (doSignOut does that).
export const clearOfflineData = async () => {
    await terminate(db);
    await clearIndexedDbPersistence(db);
}

export { app, auth, db };
