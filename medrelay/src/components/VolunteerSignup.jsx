import { useCallback, useEffect, useState } from "react";
import { Alert, Badge, Button, Card, Col, Container, Dropdown, Row, Spinner } from "react-bootstrap";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/authContext/useAuth";
import { cancelSignup, getMySignups, getOpenShifts, signUpForShift } from "./shifts";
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
    const [mySignups, setMySignups] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [signingUpId, setSigningUpId] = useState("");
    const [cancelingId, setCancelingId] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    const loadShifts = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
        const [openShifts, signupMap] = await Promise.all([
            getOpenShifts(activeType || undefined),
            currentUser ? getMySignups(currentUser.uid) : Promise.resolve({}),
        ]);
        setShifts(openShifts);
        setMySignups(signupMap);
        } catch (err) {
        console.error("Failed to load shifts:", err);
        setError("Could not load shifts. Please try again.");
        } finally {
        setLoading(false);
        }
    }, [activeType, currentUser]);

    useEffect(() => {
        loadShifts();
    }, [loadShifts]);

    async function handleSignUp(shift) {
        if (!currentUser) return;
        setSigningUpId(shift.id);
        setSuccessMsg("");
        setError("");
        try {
        await signUpForShift(shift, currentUser);
        setSuccessMsg(`You're signed up for "${shift.title}".`);
        await loadShifts();
        } catch {
        setError("Sign-up failed. Please try again.");
        } finally {
        setSigningUpId("");
        }
    }

    async function handleCancel(shift) {
        if (!currentUser) return;
        const signupId = mySignups[shift.id];
    if (!signupId) return;
    setCancelingId(shift.id);
    setSuccessMsg("");
    setError("");
        try {
        await cancelSignup(shift.id, signupId);
        setSuccessMsg(`You've canceled your spot for "${shift.title}".`);
        await loadShifts();
        } catch {
        setError("Cancel failed. Please try again.");
        } finally {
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

      {loading ? (
        <div className="volunteer-signup-state" role="status">
          <Spinner animation="border" aria-hidden="true" />
          <p>Loading volunteer shifts...</p>
        </div>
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
                      <strong>Shift time (EST):</strong>{" "}
                      {formatInZone(shift.startTime, shift.timezone || "America/New_York")} &ndash;{" "}
                      {formatInZone(shift.endTime, shift.timezone || "America/New_York")}
                    </div>
                    <div className="shift-time local text-muted">
                      <strong>Your local time:</strong>{" "}
                      {formatInZone(shift.startTime, localZone)} &ndash;{" "}
                      {formatInZone(shift.endTime, localZone)}
                    </div>
                    <div className={`shift-availability${full ? " is-full" : ""}`}>
                      {alreadySignedUp ? "You're signed up · " : ""}Spots left: {Math.max(spotsLeft, 0)}
                    </div>
                  </Card.Body>
                  <Card.Footer>
                    {alreadySignedUp ? (
                      <Button
                        variant="outline-danger"
                        disabled={cancelingId === shift.id}
                        onClick={() => handleCancel(shift)}
                      >
                        {cancelingId === shift.id ? "Canceling..." : "Cancel sign-up"}
                      </Button>
                    ) : (
                      <Button
                        variant="success"
                        disabled={full || signingUpId === shift.id}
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
