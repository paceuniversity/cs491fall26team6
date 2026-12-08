import { useEffect, useRef, useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { updateRequestTransport } from "./shifts";

export default function RequestTransportModal({ request, onHide, onSaved }) {
    const [location, setLocation] = useState("");
    const [capacity, setCapacity] = useState("1");
    const [startTime, setStartTime] = useState("");
    const [pickupLocation, setPickupLocation] = useState(request.pickupLocation || "");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const pending = useRef(false);
    useEffect(() => {
        let active = true;
        getDoc(doc(db, "shifts", `request-${request.id}`)).then((snapshot) => {
            if (!active) return;
            setLocation(snapshot.data()?.location ?? "");
            setCapacity(String(snapshot.data()?.capacity ?? 1));
            const date = snapshot.data()?.startTime?.toDate?.();
            setStartTime(date ? new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
            setPickupLocation(snapshot.data()?.pickupLocation || request.pickupLocation || "");
            setLoading(false);
        }).catch(() => {
            if (active) setError("Could not load transport details. Close and try again.");
        });
        return () => { active = false; };
    }, [request.id, request.pickupLocation]);

    async function save(event) {
        event.preventDefault();
        if (pending.current || loading) return;
        pending.current = true;
        setSaving(true);
        setError("");
        try {
            await updateRequestTransport(request.id, { location, capacity, startTime, timezone, pickupLocation });
            onSaved();
        } catch (err) {
            setError(err.code === "permission-denied"
                ? "Unable to save transport details. Only the verified NGO that requested these supplies can update them. Ask the administrator to check the published rules if needed."
                : err.code ? "Could not save transport details. Please try again." : err.message);
        } finally {
            pending.current = false;
            setSaving(false);
        }
    }
    return <Modal show centered onHide={() => { if (!pending.current) onHide(); }} backdrop={saving ? "static" : true} keyboard={!saving}>
        <Form onSubmit={save}>
            <Modal.Header closeButton={!saving}><Modal.Title>Arrange volunteer transport</Modal.Title></Modal.Header>
            <Modal.Body>
                <p>Transport for <strong>{request.name}</strong></p>
                {request.eventTitle && <p>Event: <strong>{request.eventTitle}</strong></p>}
                {request.location && <p>Area needing supplies: <strong>{request.location}</strong></p>}
                {request.pickupReadyAt ? <p className="text-muted">Donor ready for pickup: <strong>{request.pickupReadyAt.toDate().toLocaleString()}</strong> (your local time)<br />Pickup: {request.pickupLocation}</p> : <p className="text-muted">Time: <strong>TBD</strong> — waiting for a donor to arrange supplies.</p>}
                {loading && !error && <p role="status">Loading transport details…</p>}
                {error && <p role="alert" className="text-danger">{error}</p>}
                <fieldset disabled={loading || saving}>
                    <Form.Group className="mb-3" controlId="transport-start">
                        <Form.Label>Volunteer shift date and time</Form.Label>
                        <Form.Control type="datetime-local" value={startTime} disabled={!request.pickupReadyAt} onChange={(event) => setStartTime(event.target.value)} aria-describedby="transport-time-help" />
                        <Form.Text id="transport-time-help">{request.pickupReadyAt ? `Set the time volunteers should arrive (${timezone}). Leave blank to keep the shift unscheduled.` : "A donor must confirm availability first. You can save the destination and spots now."}</Form.Text>
                    </Form.Group>
                    {startTime && <Form.Group className="mb-3" controlId="transport-pickup">
                        <Form.Label>Volunteer pickup address</Form.Label>
                        <Form.Control required maxLength={200} value={pickupLocation} onChange={(event) => setPickupLocation(event.target.value)} />
                        <Form.Text>Confirm the donor’s pickup address before publishing it to volunteers.</Form.Text>
                    </Form.Group>}
                    <Form.Group className="mb-3" controlId="transport-spots">
                        <Form.Label>Volunteer spots needed</Form.Label>
                        <Form.Control type="number" min="1" max="1000" step="1" required value={capacity} onChange={(event) => setCapacity(event.target.value)} />
                    </Form.Group>
                    <Form.Group controlId="transport-location">
                        <Form.Label>Delivery location</Form.Label>
                        <Form.Control required maxLength={200} placeholder="Your organization's address or meeting point" value={location} onChange={(event) => setLocation(event.target.value)} />
                        <Form.Text>Pickup details can be arranged once a donor confirms supplies.</Form.Text>
                    </Form.Group>
                </fieldset>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="outline-secondary" disabled={saving} onClick={onHide}>Later</Button>
                <Button type="submit" disabled={loading || saving}>{saving ? "Saving…" : "Save transport details"}</Button>
            </Modal.Footer>
        </Form>
    </Modal>;
}
