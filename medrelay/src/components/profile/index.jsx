import { useEffect, useState } from "react";
import { Card, Container } from "react-bootstrap";
import { useAuth } from "../../contexts/authContext/useAuth";
import { getUserProfile } from "../../firebase/profiles";
import "./profile.css";

const ACCOUNT_TYPE_LABELS = {
    hospital: "Hospital",
    ngo: "NGO",
    donor: "Donor",
    volunteer: "Volunteer",
};

// dateJoined is a Firestore Timestamp; turn it into a readable date.
function formatDateJoined(dateJoined) {
    if (!dateJoined?.toDate) return "Not available";
    return dateJoined.toDate().toLocaleDateString(undefined, { dateStyle: "medium" });
}

function Profile() {
    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadProfile() {
            try {
                const result = await getUserProfile(currentUser.uid);
                if (active) setProfile(result);
            } catch (err) {
                console.error("Error loading profile:", err);
                if (active) setError("Unable to load this profile.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadProfile();

        return () => {
            active = false;
        };
    }, [currentUser.uid]);

    return (
        <Container className="profile_container">
            <Card className="profile_card">
                <Card.Body>
                    <h1 className="profile_title">My profile</h1>

                    {loading && <p role="status">Loading profile...</p>}
                    {error && <p role="alert" className="text-danger">{error}</p>}
                    {!loading && !error && !profile && (
                        <p>No profile has been saved for this account yet.</p>
                    )}
                    {!loading && !error && profile && (
                        <dl className="profile_details text-start">
                            <dt>Name</dt>
                            <dd>{profile.name || "Not provided"}</dd>
                            <dt>Email</dt>
                            <dd>{profile.email || "Not provided"}</dd>
                            <dt>Organization</dt>
                            <dd>{profile.organization || "Not provided"}</dd>
                            <dt>Account type</dt>
                            <dd>{ACCOUNT_TYPE_LABELS[profile.accountType] || "Not provided"}</dd>
                            <dt>Date joined</dt>
                            <dd>{formatDateJoined(profile.dateJoined)}</dd>
                        </dl>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
}

export default Profile;
