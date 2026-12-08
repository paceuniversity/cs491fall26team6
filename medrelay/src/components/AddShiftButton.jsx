import { useEffect, useRef, useState } from "react";
import { Button, Container, Form } from "react-bootstrap";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import "./VolunteerSignup.css";
import { useAuth } from "../contexts/authContext/useAuth";
import { useIsAdmin } from "../contexts/authContext/useIsAdmin";
import { getUserProfile } from "../firebase/profiles";
import { createVolunteerShift } from "./shifts";
import { SHIFT_CATEGORIES } from "./shiftForm";

function useShiftPermission() {
    const { currentUser } = useAuth();
    const { isAdmin, checking } = useIsAdmin();
    const [permission, setPermission] = useState({ uid: null, allowed: false });
    const uid = currentUser?.uid;
    useEffect(() => {
        if (!uid) return;
        let active = true;
        getUserProfile(uid).then((profile) => {
            if (active) setPermission({ uid, allowed: profile?.accountType === "ngo" && profile?.verificationStatus === "verified" });
        }).catch(() => {
            if (active) setPermission({ uid, allowed: false });
        });
        return () => { active = false; };
    }, [uid]);
    return {
        allowed: Boolean(uid && (isAdmin || (permission.uid === uid && permission.allowed))),
        loading: Boolean(uid && (checking || permission.uid !== uid)),
    };
}

export default function AddShiftButton({ category, disaster = null, label = "+ Add shift", variant = "primary" }) {
    const { allowed } = useShiftPermission();
    if (!allowed) return null;
    return <Link className={`btn btn-${variant} ms-sm-auto`} to={`/ngo/shifts/new${category ? `?type=${encodeURIComponent(category)}` : ""}`} state={disaster ? { disaster } : null}>{label}</Link>;
}

