import { useEffect, useState } from "react";
import { Container, ListGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/authContext/useAuth";
import { ACCOUNT_TYPE_LABELS, getAllUserProfiles } from "../../firebase/profiles";
import VerificationBadge from "../verification/VerificationBadge";
import "./people.css";

// Lists every user who has a profile. Each row links to that profile.
function People() {
    const { currentUser } = useAuth();
    const [people, setPeople] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadPeople() {
            try {
                const result = await getAllUserProfiles();
                if (active) setPeople(result);
            } catch (err) {
                console.error("Error loading people:", err);
                if (active) setError("Unable to load the list of users.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadPeople();

        return () => {
            active = false;
        };
    }, []);

    return (
        <Container className="people_container">
            <h1 className="people_title">People</h1>

            {loading && <p role="status">Loading people...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
            {!loading && !error && people.length === 0 && <p>No users have a profile yet.</p>}
            {!loading && !error && people.length > 0 && (
                <ListGroup className="text-start">
                    {people.map((person) => (
                        <ListGroup.Item key={person.uid} action as={Link} to={`/profile/${person.uid}`}>
                            <span className="people_name">
                                {person.name || "Unnamed user"}
                                {person.uid === currentUser.uid && " (you)"}
                            </span>
                            <span className="people_details">
                                {person.organization || "No organization"}
                                {" - "}
                                {ACCOUNT_TYPE_LABELS[person.accountType] || "No account type"}{" "}
                                <VerificationBadge status={person.verificationStatus} publicOnly />
                            </span>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            )}
        </Container>
    );
}

export default People;
