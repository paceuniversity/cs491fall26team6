import { useEffect, useState } from "react";
import { Badge, Button, Card, Container, Form } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/authContext/useAuth";
import { getUserProfile } from "../../firebase/profiles";
import {
    ALLOWED_DOCUMENT_TYPES,
    checkDocumentFile,
    getVerificationRecord,
    submitVerification,
    VERIFICATION_DOCUMENTS,
} from "../../firebase/verification";
import VerificationBadge from "./VerificationBadge";
import "./verification.css";

// submittedAt is a Firestore Timestamp; turn it into a readable date.
function formatDate(timestamp) {
    if (!timestamp?.toDate) return "an earlier day";
    return timestamp.toDate().toLocaleDateString(undefined, { dateStyle: "medium" });
}

// The reason this account cannot send documents yet, or an empty string when it can.
function getBlocker(profile) {
    if (!profile) {
        return "You need to create your profile before your organization can be verified.";
    }
    if (profile.accountType !== "ngo") {
        return "Organization verification is for NGO accounts. If you coordinate an NGO, change your account type on your profile.";
    }
    if (!profile.organization) {
        return "Add your organization's name to your profile before sending documents.";
    }
    return "";
}

// Where an NGO coordinator uploads their organization's documents and sees whether the
// organization is pending, verified or rejected.
function OrganizationVerification() {
    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    // The chosen files and any problem with each one, keyed by document type.
    const [files, setFiles] = useState({});
    const [fileErrors, setFileErrors] = useState({});
    // Changing the key gives React a brand new form, which empties the file pickers.
    const [formKey, setFormKey] = useState(0);
    const [isSending, setIsSending] = useState(false);
    const [sendError, setSendError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;

        async function loadVerification() {
            try {
                const savedProfile = await getUserProfile(currentUser.uid);
                const savedRecord = savedProfile ? await getVerificationRecord(currentUser.uid) : null;
                if (active) {
                    setProfile(savedProfile);
                    setRecord(savedRecord);
                }
            } catch (err) {
                console.error("Error loading verification:", err);
                if (active) setLoadError("Unable to load your verification status.");
            } finally {
                if (active) setLoading(false);
            }
        }

        loadVerification();

        return () => {
            active = false;
        };
    }, [currentUser.uid]);

    // Runs when a file is picked: remember it, and say right away if it cannot be used.
    function handleFileChange(type, file) {
        setFiles((current) => ({ ...current, [type]: file }));
        setFileErrors((current) => ({ ...current, [type]: file ? checkDocumentFile(file) : "" }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSending) return;
        setMessage("");
        setSendError("");

        // Check both files before sending anything.
        const errors = {};
        for (const { type } of VERIFICATION_DOCUMENTS) {
            errors[type] = checkDocumentFile(files[type]);
        }
        setFileErrors(errors);
        if (Object.values(errors).some(Boolean)) return;

        // Firestore waits for the connection to come back instead of failing, so check first.
        if (!navigator.onLine) {
            setSendError("You are offline, so your documents were not sent. Connect to the internet and try again.");
            return;
        }

        setIsSending(true);
        try {
            await submitVerification(currentUser.uid, files);
        } catch (err) {
            console.error("Error sending verification documents:", err);
            setSendError("The upload failed, so your documents were not sent. Please try again.");
            setIsSending(false);
            return;
        }

        // Sent: show the new status and empty the form.
        setProfile((current) => ({ ...current, verificationStatus: "pending" }));
        setMessage("Your documents were sent.");
        setFiles({});
        setFileErrors({});
        setFormKey((current) => current + 1);
        try {
            setRecord(await getVerificationRecord(currentUser.uid));
        } catch (err) {
            console.error("Error reloading verification record:", err);
        }
        setIsSending(false);
    }

    const status = profile?.verificationStatus || "";
    const blocker = getBlocker(profile);
    const canSend = status !== "verified" && !blocker;

    return (
        <Container className="verification_container">
            <Card className="verification_card">
                <Card.Body>
                    <h1 className="verification_title">Organization verification</h1>

                    {loading && <p role="status">Loading your verification status...</p>}
                    {loadError && <p role="alert" className="text-danger">{loadError}</p>}

                    {!loading && !loadError && (
                        <div className="text-start">
                            {message && <p role="status" className="text-success mb-3">{message}</p>}

                            {profile && (
                                <p className="verification_organization mb-3">
                                    <strong>{profile.organization || "Your organization"}</strong>{" "}
                                    {status
                                        ? <VerificationBadge status={status} />
                                        : <Badge bg="secondary">Not submitted</Badge>}
                                </p>
                            )}

                            {status === "verified" && (
                                <p className="mb-3">
                                    Your organization is verified. There is nothing else you need to do.
                                </p>
                            )}
                            {status === "pending" && (
                                <p className="mb-3">
                                    An administrator will review the documents you sent
                                    on {formatDate(record?.submittedAt)}.
                                </p>
                            )}
                            {status === "rejected" && (
                                <p className="mb-3">
                                    Your documents were not accepted. Please check them and send new ones.
                                </p>
                            )}
                            {!status && !blocker && (
                                <p className="mb-3">
                                    Upload the two documents below so an administrator can confirm your
                                    organization is real.
                                </p>
                            )}

                            {record && (
                                <>
                                    <h2 className="verification_subtitle">Documents you sent</h2>
                                    <ul className="verification_documents">
                                        {VERIFICATION_DOCUMENTS.map(({ type, label }) => {
                                            const sent = record.documents?.find((item) => item?.type === type);
                                            return (
                                                <li key={type}>
                                                    {label}: {typeof sent?.name === "string" ? sent.name : "Not available"}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    {(status === "verified" || status === "rejected") && (
                                        <p className="text-muted small mb-3">
                                            The files themselves were removed after the review. Only their names are kept.
                                        </p>
                                    )}
                                </>
                            )}

                            {status !== "verified" && blocker && (
                                <>
                                    <p className="mt-3 mb-3">{blocker}</p>
                                    <Button as={Link} to="/profile" variant="outline-primary">
                                        Go to my profile
                                    </Button>
                                </>
                            )}

                            {canSend && (
                                <Form key={formKey} onSubmit={handleSubmit} noValidate>
                                    <h2 className="verification_subtitle">
                                        {status ? "Send new documents" : "Upload your documents"}
                                    </h2>
                                    {status === "pending" && (
                                        <p className="text-muted small mb-3">
                                            New documents replace the ones you sent before.
                                        </p>
                                    )}

                                    {VERIFICATION_DOCUMENTS.map(({ type, label }) => (
                                        <Form.Group className="mb-3" controlId={`verification_${type}`} key={type}>
                                            <Form.Label>{label}</Form.Label>
                                            <Form.Control
                                                type="file"
                                                accept={ALLOWED_DOCUMENT_TYPES.join(",")}
                                                disabled={isSending}
                                                isInvalid={Boolean(fileErrors[type])}
                                                onChange={(event) => handleFileChange(type, event.target.files[0])}
                                            />
                                            <Form.Control.Feedback type="invalid" role="alert">
                                                {fileErrors[type]}
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    ))}
                                    <p className="text-muted small mb-3">
                                        Each file must be a PDF, JPG or PNG, 900 KB or smaller.
                                    </p>

                                    {sendError && <p role="alert" className="text-danger mb-3">{sendError}</p>}

                                    <Button type="submit" disabled={isSending}>
                                        {isSending ? "Sending..." : "Send documents"}
                                    </Button>
                                </Form>
                            )}
                        </div>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
}

export default OrganizationVerification;
