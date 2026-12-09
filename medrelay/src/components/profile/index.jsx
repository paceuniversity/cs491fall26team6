import { useEffect, useState } from "react";
import { Button, Card, Container } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../contexts/authContext/useAuth";
import { ACCOUNT_TYPE_LABELS, getUserProfile } from "../../firebase/profiles";
import LoadError from "../offline/LoadError";
import VerificationBadge from "../verification/VerificationBadge";
import ProfileEditForm from "./ProfileEditForm";
import "./profile.css";

// dateJoined is a Firestore Timestamp; turn it into a readable date.
function formatDateJoined(dateJoined) {
    if (!dateJoined?.toDate) return "Not available";
    return dateJoined.toDate().toLocaleDateString(undefined, { dateStyle: "medium" });
}

// Shows one person's profile. isOwnProfile is true when it belongs to the signed-in user,
// and ownEmail is that user's email, saved when they create a profile for the first time.
function Profile({ profileUid, isOwnProfile, ownEmail }) {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(false);
    // Goes up by one each time "Try again" is pressed, which loads the profile again.
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadProfile() {
            try {
                const result = await getUserProfile(profileUid);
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
    }, [profileUid, attempt]);

    function handleRetry() {
        setLoading(true);
        setError("");
        setAttempt((current) => current + 1);
    }

    // Runs after the form saves: close the form and show the new values.
    async function handleSaved(changes) {
        setEditing(false);
        if (profile) {
            setProfile({ ...profile, ...changes });
            return;
        }
        // A profile that was just created: show it right away, then read it back so the join date appears.
        setProfile({ uid: profileUid, email: ownEmail, ...changes });
        try {
            const saved = await getUserProfile(profileUid);
            if (saved) setProfile(saved);
        } catch (err) {
            console.error("Error reloading profile:", err);
        }
    }

    return (
        <Container className="profile_container">
            <Card className="profile_card">
                <Card.Body>
                    <h1 className="profile_title">{isOwnProfile ? "My profile" : "Profile"}</h1>

                    {loading && <p role="status">Loading profile...</p>}
                    {error && <LoadError message={error} onRetry={handleRetry} />}
                    {!loading && !error && !profile && !editing && (
                        <p>
                            {isOwnProfile
                                ? "No profile has been saved for this account yet."
                                : "This user does not have a profile."}
                        </p>
                    )}
                    {!loading && !error && profile && !editing && (
                        <dl className="profile_details text-start">
                            <dt>Name</dt>
                            <dd>{profile.name || "Not provided"}</dd>
                            {isOwnProfile && (
                                <>
                                    <dt>Email</dt>
                                    <dd>{profile.email || "Not provided"}</dd>
                                </>
                            )}
                            <dt>Organization</dt>
                            <dd>
                                {profile.organization || "Not provided"}{" "}
                                <VerificationBadge status={profile.verificationStatus} publicOnly={!isOwnProfile} />
                            </dd>
                            <dt>Account type</dt>
                            <dd>{ACCOUNT_TYPE_LABELS[profile.accountType] || "Not provided"}</dd>
                            <dt>Date joined</dt>
                            <dd>{formatDateJoined(profile.dateJoined)}</dd>
                        </dl>
                    )}
                    {!loading && !error && !editing && isOwnProfile && (
                        <div className={profile ? "d-flex flex-wrap gap-2 mt-3" : "mt-3"}>
                            <Button variant="outline-primary" onClick={() => setEditing(true)}>
                                {profile ? "Edit profile" : "Create profile"}
                            </Button>
                            {/* NGO accounts can send documents to have their organization verified. */}
                            {profile?.accountType === "ngo" && (
                                <Button as={Link} to="/verification" variant="outline-secondary">
                                    Organization verification
                                </Button>
                            )}
                        </div>
                    )}
                    {!loading && !error && editing && isOwnProfile && (
                        <ProfileEditForm
                            profile={profile || { uid: profileUid }}
                            isNew={!profile}
                            email={ownEmail}
                            onSaved={handleSaved}
                            onCancel={() => setEditing(false)}
                        />
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
}

// Decides whose profile to show: the account ID in the URL, or your own when the URL has none.
// The key makes React start the page fresh when you move from one person's profile to another.
function ProfilePage() {
    const { currentUser } = useAuth();
    const { uid } = useParams();
    const profileUid = uid || currentUser.uid;

    return (
        <Profile
            key={profileUid}
            profileUid={profileUid}
            isOwnProfile={profileUid === currentUser.uid}
            ownEmail={currentUser.email}
        />
    );
}

export default ProfilePage;
