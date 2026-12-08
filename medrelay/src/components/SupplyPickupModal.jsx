import { useRef, useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { markSupplyAvailable } from "./supplyRequestsStore";

export default function SupplyPickupModal({ request, onHide }) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const existing = request.pickupReadyAt?.toDate?.();
    const localDate = existing && new Date(existing.getTime() - existing.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const [date, setDate] = useState(localDate || "");
    const [location, setLocation] = useState(request.pickupLocation || "");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const pending = useRef(false);
    async function save(event) {
        event.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setSaving(true);
        setError("");
        try {
            await markSupplyAvailable(request.id, { pickupLocation: location, pickupReadyAt: date, pickupTimezone: zone });
            onHide();
        } catch (err) {
            setError(err.code === "permission-denied"
                ? "Unable to confirm pickup. Sign in as a donor and make sure the latest Firestore rules are published."
                : err.code ? "Could not save pickup details. Please try again." : err.message);
        } finally { pending.current = false; setSaving(false); }
    }
    return <Modal show centered onHide={() => { if (!pending.current) onHide(); }} backdrop={saving ? "static" : true} keyboard={!saving}>
        <Form onSubmit={save}>
            <Modal.Header closeButton={!saving}><Modal.Title>Supplies available for pickup</Modal.Title></Modal.Header>
            <Modal.Body>
                <p>Confirm you can provide <strong>{request.quantity} {request.name}</strong>. The requesting NGO will review these details and schedule volunteer transport.</p>
                {error && <p role="alert" className="text-danger">{error}</p>}
                <fieldset disabled={saving}>
                    <Form.Group controlId="supply-pickup-location" className="mb-3">
                        <Form.Label>Pickup address</Form.Label>
                        <Form.Control required maxLength={200} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Address where volunteers should collect supplies" />
                    </Form.Group>
                    <Form.Group controlId="supply-pickup-date">
                        <Form.Label>Ready for pickup on</Form.Label>
                        <Form.Control required type="datetime-local" value={date} onChange={(event) => setDate(event.target.value)} aria-describedby="pickup-zone" />
                        <Form.Text id="pickup-zone">Time zone: {zone}. The NGO will see when your supplies are ready.</Form.Text>
                    </Form.Group>
                </fieldset>
            </Modal.Body>
            <Modal.Footer><Button variant="outline-secondary" onClick={onHide} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Confirm availability"}</Button></Modal.Footer>
        </Form>
    </Modal>;
}
