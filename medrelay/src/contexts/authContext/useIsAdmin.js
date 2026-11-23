import { useEffect, useState } from "react";
import { isAdministrator } from "../../firebase/verification";
import { useAuth } from "./useAuth";

// Tells whether the signed-in user is an administrator, by looking them up in the "admins"
// collection. isAdmin starts as false, and checking is true until the answer is known.
export function useIsAdmin() {
    const { currentUser, emailVerified } = useAuth();
    // The last answer, and which account it was for.
    const [answer, setAnswer] = useState({ uid: null, isAdmin: false });
    // The security rules only answer for a verified email, so there is nobody to ask about before then.
    const uid = currentUser && emailVerified ? currentUser.uid : null;

    useEffect(() => {
        if (!uid) return undefined;
        let active = true;

        async function checkAdmin() {
            let isAdmin = false;
            try {
                isAdmin = await isAdministrator(uid);
            } catch {
                // The check could not be made, so treat this user as a normal user.
            }
            if (active) setAnswer({ uid, isAdmin });
        }

        checkAdmin();

        return () => {
            active = false;
        };
    }, [uid]);

    // An answer for a different account does not count.
    const known = answer.uid === uid;
    return {
        isAdmin: Boolean(uid) && known && answer.isAdmin,
        checking: Boolean(uid) && !known,
    };
}
