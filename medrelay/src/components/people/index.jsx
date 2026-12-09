import { useEffect, useState } from "react";
import { Container, Form, ListGroup } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/authContext/useAuth";
import { ACCOUNT_TYPE_LABELS, getAllUserProfilesWithSource } from "../../firebase/profiles";
import LoadError from "../offline/LoadError";
import { useOnlineStatus } from "../offline/useOnlineStatus";
import VerificationBadge from "../verification/VerificationBadge";
import "./people.css";

// The account type buttons above the list, in the order they are shown.
const ACCOUNT_TYPE_FILTERS = [
    { value: "hospital", label: "Hospitals" },
    { value: "ngo", label: "NGOs" },
    { value: "donor", label: "Donors" },
    { value: "volunteer", label: "Volunteers" },
];

// True when the person's name or organization contains the search text. Capital letters do not matter.
function matchesSearch(person, searchText) {
    return (person.name || "").toLowerCase().includes(searchText)
        || (person.organization || "").toLowerCase().includes(searchText);
}

// The first letters of the first two words of a name, shown in the circle at the start of a row.
function getInitials(name) {
    const words = (name || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "?";
    return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("");
}

// Lists every user who has a profile. Each row links to that profile.
function People() {
    const { currentUser } = useAuth();
    const [people, setPeople] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    // Goes up by one each time "Try again" is pressed, which loads the list again.
    const [attempt, setAttempt] = useState(0);
    // True when the list on screen came from the copy saved on this device, not the server.
    const [fromSavedCopy, setFromSavedCopy] = useState(false);
    const isOnline = useOnlineStatus();
    // What is typed in the search box, and which account type button is selected ("all" for none).
    const [search, setSearch] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");

    // Searching and filtering only narrow down the list already loaded. Nothing new is read.
    const searchMatches = people.filter((person) => matchesSearch(person, search.trim().toLowerCase()));
    const shownPeople = typeFilter === "all"
        ? searchMatches
        : searchMatches.filter((person) => person.accountType === typeFilter);

    function clearSearchAndFilter() {
        setSearch("");
        setTypeFilter("all");
    }

    // Loads again when "Try again" is pressed, and by itself when the connection comes back.
    useEffect(() => {
        let active = true;

        async function loadPeople() {
            try {
                const result = await getAllUserProfilesWithSource();
                if (active) {
                    setPeople(result.profiles);
                    setFromSavedCopy(result.fromSavedCopy);
                    setError("");
                }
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
    }, [attempt, isOnline]);

    function handleRetry() {
        setLoading(true);
        setError("");
        setAttempt((current) => current + 1);
    }

    return (
        <Container className="people_container">
            <div className="people_header">
                <h1 className="people_title">People</h1>
                {!loading && !error && people.length > 0 && (
                    <span className="people_count" aria-live="polite">
                        {shownPeople.length !== people.length && `${shownPeople.length} of `}
                        {people.length} {people.length === 1 ? "person" : "people"}
                    </span>
                )}
            </div>
            <p className="people_intro">Everyone on MedRelay. Select someone to see their profile.</p>

            {loading && <p role="status">Loading people...</p>}
            {error && <LoadError message={error} onRetry={handleRetry} />}
            {!loading && !error && people.length === 0 && !fromSavedCopy && <p>No users have a profile yet.</p>}
            {/* An empty list from the saved copy means it was never loaded on this device, not that nobody has a profile. */}
            {!loading && !error && people.length === 0 && fromSavedCopy && (
                <LoadError message="The list of users has not been saved on this device yet." onRetry={handleRetry} />
            )}
            {!loading && !error && people.length > 0 && (
                <>
                    <Form.Control type="search" className="people_search" value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or organization"
                        aria-label="Search by name or organization" />
                    {/* The number on each button is how many people it would show with the current search. */}
                    <div className="people_filters" role="group" aria-label="Filter by account type">
                        <button type="button" className="people_filter" aria-pressed={typeFilter === "all"}
                            onClick={() => setTypeFilter("all")}>
                            All <span>{searchMatches.length}</span>
                        </button>
                        {ACCOUNT_TYPE_FILTERS.map((filter) => (
                            <button key={filter.value} type="button" className="people_filter"
                                aria-pressed={typeFilter === filter.value}
                                onClick={() => setTypeFilter(filter.value)}>
                                {filter.label}{" "}
                                <span>{searchMatches.filter((person) => person.accountType === filter.value).length}</span>
                            </button>
                        ))}
                    </div>
                    {shownPeople.length === 0 && (
                        <p className="people_no_match">
                            No one matches.{" "}
                            <button type="button" className="people_clear" onClick={clearSearchAndFilter}>
                                Clear search and filter
                            </button>
                        </p>
                    )}
                </>
            )}
            {!loading && !error && shownPeople.length > 0 && (
                <ListGroup className="text-start">
                    {shownPeople.map((person) => (
                        <ListGroup.Item key={person.uid} action as={Link} to={`/profile/${person.uid}`}
                            className="people_row">
                            <span className="people_initials" aria-hidden="true">{getInitials(person.name)}</span>
                            <span className="people_text">
                                <span className="people_name">
                                    {person.name || "Unnamed user"}
                                    {person.uid === currentUser.uid && <span className="people_you">You</span>}
                                </span>
                                {/* The second line is left out when there is no organization to show. */}
                                {(person.organization || person.verificationStatus) && (
                                    <span className="people_details">
                                        {person.organization}{" "}
                                        <VerificationBadge status={person.verificationStatus} publicOnly />
                                    </span>
                                )}
                            </span>
                            {ACCOUNT_TYPE_LABELS[person.accountType] && (
                                <span className="people_type">{ACCOUNT_TYPE_LABELS[person.accountType]}</span>
                            )}
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            )}
        </Container>
    );
}

export default People;
