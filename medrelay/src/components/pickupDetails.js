export function validatePickupDetails({ pickupLocation, pickupReadyAt, pickupTimezone }, now = new Date()) {
    const location = String(pickupLocation ?? "").trim();
    const date = new Date(pickupReadyAt);
    if (!location || location.length > 200) throw new Error("Enter a pickup address (up to 200 characters).");
    if (!pickupReadyAt || !Number.isFinite(date.getTime()) || date <= now) throw new Error("Choose a future pickup date and time.");
    try { new Intl.DateTimeFormat("en-US", { timeZone: pickupTimezone }).format(date); }
    catch { throw new Error("Choose a valid time zone."); }
    if (!pickupTimezone || pickupTimezone.length > 100) throw new Error("A time zone is required.");
    return { pickupLocation: location, pickupReadyAt: date, pickupTimezone };
}
