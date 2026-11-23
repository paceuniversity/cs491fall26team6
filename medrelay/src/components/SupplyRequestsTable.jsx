import { useSyncExternalStore } from "react";
import { Badge, Table } from "react-bootstrap";
import { getSupplyRequests, subscribeToSupplyRequests } from "./supplyRequestsStore";

export default function SupplyRequestsTable({ title = "NGO supply requests" }) {
    const requests = useSyncExternalStore(subscribeToSupplyRequests, getSupplyRequests);

    return (
        <section className="my-4 p-3 bg-white border rounded text-start">
            <h2 className="h4">{title}</h2>
            <p className="text-muted">Requests appear in urgency order, with high urgency first.</p>
            <p className="text-muted">Requests are temporary and clear when you refresh the page.</p>
                <Table responsive striped className="align-middle mb-0">
                    <thead><tr>
                        <th>Supply needed</th><th>Quantity</th><th>Urgency</th>
                        <th>Status</th><th>Submitted</th>
                    </tr></thead>
                    <tbody>
                        {requests.map((request) => (
                            <tr key={request.id}>
                                <td style={{ overflowWrap: "anywhere" }}>{request.name}</td>
                                <td>{request.quantity}</td>
                                <td><Badge bg={{ high: "danger", medium: "warning", low: "success" }[request.urgency] || "secondary"}
                                    text={request.urgency === "medium" ? "dark" : "white"}>
                                    {request.urgency === "high" ? "High" : request.urgency === "medium" ? "Medium" : "Low"}
                                </Badge></td>
                                <td>{request.status === "pending" ? "Pending" : request.status}</td>
                                <td>{request.createdAt.toLocaleDateString()}</td>
                            </tr>
                        ))}
                        {requests.length === 0 && <tr><td colSpan={5} className="text-muted text-center py-3">No supply requests yet.</td></tr>}
                    </tbody>
                </Table>
        </section>
    );
}
