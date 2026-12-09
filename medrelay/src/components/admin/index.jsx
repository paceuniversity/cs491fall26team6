import { useEffect, useRef, useState } from "react";
import { Button, Card, Container, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useIsAdmin } from "../../contexts/authContext/useIsAdmin";
import { ACCOUNT_TYPE_LABELS, getAllUserProfiles } from "../../firebase/profiles";
import {
    getPendingOrganizations,
    getVerificationDocumentUrl,
    getVerificationLog,
    getVerificationRecord,
    logDocumentsViewed,
    reviewOrganization,
    VERIFICATION_DOCUMENTS,
    VERIFICATION_LOG_ACTION_LABELS,
} from "../../firebase/verification";
import VerificationBadge from "../verification/VerificationBadge";
import "./admin.css";

// submittedAt is a Firestore Timestamp; turn it into a readable date.
function formatDate(timestamp) {
    if (!timestamp?.toDate) return "an unknown date";
    return timestamp.toDate().toLocaleDateString(undefined, { dateStyle: "medium" });
}

// A log entry's time is a Firestore Timestamp; turn it into a readable date and time.
function formatDateTime(timestamp) {
    if (!timestamp?.toDate) return "Unknown time";
    return timestamp.toDate().toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// One organization on the review list: who sent it, its documents, and the two decisions.
// onReviewed runs after a decision is saved. onLogged runs after this row adds an entry to the
// verification log.
function OrganizationRow({ organization, onReviewed, onLogged }) {
    // Stays null until "View documents" is pressed.
    const [documents, setDocuments] = useState(null);
    const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    // The links made for the documents keep the files in memory, so let go of them
    // when this row leaves the page.
    const documentUrls = useRef([]);
    useEffect(() => {
        const urls = documentUrls.current;
        return () => {
            urls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    async function handleViewDocuments() {
        if (isLoadingDocuments) return;
        setIsLoadingDocuments(true);
        setError("");
        try {
            // Write the log entry first. If it cannot be saved, the documents are not opened.
            await logDocumentsViewed(organization.uid);
            onLogged();
            const record = await getVerificationRecord(organization.uid);
            const links = [];
            for (const { type, label } of VERIFICATION_DOCUMENTS) {
                const file = await getVerificationDocumentUrl(organization.uid, type);
                if (file) documentUrls.current.push(file.url);
                links.push({ type, label, file });
            }
            setDocuments({ submittedAt: record?.submittedAt, links });
        } catch (err) {
            console.error("Error loading verification documents:", err);
            setError("Unable to load this organization's documents. Please try again.");
        } finally {
            setIsLoadingDocuments(false);
        }
    }

    async function handleReview(decision) {
        if (isSaving) return;
        setIsSaving(true);
        setError("");
        try {
            await reviewOrganization(organization.uid, decision);
            // The files were removed with the decision, so let go of the copies this page opened.
            documentUrls.current.forEach((url) => URL.revokeObjectURL(url));
            documentUrls.current.length = 0;
            onReviewed(organization.uid, decision);
        } catch (err) {
            console.error("Error saving review:", err);
            setError("Unable to save your decision. Please try again.");
        } finally {
            setIsSaving(false);
        }
    }

    const status = organization.verificationStatus;
    // Once a decision is saved, the organization's files are gone.
    const isReviewed = status === "verified" || status === "rejected";

    return (
        <Card className="admin_row">
            <Card.Body className="text-start">
                <h2 className="admin_organization">
                    {organization.organization || "No organization name"}{" "}
                    <VerificationBadge status={status} />
                </h2>
                <p className="admin_details mb-3">
                    Sent by{" "}
                    <Link to={`/profile/${organization.uid}`}>{organization.name || "Unnamed user"}</Link>
                    {" - "}
                    {ACCOUNT_TYPE_LABELS[organization.accountType] || "No account type"}
                </p>

                {documents && (
                    <ul className="admin_documents">
                        <li>Sent on {formatDate(documents.submittedAt)}</li>
                        {documents.links.map(({ type, label, file }) => (
                            <li key={type}>
                                {label}:{" "}
                                {!file && "Not uploaded"}
                                {file && isReviewed && file.name}
                                {file && !isReviewed && (
                                    <a href={file.url} target="_blank" rel="noopener noreferrer">
                                        {file.name}
                                    </a>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {isReviewed && (
                    <p className="text-muted small mb-3">
                        This organization's documents were removed when the decision was saved.
                    </p>
                )}

                {error && <p role="alert" className="text-danger mb-3">{error}</p>}

                <div className="d-flex flex-wrap gap-2">
                    {!documents && !isReviewed && (
                        <Button variant="outline-primary" onClick={handleViewDocuments} disabled={isLoadingDocuments}>
                            {isLoadingDocuments ? "Loading documents..." : "View documents"}
                        </Button>
                    )}
                    <Button
                        variant="success"
                        onClick={() => handleReview("verified")}
                        disabled={isSaving || status === "verified"}
                    >
                        Mark verified
                    </Button>
                    <Button
                        variant="outline-danger"
                        onClick={() => handleReview("rejected")}
                        disabled={isSaving || status === "rejected"}
                    >
                        Mark rejected
                    </Button>
                </div>
            </Card.Body>
        </Card>
    );
}

// The organizations waiting for review. Only shown to administrators. onLogged runs each time
// this list adds an entry to the verification log.
function ReviewList({ onLogged }) {
    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadOrganizations() {
            try {
                const result = await getPendingOrganizations();
                if (active) setOrganizations(result);
            } catch (err) {
                console.error("Error loading organizations:", err);
                if (active) setError("Unable to load the organizations waiting for review.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadOrganizations();

        return () => {
            active = false;
        };
    }, []);

    // Runs after a decision is saved: show the new status on that organization's row.
    function handleReviewed(uid, decision) {
        setOrganizations((current) => current.map((organization) => (
            organization.uid === uid ? { ...organization, verificationStatus: decision } : organization
        )));
        // The decision was written to the verification log too.
        onLogged();
    }

    return (
        <>
            <p className="mb-2">Open each organization's documents, then mark it verified or rejected.</p>
            <p className="text-muted small mb-4">
                A reviewed organization stays on this list until you leave the page, in case you need to
                change your decision. Its documents are removed as soon as you decide.
            </p>

            {loading && <p role="status">Loading organizations...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
            {!loading && !error && organizations.length === 0 && (
                <p>No organizations are waiting for review.</p>
            )}
            {organizations.map((organization) => (
                <OrganizationRow
                    key={organization.uid}
                    organization={organization}
                    onReviewed={handleReviewed}
                    onLogged={onLogged}
                />
            ))}
        </>
    );
}

// The verification log: which administrator opened an organization's documents or decided on
// it, and when. version goes up when this page adds an entry, which loads the list again.
function ReviewHistory({ version }) {
    const [entries, setEntries] = useState([]);
    // Every profile by user ID, to show names instead of IDs.
    const [profilesById, setProfilesById] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadHistory() {
            try {
                const [log, profiles] = await Promise.all([getVerificationLog(), getAllUserProfiles()]);
                if (active) {
                    setEntries(log);
                    setProfilesById(Object.fromEntries(profiles.map((profile) => [profile.uid, profile])));
                    setError("");
                }
            } catch (err) {
                console.error("Error loading review history:", err);
                if (active) setError("Unable to load the review history.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadHistory();

        return () => {
            active = false;
        };
    }, [version]);

    return (
        <section className="admin_history text-start">
            <h2 className="admin_subtitle">Review history</h2>
            <p className="text-muted small mb-3">
                The last 50 times an administrator opened an organization's documents or made a decision.
            </p>

            {loading && <p role="status">Loading review history...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
            {!loading && !error && entries.length === 0 && <p>Nothing has been logged yet.</p>}
            {entries.length > 0 && (
                <Table responsive size="sm">
                    <thead>
                        <tr>
                            <th>When</th>
                            <th>Administrator</th>
                            <th>Action</th>
                            <th>Organization</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((entry) => {
                            const administrator = profilesById[entry.adminId];
                            const organization = profilesById[entry.organizationId];
                            return (
                                <tr key={entry.id}>
                                    <td>{formatDateTime(entry.at)}</td>
                                    <td>{administrator?.name || "Unknown administrator"}</td>
                                    <td>{VERIFICATION_LOG_ACTION_LABELS[entry.action] || "Unknown action"}</td>
                                    <td>
                                        <Link to={`/profile/${entry.organizationId}`}>
                                            {organization?.organization || organization?.name || "Unknown organization"}
                                        </Link>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </Table>
            )}
        </section>
    );
}

// The admin page. Anyone can type its address, so it checks who is asking before showing
// anything. The security rules protect the documents and the decisions either way.
function Admin() {
    const { isAdmin, checking } = useIsAdmin();
    // Goes up by one each time this page adds to the verification log, so the history reloads.
    const [logVersion, setLogVersion] = useState(0);

    function handleLogged() {
        setLogVersion((current) => current + 1);
    }

    return (
        <Container className="admin_container">
            <h1 className="admin_title">Organization review</h1>

            {checking && <p role="status">Checking your account...</p>}
            {!checking && !isAdmin && <p>Only administrators can open this page.</p>}
            {!checking && isAdmin && (
                <>
                    <ReviewList onLogged={handleLogged} />
                    <ReviewHistory version={logVersion} />
                </>
            )}
        </Container>
    );
}

export default Admin;
