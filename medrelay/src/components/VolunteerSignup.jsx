import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Dropdown, Row, Spinner, Table } from "react-bootstrap";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/authContext/useAuth";
import { cancelSignup, completeSignup, undoCompleteSignup, getMySignupRecords, subscribeToOpenShifts, signUpForShift } from "./shifts";
import "./VolunteerSignup.css";
import { buildVolunteerLog, printVolunteerLog } from "./volunteerLog";

import AddShiftButton from "./AddShiftButton";
import { SHIFT_CATEGORIES as CATEGORIES } from "./shiftForm";

// Format a Firestore Timestamp in a specific timezone.
function formatInZone(timestamp, timeZone) {
if (!timestamp?.toDate) return "TBD";
return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
}).format(timestamp.toDate());
}

// The volunteer's own local timezone, e.g. "America/Chicago".
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function VolunteerSignup() {
const { currentUser } = useAuth();
const [searchParams, setSearchParams] = useSearchParams();
const activeType = searchParams.get("type") || "";
const requestedView = searchParams.get("view");
const activeView = ["upcoming", "completed"].includes(requestedView) ? requestedView : "browse";
const [shifts, setShifts] = useState([]);
const [records, setRecords] = useState([]);
const [recordsLoading, setRecordsLoading] = useState(true);
const [recordsError, setRecordsError] = useState("");
const [completingId, setCompletingId] = useState("");
const mySignups = Object.fromEntries(records.map((record) => [record.shiftId, record.id]));
const visibleRecords = records.filter((record) => activeView === "completed"
    ? record.status === "completed" : record.status === "scheduled");
const signupStatuses = Object.fromEntries(records.map((record) => [record.shiftId, record.status]));
const [loading, setLoading] = useState(true);
const [error, setError] = useState("");
const [signingUpId, setSigningUpId] = useState("");
const [cancelingId, setCancelingId] = useState("");
const [successMsg, setSuccessMsg] = useState("");
const [exportError, setExportError] = useState("");

function exportCompletedLog() {
    if (!currentUser || recordsLoading || recordsError || completingId || !records.some((record) => record.status === "completed")) return;
    setExportError("");
    try {
        const html = buildVolunteerLog(records, currentUser, localZone);
        printVolunteerLog(html);
    } catch (error) {
        setExportError(error.message || "Unable to export your log. Please try again.");
    }
}

const [refreshKey, setRefreshKey] = useState(0);
const mutationPending = useRef(false);

useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToOpenShifts(activeType || undefined, (openShifts) => {
        if (!active) return;
        setShifts(openShifts);
        setError("");
        setLoading(false);
    }, (err) => {
        console.error("Failed to load shifts:", err);
        if (active) {
            setError(err.code === "permission-denied"
                ? "Could not load or create transport shifts. Publish the latest firestore.rules in Firebase, then reload shifts."
                : "Could not load shifts. Please try again.");
            setLoading(false);
        }
    });
    return () => { active = false; unsubscribe(); };
}, [activeType, currentUser, refreshKey]);

useEffect(() => {
    let active = true;
    async function loadRecords() {
        setRecordsLoading(true);
        setRecordsError("");
        setRecords([]);
        try {
            const items = currentUser ? await getMySignupRecords(currentUser.uid) : [];
            if (active) setRecords(items);
        } catch (err) {
            console.error("Failed to load signup records:", err);
            if (active) setRecordsError("Could not load your records. Please try again.");
        } finally {
            if (active) setRecordsLoading(false);
        }
    }
    loadRecords();
    return () => { active = false; };
}, [currentUser, refreshKey]);

