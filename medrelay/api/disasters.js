const EONET_URL = "https://eonet.gsfc.nasa.gov/api/v3/events";

function validPoint(geometry) {
    const [longitude, latitude] = geometry?.coordinates || [];
    return geometry?.type === "Point" && Number.isFinite(longitude) &&
        Number.isFinite(latitude) && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90;
}

function isoDate(value) {
    if (value == null) return null;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

async function fetchJson(url) {
    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Upstream HTTP ${response.status}`);
    return response.json();
}

async function loadEonet(from, to, recentOnly = false) {
    const url = new URL(EONET_URL);
    // NASA's bounded default feed can respond when historical queries time out.
    url.search = new URLSearchParams(recentOnly
        ? { limit: "100" }
        : { status: "all", start: from, end: to }).toString();
    const data = await fetchJson(url);
    if (!Array.isArray(data.events)) throw new Error("Invalid EONET response");
    return data.events.flatMap((event) => {
        if (!event.id) return [];
        const points = (event.geometry || []).filter((geometry) => {
            const date = isoDate(geometry.date)?.slice(0, 10);
            return validPoint(geometry) && date && (!recentOnly || (date >= from && date <= to));
        })
            .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
        const latest = points.at(-1);
        if (!latest) return [];
        return [{
            id: `eonet-${event.id}`, source: "NASA EONET",
            title: event.title || "Natural event",
            description: typeof event.description === "string" ? event.description : "",
            disasterType: event.categories?.map((category) => category.title).join(", ") || "Natural event",
            country: null, location: "See map coordinates", alertLevel: null,
            longitude: latest.coordinates[0], latitude: latest.coordinates[1],
            eventDate: isoDate(points[0].date), updatedAt: isoDate(latest.date),
            endDate: isoDate(event.closed), isCurrent: event.closed === null,
            statusLabel: event.closed === null ? "Open (NASA EONET)" : "Closed (NASA EONET)",
            sourceUrl: `${EONET_URL}/${encodeURIComponent(event.id)}`,
            medicalNeedsStatus: "unverified",
        }];
    });
}

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Only GET requests are supported." });
    }
    const query = new URL(req.url || "/api/disasters", "http://localhost").searchParams;
    const today = new Date().toISOString().slice(0, 10);
    const to = query.get("to") || today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || isoDate(to)?.slice(0, 10) !== to || to > today) {
        return res.status(400).json({ error: "Invalid date." });
    }
    const start = new Date(`${to}T00:00:00Z`);
    const day = start.getUTCDate();
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() - 6);
    // Clamp month-end dates instead of overflowing into the following month.
    const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
    start.setUTCDate(Math.min(day, lastDay));
    const from = start.toISOString().slice(0, 10);
    try {
        let events;
        let partial = false;
        try {
            events = await loadEonet(from, to);
        } catch {
            events = await loadEonet(from, to, true);
            partial = true;
        }
        const disasters = [...new Map(events.map((event) => [event.id, event])).values()]
            .sort((a, b) => (b.eventDate || "").localeCompare(a.eventDate || ""));
        return res.status(200).json({
            disasters, count: disasters.length, range: { from, to }, partial,
            fetchedAt: new Date().toISOString(),
            coverage: partial
                ? "Limited results: NASA's six-month history is unavailable. Showing matching locations from its 100 most recent open events; closed events are missing. Try Refresh reports to reload the full history. Open status does not establish recovery needs."
                : "NASA EONET events with point locations. Coverage is not exhaustive; open or closed status does not establish recovery needs.",
        });
    } catch (error) {
        const timedOut = ["TimeoutError", "AbortError"].includes(error.name);
        return res.status(timedOut ? 504 : 502).json({
            error: timedOut
                ? "NASA EONET took too long to respond. Please try again."
                : "NASA EONET is temporarily unavailable. Please try again.",
        });
    }
}
