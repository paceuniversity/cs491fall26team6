export function getSupplyRequestErrorMessage(error, action = "submit") {
    const code = error?.code?.replace(/^firestore\//, "");
    if (code === "permission-denied") {
        return action === "load"
            ? "You do not have access to supply requests. Please contact the site administrator."
            : "Your request was not saved because access was denied. Only verified organizations can submit requests. If your organization is verified, please contact the site administrator.";
    }
    if (code === "unauthenticated") {
        return "Your sign-in session has expired. Please sign in again.";
    }
    if (code === "unavailable" || code === "deadline-exceeded") {
        return "Unable to reach the supply request service. Check your connection and try again.";
    }
    return action === "load"
        ? "Unable to load supply requests. Please reload to try again."
        : "Unable to submit your request. Please try again.";
}
