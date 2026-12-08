import { useEffect, useRef, useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/firebase";
import { updateRequestTransport } from "./shifts";

export default function RequestTransportModal({ request, onHide, onSaved }) {
    const [location, setLocation] = useState("");
    const [capacity, setCapacity] = useState("1");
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
            setLoading(false);
        }).catch(() => {
            if (active) setError("Could not load transport details. Close and try again.");
        });
        return () => { active = false; };
    }, [request.id]);

    async function save(event) {
        event.preventDefault();
        if (pending.current || loading) return;
        pending.current = true;
        setSaving(true);
        setError("");
        try {
            await updateRequestTransport(request.id, { location, capacity });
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
                <p className="text-muted">Time: <strong>TBD</strong> — waiting for a donor to arrange supplies.</p>
                {loading && !error && <p role="status">Loading transport details…</p>}
                {error && <p role="alert" className="text-danger">{error}</p>}
                <fieldset disabled={loading || saving}>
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
