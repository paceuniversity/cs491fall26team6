import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Dropdown, Row, Spinner, Table } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/authContext/useAuth";
import { cancelSignup, completeSignup, getMySignupRecords, getOpenShifts, signUpForShift } from "./shifts";
import "./VolunteerSignup.css";

const CATEGORIES = [
        "Transportation",
        "Delivery",
        "Event Assisting",
        "Community Public Service",
        "Medical Support",
        "Administrative",
        "Warehouse / Inventory",
];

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
    const [shifts, setShifts] = useState([]);
    const [records, setRecords] = useState([]);
    const [recordsLoading, setRecordsLoading] = useState(true);
    const [recordsError, setRecordsError] = useState("");
    const [completingId, setCompletingId] = useState("");
    const mySignups = Object.fromEntries(records.map((record) => [record.shiftId, record.id]));
    const signupStatuses = Object.fromEntries(records.map((record) => [record.shiftId, record.status]));
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [signingUpId, setSigningUpId] = useState("");
    const [cancelingId, setCancelingId] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);
    const mutationPending = useRef(false);

    useEffect(() => {
        let active = true;
        async function loadShifts() {
            setLoading(true);
            setError("");
            try {
                const openShifts = await getOpenShifts(activeType || undefined);
                if (!active) return;
                setShifts(openShifts);
            } catch (err) {
                console.error("Failed to load shifts:", err);
                if (active) setError("Could not load shifts. Please try again.");
            } finally {
                if (active) setLoading(false);
            }
        }
        loadShifts();
        return () => { active = false; };
    }, [activeType, currentUser, refreshKey]);

    useEffect(() => {
        let active = true;
        setRecordsLoading(true);
        setRecordsError("");
        setRecords([]);
        const request = currentUser ? getMySignupRecords(currentUser.uid) : Promise.resolve([]);
        request.then((items) => {
            if (active) setRecords(items);
        }).catch((err) => {
            console.error("Failed to load signup records:", err);
            if (active) setRecordsError("Could not load your records. Please try again.");
        }).finally(() => {
            if (active) setRecordsLoading(false);
        });
        return () => { active = false; };
    }, [currentUser, refreshKey]);

    async function handleComplete(record) {
        if (!currentUser || mutationPending.current) return;
        mutationPending.current = true;
        setCompletingId(record.id);
        setSuccessMsg("");
        setError("");
        try {
            await completeSignup(record.id, currentUser.uid);
            setSuccessMsg(`Marked "${record.shiftTitle}" as completed and saved to your shift history.`);
            setRefreshKey((key) => key + 1);
        } catch (err) {
            setError(err.code ? "Could not mark this shift complete. Please try again." : err.message);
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
      <h1>Available Volunteer Shifts</h1>
      <p className="text-muted">Browse nearby pickup and delivery tasks and sign up for a shift.</p>
      </header>

      <div className="volunteer-signup-toolbar">
      <span id="category-filter-label">Filter by category</span>
      <Dropdown onSelect={selectCategory}>
        <Dropdown.Toggle variant="success" id="category-filter">
          {activeType || "All categories"}
        </Dropdown.Toggle>
        <Dropdown.Menu>
          <Dropdown.Item eventKey="" active={!activeType}>All categories</Dropdown.Item>
          {CATEGORIES.map((c) => (
            <Dropdown.Item key={c} eventKey={c} active={activeType === c}>{c}</Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown>
      </div>

      {successMsg && <Alert variant="success">{successMsg}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      <section className="volunteer-records" aria-labelledby="volunteer-records-title">
        <h2 id="volunteer-records-title">My volunteer records</h2>
        <p className="text-muted mb-3">Your signed-up and completed shifts, across all categories. Mark a shift complete after you finish volunteering.</p>
        {recordsLoading ? <p role="status">Loading your records...</p> : recordsError ? (
          <div>
            <Alert variant="danger">{recordsError}</Alert>
            <Button variant="outline-primary" onClick={() => setRefreshKey((key) => key + 1)}>Reload records</Button>
          </div>
        ) : records.length === 0 ? <p>You have no signup records yet.</p> : (
          <Table responsive className="align-middle mb-0">
            <thead><tr><th>Shift</th><th>Status</th><th>Signed up</th><th>Completed</th><th>Actions</th></tr></thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  <td>{record.shiftTitle || "Volunteer shift"}</td>
                  <td><Badge bg="secondary">{record.status === "completed" ? "Completed" : record.status === "scheduled" ? "Signed up" : record.status || "Unknown"}</Badge></td>
                  <td>{formatInZone(record.signedUpAt, localZone)}</td>
                  <td>{record.completedAt ? formatInZone(record.completedAt, localZone) : "—"}</td>
                  <td>
                    {record.status === "scheduled" ? (
                      <div className="volunteer-record-actions">
                        <Button variant="success" disabled={Boolean(signingUpId || cancelingId || completingId)} onClick={() => handleComplete(record)}>
                          {completingId === record.id ? "Saving..." : "Mark complete"}
                        </Button>
                        <Button variant="outline-danger" disabled={Boolean(signingUpId || cancelingId || completingId)} onClick={() => handleCancel({ id: record.shiftId, title: record.shiftTitle }, record.id)}>
                          {cancelingId === record.shiftId ? "Canceling..." : "Cancel sign-up"}
                        </Button>
                      </div>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>

      {loading ? (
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
                        variant="success"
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
      )}
    </Container>
  );
}

export default VolunteerSignup;
