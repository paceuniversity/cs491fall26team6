export function validateSupplyRequest({ name, quantity, urgency, location = "", eventId = "", eventTitle = "" }) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120
        || !Number.isSafeInteger(quantity) || quantity < 1
        || !["high", "medium", "low"].includes(urgency)) {
        throw new Error("Enter a valid supply name, quantity, and urgency.");
    }
    if (typeof location !== "string" || !location.trim() || location.trim().length > 200) {
        throw new Error("Enter the location needing supplies (up to 200 characters).");
    }
    if (typeof eventId !== "string" || eventId.length > 120
        || typeof eventTitle !== "string" || eventTitle.length > 300) {
        throw new Error("The selected event is invalid. Select it again from the map.");
    }
    return { name: name.trim(), quantity, urgency, location: location.trim(), eventId, eventTitle };
}
