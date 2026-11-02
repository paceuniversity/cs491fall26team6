import { onAuthStateChanged } from "firebase/auth";
import React, { useContext, useEffect, useState } from "react";
import { auth } from "../../firebase/firebase";

const AuthContext = React.createContext();

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [userLoggedIn, setUserLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
            setUserLoggedIn(Boolean(user));
            setLoading(false);
        }, () => {
            setAuthError('Unable to check your sign-in status. Please reload the page to try again.');
            setLoading(false);
        })
        return unsubscribe;
    }, [])

    const value = {
        currentUser,
        userLoggedIn,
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