async function handleComplete(record, undo = false) {
    if (!currentUser || mutationPending.current) return;
    mutationPending.current = true;
    setCompletingId(record.id);
    setSuccessMsg("");
    setError("");
    try {
        await (undo ? undoCompleteSignup : completeSignup)(record.id, currentUser.uid);
        setSuccessMsg(undo
            ? `Restored "${record.shiftTitle}" to Signed up.`
            : `Marked "${record.shiftTitle}" as completed and saved to your shift history.`);
        setRefreshKey((key) => key + 1);
    } catch (err) {
        setError(err.code ? "Could not update this shift. Please try again." : err.message);
    } finally {
        mutationPending.current = false;
        setCompletingId("");
    }
}

async function handleSignUp(shift) {
    if (!currentUser || mutationPending.current) return;
    mutationPending.current = true;
    setSigningUpId(shift.id);
    setSuccessMsg("");
    setError("");
    try {
    await signUpForShift(shift, currentUser);
    setSuccessMsg(`You're signed up for "${shift.title}".`);
    setRefreshKey((key) => key + 1);
    } catch (err) {
    setError(err.code ? "Sign-up failed. Please try again." : err.message);
    } finally {
    mutationPending.current = false;
    setSigningUpId("");
    }
}

async function handleCancel(shift, recordId) {
    if (!currentUser || mutationPending.current) return;
    const signupId = recordId || mySignups[shift.id];
if (!signupId) return;
mutationPending.current = true;
setCancelingId(shift.id);
setSuccessMsg("");
setError("");
    try {
    await cancelSignup(shift.id, signupId, currentUser.uid);
    setSuccessMsg(`You've canceled your spot for "${shift.title}".`);
    setRefreshKey((key) => key + 1);
    } catch (err) {
    setError(err.code ? "Cancel failed. Please try again." : err.message);
    } finally {
    mutationPending.current = false;
    setCancelingId("");
    }
}

function selectCategory(type) {
    if (type) {
    setSearchParams({ type });
    } else {
    setSearchParams({});
    }
}

