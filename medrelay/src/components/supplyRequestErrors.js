export function getSupplyRequestErrorMessage(error, action = "submit") {
    const code = error?.code?.replace(/^firestore\//, "");
    if (code === "not-found" && (action === "edit" || action === "update status")) {
        return "This request no longer exists. Close the form and check the requests list.";
    }
    if (code === "permission-denied") {
        if (action === "update status") {
            return "Unable to update this request's status. Only the verified NGO that submitted it can confirm or undo receipt. If this is your request, contact the site administrator.";
        }
        if (action === "edit" || action === "undo") {
            return `Unable to ${action} this request because access was denied. Only the verified NGO that submitted it can make changes. If this is your request, ask the site administrator to check your account access and publish the latest supply-request rules.`;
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
    if (action === "update status") return "Unable to update your request's status. Please try again.";
    if (action === "edit" || action === "undo") return `Unable to ${action} your request. Please try again.`;
    return action === "load"
        ? "Unable to load supply requests. Please reload to try again."
        : "Unable to submit your request. Please try again.";
}
