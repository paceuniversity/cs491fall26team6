import { Badge } from "react-bootstrap";
import { VERIFICATION_STATUS_LABELS } from "../../firebase/verification";

// The Bootstrap color used for each verification status.
const STATUS_COLORS = {
    pending: "warning",
    verified: "success",
    rejected: "danger",
};

// A small colored label showing an organization's verification status.
// Shows nothing for an organization that never asked to be verified.
// publicOnly also hides "Rejected", which only the organization itself and administrators should see.
function VerificationBadge({ status, publicOnly = false }) {
    if (!VERIFICATION_STATUS_LABELS[status]) return null;
    if (publicOnly && status === "rejected") return null;

    return (
        <Badge bg={STATUS_COLORS[status]} text={status === "pending" ? "dark" : undefined}>
            {VERIFICATION_STATUS_LABELS[status]}
        </Badge>
    );
}

export default VerificationBadge;