return (
<Container className="volunteer-signup">
    <header className="volunteer-signup-header">
    <p className="volunteer-signup-eyebrow">Make a difference</p>
    <Link className="volunteer-back" to="/volunteer">← Volunteer home</Link>
    <h1>{activeView === "completed" ? "Your time made a difference." : activeView === "upcoming" ? "Your next helping hand." : "Find your next way to help."}</h1>
    <p className="text-muted">{activeView === "completed" ? "A record of the shifts you’ve completed. Thank you for showing up." : activeView === "upcoming" ? "Your signed-up shifts, all in one place. Mark them complete after you finish." : "Explore open shifts and help supplies reach your community."}</p>
    </header>

    <nav className="volunteer-view-nav" aria-label="Volunteer activity">
        <Link to="/volunteer/signup" aria-current={activeView === "browse" ? "page" : undefined}>Browse shifts</Link>
        <Link to="/volunteer/signup?view=upcoming" aria-current={activeView === "upcoming" ? "page" : undefined}>My shifts</Link>
        <Link to="/volunteer/signup?view=completed" aria-current={activeView === "completed" ? "page" : undefined}>Completed history</Link>
    </nav>

    {activeView === "browse" && <div className="volunteer-signup-toolbar">
    <span id="category-filter-label">Filter by category</span>
    <Dropdown onSelect={selectCategory}>
    <Dropdown.Toggle variant="primary" id="category-filter">
        {activeType || "All categories"}
    </Dropdown.Toggle>
    <Dropdown.Menu>
        <Dropdown.Item eventKey="" active={!activeType}>All categories</Dropdown.Item>
        {CATEGORIES.map((c) => (
        <Dropdown.Item key={c} eventKey={c} active={activeType === c}>{c}</Dropdown.Item>
        ))}
    </Dropdown.Menu>
    </Dropdown>
    <AddShiftButton category={activeType} />
    </div>}

    {successMsg && <Alert variant="primary">{successMsg}</Alert>}
    {error && <Alert variant="danger">{error}</Alert>}

    {activeView !== "browse" && <section className="volunteer-records" aria-labelledby="volunteer-records-title">
    <h2 id="volunteer-records-title">{activeView === "completed" ? "Completed history" : "My signed-up shifts"}</h2>
    <p className="text-muted mb-3">{activeView === "completed" ? "Marked something complete by accident? Use Undo complete to move it back to My shifts." : "Manage your commitments here. Finished helping? Choose Mark complete to save it to your history."}</p>
    {activeView === "completed" && <div className="volunteer-log-export">
        <div><h3>Keep a record of your contribution</h3><p>Save all completed shifts by choosing “Save as PDF” in the print dialog.</p></div>
        <div className="volunteer-record-actions">
            <Button onClick={exportCompletedLog} disabled={!currentUser || recordsLoading || Boolean(recordsError || completingId) || visibleRecords.length === 0}>Save log</Button>
        </div>
        {exportError && <Alert variant="danger" className="mb-0" role="alert">{exportError}</Alert>}
    </div>}
    {recordsLoading ? <p role="status">Loading your records...</p> : recordsError ? (
        <div>
        <Alert variant="danger">{recordsError}</Alert>
        <Button variant="outline-primary" onClick={() => setRefreshKey((key) => key + 1)}>Reload records</Button>
        </div>
    ) : visibleRecords.length === 0 ? <div className="volunteer-records-empty"><p>{activeView === "completed" ? "No completed shifts yet. Your finished shifts will appear here." : "You haven’t signed up for a shift yet. Find an opportunity that works for you."}</p><Link className="btn btn-outline-primary" to="/volunteer/signup">Browse available shifts</Link></div> : (
        <Table responsive className="align-middle mb-0">
        <thead><tr><th>Shift</th><th>Status</th><th>Signed up</th><th>Completed</th><th>Actions</th></tr></thead>
        <tbody>
            {visibleRecords.map((record) => (
            <tr key={record.id}>
                <td>{record.shiftTitle || "Volunteer shift"}</td>
                <td><Badge bg="secondary">{record.status === "completed" ? "Completed" : record.status === "scheduled" ? "Signed up" : record.status || "Unknown"}</Badge></td>
                <td>{formatInZone(record.signedUpAt, localZone)}</td>
                <td>{record.completedAt ? formatInZone(record.completedAt, localZone) : "—"}</td>
                <td>
                {record.status === "scheduled" ? (
                    <div className="volunteer-record-actions">
                    <Button variant="primary" disabled={Boolean(signingUpId || cancelingId || completingId)} onClick={() => handleComplete(record)}>
                        {completingId === record.id ? "Saving..." : "Mark complete"}
                    </Button>
                    <Button variant="outline-danger" disabled={Boolean(signingUpId || cancelingId || completingId)} onClick={() => handleCancel({ id: record.shiftId, title: record.shiftTitle }, record.id)}>
                        {cancelingId === record.shiftId ? "Canceling..." : "Cancel sign-up"}
                    </Button>
                    </div>
                ) : record.status === "completed" ? (
                    <Button size="sm" variant="outline-secondary" disabled={Boolean(signingUpId || cancelingId || completingId)} onClick={() => handleComplete(record, true)}>
                        {completingId === record.id ? "Saving..." : "Undo complete"}
                    </Button>
                ) : "—"}
                </td>
            </tr>
            ))}
        </tbody>
        </Table>
    )}
    </section>}

    {activeView === "browse" && (loading ? (
    <div className="volunteer-signup-state" role="status">
        <Spinner animation="border" aria-hidden="true" />
        <p>Loading volunteer shifts...</p>
    </div>
    ) : error ? (
    <Button variant="outline-primary" onClick={() => setRefreshKey((key) => key + 1)}>Reload shifts</Button>
    ) : shifts.length === 0 ? (
    <div className="volunteer-signup-state">
        <h2>No open shifts right now</h2>
        <p>Try another category or check back soon for new opportunities.</p>
    </div>
    ) : (
    <Row xs={1} md={2} lg={3} className="g-3">
        {shifts.map((shift) => {
        const spotsLeft = (shift.capacity ?? 0) - (shift.signedUpCount ?? 0);
        const alreadySignedUp = Boolean(mySignups[shift.id]);
        const full = spotsLeft <= 0;
        return (
            <Col key={shift.id}>
            <Card className="h-100 shift-card">
                <Card.Body>
                <Badge bg="secondary" className="mb-2">{shift.type}</Badge>
                <Card.Title>{shift.title}</Card.Title>
                <Card.Subtitle className="mb-2 text-muted">{shift.location}</Card.Subtitle>
                {shift.eventTitle && <p className="small mb-1">Supporting: <strong>{shift.eventTitle}</strong></p>}
                {shift.requestId && !shift.deliveryLocationConfirmed && <p className="small text-muted mb-1">Confirm the delivery meeting point with the requesting NGO.</p>}
                {shift.requestLocation && shift.requestLocation !== shift.location && <p className="small mb-1">Area needing supplies: {shift.requestLocation}</p>}
                {shift.description && <p className="small mt-2 mb-0" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{shift.description}</p>}
                {shift.requestId && <p className="text-muted">Requested: {shift.quantity} · Urgency: {shift.urgency}. {shift.suppliesAvailable ? "Supplies confirmed by donor." : "Pickup details will be arranged once supplies are confirmed."}</p>}
                {shift.requestId && shift.startTime ? <div className="shift-time">
                    <strong>NGO-scheduled shift ({shift.timezone || localZone}):</strong>{formatInZone(shift.startTime, shift.timezone || localZone)}
                    <p className="mt-2 mb-1"><strong>Pickup address:</strong>{shift.pickupLocation}</p>
                    <p className="text-muted mb-0">Your local time: {formatInZone(shift.startTime, localZone)}</p>
                </div> : shift.requestId && !shift.startTime ? <p className="shift-time"><strong>Time: TBD</strong>Waiting for the NGO to schedule volunteer transport.</p> : <>
                <div className="shift-time">
                    <strong>Shift time ({shift.timezone || "America/New_York"}):</strong>{" "}
                    {formatInZone(shift.startTime, shift.timezone || "America/New_York")} &ndash;{" "}
                    {formatInZone(shift.endTime, shift.timezone || "America/New_York")}
                </div>
                <div className="shift-time local text-muted">
                    <strong>Your local time:</strong>{" "}
                    {formatInZone(shift.startTime, localZone)} &ndash;{" "}
                    {formatInZone(shift.endTime, localZone)}
                </div>
                </>}
                <div className={`shift-availability${full ? " is-full" : ""}`}>
                    {signupStatuses[shift.id] === "completed" ? "Completed · " : alreadySignedUp ? "You're signed up · " : ""}Spots left: {Math.max(spotsLeft, 0)}
                </div>
                </Card.Body>
                <Card.Footer>
                {signupStatuses[shift.id] === "completed" ? (
                    <Button variant="secondary" disabled>Completed</Button>
                ) : alreadySignedUp ? (
                    <Button
                    variant="outline-danger"
                    disabled={Boolean(signingUpId || cancelingId || completingId) || recordsLoading || Boolean(recordsError)}
                    onClick={() => handleCancel(shift)}
                    >
                    {cancelingId === shift.id ? "Canceling..." : "Cancel sign-up"}
                    </Button>
                ) : (
                    <Button
                    variant="primary"
                    disabled={full || Boolean(signingUpId || cancelingId || completingId) || recordsLoading || Boolean(recordsError)}
                    onClick={() => handleSignUp(shift)}
                    >
                    {full
                        ? "Full"
                        : signingUpId === shift.id
                        ? "Signing up..."
                        : "Sign up"}
                    </Button>
                )}
                </Card.Footer>
            </Card>
            </Col>
        );
        })}
    </Row>
    ))}
</Container>
);
}

export default VolunteerSignup;
