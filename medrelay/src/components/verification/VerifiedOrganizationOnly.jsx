import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/authContext/useAuth";
import { getUserProfile } from "../../firebase/profiles";

// What an account is told when its organization is not verified, depending on its status.
function getNotice(status) {
    if (status === "pending") {
        return "Your organization's documents are being reviewed. You can request supplies once it is verified.";
    }
    if (status === "rejected") {
        return "Your organization's documents were not accepted. Send new documents to be able to request supplies.";
    }
    return "Only verified organizations can request supplies.";
}

// Shows what is placed inside it only to a verified organization. Everyone else sees a
// message saying why, with a link to the verification page.
// This only decides what the page shows. Once requests are saved in the database, the
// security rules are what refuse one from an organization that is not verified.
function VerifiedOrganizationOnly({ children }) {
    const { currentUser } = useAuth();
    // The status found on the signed-in user's profile, and which account it was for.
    const [found, setFound] = useState({ uid: null, status: "", failed: false });

    useEffect(() => {
        let active = true;
        const uid = currentUser.uid;

        async function loadStatus() {
            try {
                const profile = await getUserProfile(uid);
                if (active) setFound({ uid, status: profile?.verificationStatus || "", failed: false });
            } catch (err) {
                console.error("Error checking verification status:", err);
                if (active) setFound({ uid, status: "", failed: true });
            }
        }

        loadStatus();

        return () => {
            active = false;
        };
    }, [currentUser.uid]);

    // An answer for a different account does not count.
    if (found.uid !== currentUser.uid) {
        return <p role="status" className="mb-3">Checking your organization...</p>;
    }
    if (found.failed) {
        return (
            <p role="alert" className="text-danger mb-3">
                Unable to check whether your organization is verified. Please reload the page.
            </p>
        );
    }
    if (found.status === "verified") return children;

    return (
        <div className="alert alert-info" role="status">
            {getNotice(found.status)}{" "}
            <Link to="/verification" className="alert-link">Go to organization verification</Link>
        </div>
    );
}

export default VerifiedOrganizationOnly;
