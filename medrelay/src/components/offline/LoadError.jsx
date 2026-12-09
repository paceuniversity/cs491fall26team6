import { Button } from "react-bootstrap";
import { useOnlineStatus } from "./useOnlineStatus";
import "./offline.css";

// Shown when a page could not load its data. It says so in plain words, adds the likely reason
// when the device is offline, and gives the user a button to try again.
function LoadError({ message, onRetry }) {
    const isOnline = useOnlineStatus();

    return (
        <div role="alert" className="load_error">
            <p className="text-danger mb-2">{message}</p>
            {!isOnline && <p className="text-muted small mb-2">You are offline. Reconnect, then try again.</p>}
            <Button variant="outline-primary" size="sm" onClick={onRetry}>
                Try again
            </Button>
        </div>
    );
}

export default LoadError;