export function AddShiftPage() {
    const { allowed, loading } = useShiftPermission();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const disaster = useLocation().state?.disaster ?? null;
    const ngoState = disaster ? { disaster } : null;
    const eventReference = disaster ? [
        `Event: ${disaster.title || "Natural event"}`,
        disaster.disasterType && `Type: ${disaster.disasterType}`,
        disaster.statusLabel && `Status: ${disaster.statusLabel}`,
        disaster.eventDate && `Event date: ${disaster.eventDate.slice(0, 10)}`,
        Number.isFinite(disaster.latitude) && Number.isFinite(disaster.longitude)
            && `Event coordinates: ${disaster.latitude}, ${disaster.longitude}`,
        disaster.sourceUrl?.startsWith("https://eonet.gsfc.nasa.gov/") && `Source: ${disaster.sourceUrl}`,
    ].filter(Boolean).join("\n").slice(0, 700) : "";
    const [includeReference, setIncludeReference] = useState(Boolean(disaster));
    const detailsLimit = 1000 - (includeReference ? eventReference.length + 2 : 0);
    const [form, setForm] = useState(() => ({
        title: disaster ? `Support: ${disaster.title || "Natural event"}`.slice(0, 120) : "",
        type: SHIFT_CATEGORIES.includes(params.get("type")) ? params.get("type") : "",
        location: "", description: "", capacity: "1", startTime: "", endTime: "",
    }));
    const [saving, setSaving] = useState(false);
    const [created, setCreated] = useState(false);
    const [error, setError] = useState("");
    const pending = useRef(false);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    function change(event) {
        const { name, value } = event.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    }
    async function submit(event) {
        event.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setSaving(true);
        setError("");
        try {
            await createVolunteerShift({ ...form, description: [form.description.trim(), includeReference && eventReference].filter(Boolean).join("\n\n") }, timezone);
            setCreated(true);
        } catch (err) {
            setError(err.code === "permission-denied"
                ? "Unable to add this shift. A verified NGO or administrator account is required. If you have access, ask the administrator to check the published rules."
                : err.code ? "Could not save your shift. Check your connection and try again." : err.message);
        } finally {
            pending.current = false;
            setSaving(false);
        }
    }
    if (loading) return <p role="status" className="p-4">Checking organization access…</p>;
    if (!allowed) return <Container className="volunteer-signup"><h1>Add volunteer shift</h1><p>Only verified NGOs and administrators can add shifts.</p><Link to="/ngo" state={ngoState}>Back to NGO portal</Link></Container>;
    if (created) return <Container className="volunteer-signup">
        <section className="volunteer-records">
            <h1>Shift added</h1>
            <p role="status">“{form.title.trim()}” is now available for volunteers to sign up.</p>
            <div className="d-flex flex-wrap gap-2">
                <Link className="btn btn-primary" to={`/volunteer/signup?type=${encodeURIComponent(form.type)}`}>View volunteer shifts</Link>
                <Link className="btn btn-outline-primary" to="/ngo" state={ngoState}>Back to NGO portal</Link>
            </div>
        </section>
    </Container>;
    return <Container className="volunteer-signup" style={{ maxWidth: 760 }}>
        <Link className="volunteer-back" to="/ngo" state={ngoState}>← NGO portal</Link>
        <h1>Add volunteer shift</h1>
        <p className="text-muted">Post a shift for volunteers to join.</p>
        <section className="volunteer-records">
            <Form onSubmit={submit}>
                    {error && <p role="alert" className="text-danger">{error}</p>}
                    <fieldset disabled={saving}>
                        {disaster && <section className="shift-event-reference mb-4" aria-label="Selected event reference">
                            <details>
                                <summary>Event reference: <strong>{disaster.title}</strong></summary>
                                <p className="mt-3 mb-2" style={{ whiteSpace: "pre-line" }}>{eventReference}</p>
                            </details>
                            <Form.Check className="mt-3" id="shift-include-reference" label="Include this event reference in the posted shift"
                                checked={includeReference} onChange={(event) => setIncludeReference(event.target.checked)} />
                        </section>}
                        <h2 className="h5">Shift information</h2>
                        <p className="text-muted small">Enter your own title, meeting location, tasks, and schedule, even when an event is selected.</p>
                        <Form.Group controlId="shift-title" className="mb-3">
                            <Form.Label>Shift title</Form.Label>
                            <Form.Control name="title" value={form.title || ""} onChange={change} required maxLength={120} placeholder="e.g. Pack medical supply kits" />
                        </Form.Group>
                        <Form.Group controlId="shift-category" className="mb-3">
                            <Form.Label>Category</Form.Label>
                            <Form.Select name="type" value={form.type || ""} onChange={change} required>
                                <option value="">Choose a category</option>
                                {SHIFT_CATEGORIES.map((type) => <option key={type}>{type}</option>)}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group controlId="shift-location" className="mb-3">
                            <Form.Label>Meeting location</Form.Label>
                            <Form.Control name="location" value={form.location || ""} onChange={change} required maxLength={200} placeholder="Address and meeting point" />
                        </Form.Group>
                        <p className="text-muted small">Enter times in your local timezone: {timezone}.</p>
                        {[["startTime", "Starts"], ["endTime", "Ends"]].map(([name, label]) => <Form.Group key={name} controlId={`shift-${name}`} className="mb-3">
                            <Form.Label>{label}</Form.Label>
                            <Form.Control type="datetime-local" name={name} value={form[name] || ""} onChange={change} required />
                        </Form.Group>)}
                        <Form.Group controlId="shift-capacity" className="mb-3">
                            <Form.Label>Volunteer spots</Form.Label>
                            <Form.Control type="number" name="capacity" min="1" max="1000" step="1" value={form.capacity || ""} onChange={change} required />
                        </Form.Group>
                        <Form.Group controlId="shift-details">
                            <Form.Label>Tasks and instructions (optional)</Form.Label>
                            <Form.Control as="textarea" rows={3} name="description" value={form.description || ""} onChange={change} maxLength={detailsLimit} placeholder="Describe volunteer tasks, what to bring, and any required qualifications" />
                            <Form.Text className={form.description.length > detailsLimit ? "text-danger" : "text-muted"}>
                                {form.description.length}/{detailsLimit} characters available for your instructions.
                            </Form.Text>
                        </Form.Group>
                    </fieldset>
                <div className="d-flex justify-content-end gap-2 mt-4">
                    <Button variant="outline-secondary" disabled={saving} onClick={() => navigate("/ngo", { state: ngoState })}>Cancel</Button>
                    <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Add shift"}</Button>
                </div>
            </Form>
        </section>
    </Container>;
}
