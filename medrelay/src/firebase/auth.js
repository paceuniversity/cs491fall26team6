import { auth, clearOfflineData, finishPendingSaves } from "./firebase";

import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

export const doSignInWithGoogle = () => {
    return signInWithPopup(auth, new GoogleAuthProvider());
}

export const doCreateUserWithEmailAndPassword = async (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
}

export const doSignInWithEmailAndPassword = async (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
}

// Signs the user out, removes the copy of their data saved on this device for offline use, and
// starts the app again clean. Offline, anything not sent yet would be removed with the copy, so
// the user is asked first.
export const doSignOut = async () => {
    if (!navigator.onLine) {
        const confirmed = window.confirm(
            "You are offline. If you sign out now, anything still waiting to send will be lost. Sign out anyway?"
        );
        if (!confirmed) return;
    } else {
        await finishPendingSaves();
    }

    await auth.signOut();
    try {
        await clearOfflineData();
    } catch (err) {
        // The copy cannot be removed while the app is open in another tab. The user is still signed out.
        console.error("Error clearing offline data:", err);
    }
    window.location.assign("/");
}

// Emails the user a link that proves the address is theirs. Firebase marks the account as
// verified once they click it.
export const doSendEmailVerification = (user) => {
    return sendEmailVerification(user);
}

// Emails a link that opens a Firebase page where the owner of this address chooses a new password.
export const doSendPasswordResetEmail = (email) => {
    return sendPasswordResetEmail(auth, email);
}

// Asks Firebase for the latest details of the signed-in account and returns true if its email
// is verified. The link in the email opens in another tab, so this page has to go and ask.
// It also renews the sign-in token, because that token is what carries "verified" to the database.
export const doRefreshEmailVerified = async () => {
    const user = auth.currentUser;
    if (!user) return false;
    await user.reload();
    await user.getIdToken(true);
    return user.emailVerified;
}

// The database rules read "verified" from the sign-in token. A token saved before the user
// verified their email still says "not verified", for up to an hour. If the account is verified
// but its saved token is out of date, this renews the token once.
export const doRenewTokenIfVerified = async (user) => {
    if (!user?.emailVerified) return;
    const token = await user.getIdTokenResult();
    if (!token.claims.email_verified) await user.getIdToken(true);
}

// Plain-English messages for the Firebase Auth error codes users are likely to hit.
const AUTH_ERROR_MESSAGES = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/missing-password": "Please enter your password.",
    "auth/missing-email": "Please enter your email address.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/user-disabled": "This account has been disabled.",
};

export const getAuthErrorMessage = (error) => {
    return AUTH_ERROR_MESSAGES[error?.code] || "Something went wrong. Please try again.";
}
