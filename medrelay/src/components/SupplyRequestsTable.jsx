import { useEffect, useId, useState } from "react";
import { useAuth } from "../contexts/authContext/useAuth";
import { Badge, Button, Table } from "react-bootstrap";
import { subscribeToSupplyRequests } from "./supplyRequestsStore";
import { getSupplyRequestErrorMessage } from "./supplyRequestErrors";

export default function SupplyRequestsTable({ title = "NGO supply requests", onEdit, onUndo, onCompletionChange, onTransport, busy = false }) {
    const showActions = Boolean(onEdit || onUndo || onCompletionChange || onTransport);
    const { currentUser } = useAuth();
    const headingId = useId();
    const uid = currentUser?.uid;
    const [feed, setFeed] = useState({ uid: null, requests: [], error: "" });

    useEffect(() => {
        if (!uid) return;
        let active = true;
        const unsubscribe = subscribeToSupplyRequests(
            (requests) => {
                if (active) setFeed({ uid, requests, error: "" });
            },
            (error) => {
                if (!active) return;
                console.error("Unable to read Firestore collection request:", error);
                setFeed({ uid, requests: [], error: getSupplyRequestErrorMessage(error, "load") });
            }
        );
        return () => { active = false; unsubscribe(); };
    }, [uid]);

    const loading = Boolean(uid) && feed.uid !== uid;
    const requests = uid && feed.uid === uid ? feed.requests : [];
    const error = !uid ? "Sign in to view supply requests." : feed.uid === uid ? feed.error : "";

    return (
        <section aria-labelledby={headingId} className="supply_requests_section my-4 p-3 bg-white border rounded text-start">
            <h2 id={headingId} className="h4">{title}</h2>
            {loading && <p role="status">Loading supply requests...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
                <Table responsive striped className="align-middle mb-0">
                    <thead><tr>
                        <th>Supply needed</th><th>Location / event</th><th>Quantity</th><th>Urgency</th>
                        <th>Status</th><th>Submitted</th>
                        {showActions && <th>Actions</th>}
                    </tr></thead>
                    <tbody>
                        {requests.map((request) => (
                            <tr key={request.id}>
                                <td style={{ overflowWrap: "anywhere" }}>{request.name}</td>
                                <td style={{ overflowWrap: "anywhere", minWidth: 160 }}>
                                    {request.location || "Not specified"}
                                    {request.eventTitle && <small className="d-block text-muted">{request.eventTitle}</small>}
                                </td>
                                <td>{request.quantity}</td>
                                <td><Badge bg={{ high: "danger", medium: "warning", low: "success" }[request.urgency] || "secondary"}
                                    text={request.urgency === "medium" ? "dark" : "white"}>
                                    {request.urgency === "high" ? "High" : request.urgency === "medium" ? "Medium" : "Low"}
                                </Badge></td>
                                <td>{request.waitingToSend ? <Badge bg="secondary">Waiting to send</Badge> : request.status === "completed" ? <>
                                    <Badge bg="success">Completed — received</Badge>
                                    {request.confirmedAt && <small className="d-block text-muted">Received {request.confirmedAt.toLocaleDateString()}</small>}
                                </> : request.status === "pending" ? "Pending" : request.status}</td>
                                <td>{request.createdAt?.toLocaleDateString() ?? "—"}</td>
                                {showActions && <td>
                                    {request.createdBy === uid && !request.waitingToSend && <div className="d-flex flex-wrap gap-2">
                                        {onTransport && request.status === "pending" && <Button size="sm" variant="outline-primary" disabled={busy}
                                            onClick={() => onTransport(request)} aria-label={`Transport details for ${request.name}`}>Transport details</Button>}
                                        {onEdit && <Button size="sm" variant="outline-primary" disabled={busy}
                                            onClick={() => onEdit(request)} aria-label={`Edit request for ${request.name}`}>Edit</Button>}
                                        {onCompletionChange && ["pending", "completed"].includes(request.status) && <Button
                                            size="sm" variant={request.status === "completed" ? "outline-secondary" : "outline-success"}
                                            disabled={busy} onClick={() => onCompletionChange(request, request.status !== "completed")}
                                            aria-label={`${request.status === "completed" ? "Undo completion" : "Mark received"} for ${request.name}`}>
                                            {request.status === "completed" ? "Undo completion" : "Mark received"}
                                        </Button>}
                                        {onUndo && request.status === "pending" && <Button size="sm" variant="outline-danger" disabled={busy}
                                            onClick={() => onUndo(request)} aria-label={`Undo request for ${request.name}`}>Undo</Button>}
                                    </div>}
                                </td>}
                            </tr>
                        ))}
                        {!loading && !error && requests.length === 0 && <tr><td colSpan={showActions ? 7 : 6} className="text-muted text-center py-3">No supply requests yet.</td></tr>}
                    </tbody>
                </Table>
        </section>
    );
}
