// Request data stays authoritative: no duplicated quantity, urgency or receipt status.
export function buildOpenShifts(shifts, requests, type) {
    const byId = new Map(requests.map((request) => [request.id, request]));
    return shifts.flatMap((shift) => {
        if (shift.status !== "open" || (type && shift.type !== type)) return [];
        if (!shift.requestId) return [shift];
        const request = byId.get(shift.requestId);
        if (!request || request.status !== "pending") return [];
        return [{ ...shift, title: `Transport ${request.name}`, quantity: request.quantity,
            urgency: request.urgency,
            pickupLocation: shift.pickupLocation || "",
            suppliesAvailable: Boolean(request.availableBy),
            eventTitle: request.eventTitle || "", requestLocation: request.location || "",
            deliveryLocationConfirmed: Boolean(shift.location),
            location: shift.location || request.location || "To be arranged with the requesting NGO" }];
    }).sort((a, b) => (a.startTime?.toMillis?.() ?? Infinity) - (b.startTime?.toMillis?.() ?? Infinity)
        || a.id.localeCompare(b.id));
}

export function validateTransportDetails({ location, capacity }, signedUpCount = 0) {
    const spots = Number(capacity);
    if (!location.trim() || location.trim().length > 200) throw new Error("Enter a delivery location (up to 200 characters).");
    if (!Number.isInteger(spots) || spots < 1 || spots > 1000) throw new Error("Choose between 1 and 1,000 volunteer spots.");
    if (spots < signedUpCount) throw new Error(`At least ${signedUpCount} spots are needed for volunteers already signed up.`);
    return { location: location.trim(), capacity: spots };
}
export function createTransportShift(request) {
    return {
        requestId: request.id,
        title: `Transport ${request.name}`,
        type: "Transportation",
        status: "open",
        capacity: 1,
        signedUpCount: 0,
        startTime: null,
    };
}

export function missingTransportRequests(shifts, requests) {
    const linked = new Set(shifts.map((shift) => shift.requestId));
    const ids = new Set(shifts.map((shift) => shift.id));
    return requests.filter((request) => request.status === "pending"
        && !linked.has(request.id) && !ids.has(`request-${request.id}`));
}


export function validateTransportSchedule({ startTime, timezone, pickupLocation }, request, now = new Date()) {
    if (!startTime) return { startTime: null, timezone: "", pickupLocation: "" };
    const date = new Date(startTime);
    const ready = request.pickupReadyAt?.toDate?.();
    if (!request.availableBy || !ready) throw new Error("Wait for a donor to confirm availability before scheduling volunteers.");
    if (!Number.isFinite(date.getTime()) || date <= now) throw new Error("Choose a future volunteer shift time.");
    if (date < ready) throw new Error("The volunteer shift cannot start before the supplies are ready.");
    const address = String(pickupLocation ?? "").trim();
    if (!address || address.length > 200) throw new Error("Enter a pickup address (up to 200 characters).");
    if (!timezone || timezone.length > 100) throw new Error("A time zone is required.");
    try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(date); }
    catch { throw new Error("Choose a valid time zone."); }
    return { startTime: date, timezone, pickupLocation: address };
}
