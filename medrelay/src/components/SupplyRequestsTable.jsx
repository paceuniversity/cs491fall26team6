import SupplyPickupModal from "./SupplyPickupModal";
import { getUserProfile } from "../firebase/profiles";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import "./SupplyRequestsTable.css";
import { useAuth } from "../contexts/authContext/useAuth";
import { Button, Dropdown, Table } from "react-bootstrap";
import { subscribeToSupplyRequests } from "./supplyRequestsStore";
import { getSupplyRequestErrorMessage } from "./supplyRequestErrors";

export default function SupplyRequestsTable({ title = "NGO supply requests", onEdit, onUndo, onCompletionChange, onTransport, onSend, allowPickup = false, busy = false }) {

    const { currentUser } = useAuth();
    const [profile, setProfile] = useState(null);
    const [pickupRequest, setPickupRequest] = useState(null);
    const canArrangePickup = allowPickup && profile?.uid === currentUser?.uid && profile?.accountType === "donor";
    const showActions = Boolean(onEdit || onUndo || onCompletionChange || onTransport || onSend || canArrangePickup);
    const headingId = useId();
    const uid = currentUser?.uid;
    const [statusFilter, setStatusFilter] = useState("all");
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

    useEffect(() => {
        let active = true;
        if (uid && allowPickup) getUserProfile(uid).then((value) => { if (active) setProfile(value); }).catch(() => { if (active) setProfile(null); });
        return () => { active = false; };
    }, [uid, allowPickup]);

    const loading = Boolean(uid) && feed.uid !== uid;
    const requests = uid && feed.uid === uid ? feed.requests : [];
    const error = !uid ? "Sign in to view supply requests." : feed.uid === uid ? feed.error : "";

    const pickupRequests = requests.filter((request) => request.status === "pending" && request.availableBy);
    const visibleRequests = statusFilter === "pickup" ? pickupRequests
        : requests.filter((request) => statusFilter === "all" || request.status === statusFilter);
    const filters = [["all", "All"], ["pending", "Pending"],
        ...(onTransport ? [["pickup", "Volunteer pickup"]] : []), ["completed", "Received"]];

    return (
        <section aria-labelledby={headingId} className="supply_requests_section supply-requests">
            {pickupRequest && canArrangePickup && <SupplyPickupModal key={pickupRequest.id} request={pickupRequest} onHide={() => setPickupRequest(null)} />}
            <header className="supply-requests-header">
                <h2 id={headingId}>{title}</h2>
                {!loading && !error && <div className="supply-requests-filters" role="group" aria-label="Filter supply requests by status">
                    {filters.map(([value, label]) => (
                        <Button key={value} size="sm" variant="link" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>
                            {label} <span>{value === "all" ? requests.length : value === "pickup" ? pickupRequests.length : requests.filter((request) => request.status === value).length}</span>
                        </Button>
                    ))}
                </div>}
            </header>
            {statusFilter === "pickup" && <p className="text-muted">Donors have confirmed these supplies are available. Arrange a volunteer pickup for your request by setting the pickup time, address, delivery location, and volunteer spots.</p>}
            {loading && <p role="status">Loading supply requests...</p>}
            {error && <p role="alert" className="text-danger">{error}</p>}
                <Table responsive className="align-middle mb-0">
                    <thead><tr>
                        <th>Supply needed</th><th>Location / event</th><th className="supply-requests-quantity">Qty</th><th>Urgency</th>
                        <th>Status</th><th>Submitted</th>
                        {showActions && <th>Actions</th>}
                    </tr></thead>
                    <tbody>
                        {visibleRequests.map((request) => (
                            <tr key={request.id}>
                                <td className="supply-requests-name">{request.name}</td>
                                <td style={{ overflowWrap: "anywhere", minWidth: 160 }}>
                                    {request.location || "Not specified"}
                                    {request.eventTitle && <small className="d-block text-muted">{request.eventTitle}</small>}
                                </td>
                                <td className="supply-requests-quantity">{request.quantity}</td>
                                <td><span className={`supply-request-pill urgency-${request.urgency}`}>
                                    {request.urgency === "high" ? "High" : request.urgency === "medium" ? "Medium" : "Low"}
                                </span></td>
                                {/* A request made offline shows "Waiting to send" until it reaches the server. */}
                                <td>{request.waitingToSend
                                    ? <span className="supply-request-pill" style={{ color: "#5f6368", background: "#eceff1" }}>Waiting to send</span>
                                    : <span className={`supply-request-pill status-${request.status}`}>
                                        {request.status === "completed" ? "Received" : request.status === "pending" ? "Pending" : request.status}
                                    </span>}
                                    {request.availableBy && request.status === "pending" && <small className="d-block text-success">Available for pickup<br />{request.pickupReadyAt?.toDate?.().toLocaleString()} (your local time)<br />{request.pickupLocation}</small>}
                                    {request.confirmedAt && <small className="d-block text-muted">{request.confirmedAt.toLocaleDateString()}</small>}
                                </td>
                                <td className="supply-requests-date">{request.createdAt?.toLocaleDateString() ?? "—"}</td>
                                {showActions && <td>
                                    {onTransport && request.status === "pending" && request.availableBy && <div className="mb-2">
                                        {request.createdBy === uid
                                            ? <Button size="sm" variant="primary" disabled={busy || request.waitingToSend}
                                                onClick={() => onTransport(request)} aria-label={`Arrange volunteer pickup for ${request.name}`}>Arrange volunteer pickup</Button>
                                            : <small className="text-muted">The requesting NGO arranges volunteer pickup.</small>}
                                    </div>}
                                    {onSend && request.status === "pending" && <div className="mb-2">
                                        <Button size="sm" variant="success" disabled={busy || !uid || request.createdBy === uid}
                                            onClick={() => onSend(request)} aria-label={`Send supplies for ${request.name}`}>Send</Button>
                                        {request.createdBy === uid && <small className="d-block text-muted mt-1">Your request — another account must send supplies.</small>}
                                    </div>}
                                    {canArrangePickup && request.status === "pending" && (!request.availableBy || request.availableBy === uid) && <Button size="sm" variant="outline-primary" disabled={busy} onClick={() => setPickupRequest(request)}>{request.availableBy ? "Edit pickup" : "Mark available"}</Button>}
                                    {request.createdBy === uid && !request.waitingToSend && (onEdit || onUndo || onCompletionChange || onTransport) && <Dropdown align="end">
                                        <Dropdown.Toggle size="sm" variant="outline-primary" disabled={busy} aria-label={`Manage request for ${request.name}`}>Manage</Dropdown.Toggle>
                                        {createPortal(<Dropdown.Menu className="supply-request-menu">
                                            {onTransport && request.status === "pending" && <Dropdown.Item as="button" disabled={busy} onClick={() => onTransport(request)}>Transport details</Dropdown.Item>}
                                            {onEdit && <Dropdown.Item as="button" disabled={busy} onClick={() => onEdit(request)}>Edit request</Dropdown.Item>}
                                            {onCompletionChange && ["pending", "completed"].includes(request.status) && <Dropdown.Item as="button" disabled={busy}
                                                onClick={() => onCompletionChange(request, request.status !== "completed")}>
                                                {request.status === "completed" ? "Undo receipt" : "Mark received"}
                                            </Dropdown.Item>}
                                            {onUndo && request.status === "pending" && <Dropdown.Item as="button" className="text-danger" disabled={busy} onClick={() => onUndo(request)}>Remove request</Dropdown.Item>}
                                        </Dropdown.Menu>, document.body)}
                                    </Dropdown>}
                                </td>}
                            </tr>
                        ))}
                        {!loading && !error && visibleRequests.length === 0 && <tr><td colSpan={showActions ? 7 : 6} className="text-muted text-center py-3">{statusFilter === "pickup" ? "No supplies available for volunteer pickup yet. Requests appear here when a donor confirms availability." : requests.length ? "No requests with this status." : "No supply requests yet."}</td></tr>}
                    </tbody>
                </Table>
        </section>
    );
}
