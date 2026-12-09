import { useOnlineStatus } from "./useOnlineStatus";
import "./offline.css";

// A strip under the navbar that tells the user the app has no connection. It disappears by
// itself when the connection comes back.
function OfflineBanner() {
    const isOnline = useOnlineStatus();

    if (isOnline) return null;

    return (
        <div role="status" className="offline_banner">
            You are offline. You can still see what you already loaded, and new supply requests are
            sent when you reconnect.
        </div>
    );
}

export default OfflineBanner;
