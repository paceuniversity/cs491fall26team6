export const SHIFT_CATEGORIES = [
    "Transportation", "Delivery", "Event Assisting", "Community Public Service",
    "Medical Support", "Administrative", "Warehouse / Inventory",
];

export function validateShiftForm(form, now = new Date()) {
    const title = form.title.trim();
    const location = form.location.trim();
    const description = form.description.trim();
    const capacity = Number(form.capacity);
    const startTime = new Date(form.startTime);
    const endTime = new Date(form.endTime);
    if (!title || title.length > 120) throw new Error("Enter a shift title (up to 120 characters).");
    if (!SHIFT_CATEGORIES.includes(form.type)) throw new Error("Choose a category.");
    if (!location || location.length > 200) throw new Error("Enter a meeting location (up to 200 characters).");
    if (description.length > 1000) throw new Error("Keep the details under 1,000 characters.");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) throw new Error("Enter between 1 and 1,000 volunteer spots.");
    if (!Number.isFinite(startTime.getTime()) || startTime <= now) throw new Error("Choose a start time in the future.");
    if (!Number.isFinite(endTime.getTime()) || endTime <= startTime) throw new Error("End time must be after start time.");
    return { title, type: form.type, location, description, capacity, startTime, endTime };
}
