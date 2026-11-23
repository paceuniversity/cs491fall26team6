import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { doRefreshEmailVerified, doRenewTokenIfVerified } from "../../firebase/auth";
import { auth } from "../../firebase/firebase";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [userLoggedIn, setUserLoggedIn] = useState(false);
    const [emailVerified, setEmailVerified] = useState(false);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            // Make sure a verified user's sign-in token says "verified" before any page asks
            // the database for data. If the renewal fails, carry on and let the pages report it.
            try {
                await doRenewTokenIfVerified(user);
            } catch (err) {
                console.error("Error renewing the sign-in token:", err);
            }
            // Ignore this result if someone signed in or out while we were waiting.
            if (auth.currentUser?.uid !== user?.uid) return;

            setCurrentUser(user);
            setUserLoggedIn(Boolean(user));
            setEmailVerified(Boolean(user?.emailVerified));
            setLoading(false);
        }, () => {
            setAuthError('Unable to check your sign-in status. Please reload the page to try again.');
            setLoading(false);
        })
        return unsubscribe;
    }, [])

    // Checks with Firebase whether the signed-in user has verified their email yet, and lets
    // the rest of the app know. Returns true or false.
    async function refreshEmailVerified() {
        const verified = await doRefreshEmailVerified();
        setEmailVerified(verified);
        return verified;
    }

    const value = {
        currentUser,
        userLoggedIn,
        emailVerified,
        refreshEmailVerified,
        loading
    }

    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <p role="status" className="p-4">Checking sign-in status...</p>
            ) : authError ? (
                <p role="alert" className="p-4 text-danger">{authError}</p>
            ) : children}
        </AuthContext.Provider>
    )
}

