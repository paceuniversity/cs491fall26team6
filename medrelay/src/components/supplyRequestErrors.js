export function getSupplyRequestErrorMessage(error, action = "submit") {
    const code = error?.code?.replace(/^firestore\//, "");
    if (code === "not-found" && action === "edit") {
        return "This request no longer exists. Close the form and check the requests list.";
    }
    if (code === "permission-denied") {
        if (action === "edit" || action === "undo") {
            return `Unable to ${action} this request. You can only change requests you submitted.`;
        }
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
    if (action === "edit" || action === "undo") return `Unable to ${action} your request. Please try again.`;
    return action === "load"
        ? "Unable to load supply requests. Please reload to try again."
        : "Unable to submit your request. Please try again.";
}
