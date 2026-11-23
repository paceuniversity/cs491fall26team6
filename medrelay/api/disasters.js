const GDACS_URL =
"https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH";

// Vercel serves this handler at /api/disasters.
export default async function handler(req, res) {
if (req.method !== "GET") {
res.setHeader("Allow", "GET");
return res.status(405).json({ error: "Only GET requests are supported." });
}

try {
const query = new URL(req.url || "/api/disasters", "http://localhost").searchParams;
const page = Number(query.get("page") || 1);
const today = new Date().toISOString().slice(0, 10);
const to = query.get("to") || today;
if (!Number.isSafeInteger(page) || page < 1 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(to) || !Number.isFinite(Date.parse(to)) || to > today) {
    return res.status(400).json({ error: "Invalid page or date." });
}
const start = new Date(`${to}T00:00:00Z`);
start.setUTCFullYear(start.getUTCFullYear() - 1);
const from = start.toISOString().slice(0, 10);
const url = new URL(GDACS_URL);
url.search = new URLSearchParams({
    fromDate: from, toDate: `${to}T23:59:59`,
    pageSize: "100", pageNumber: String(page),
}).toString();
const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10000),
});

if (!response.ok) throw new Error("GDACS request failed.");

// GDACS returns 204 when there are no more pages.
const data = response.status === 204
    ? { type: "FeatureCollection", features: [] }
    : await response.json();
if (data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
    throw new Error("Unexpected GDACS response.");
}

const disasters = [];
const seen = new Set();

for (const feature of data.features) {
    const geometry = feature?.geometry;
    const details = feature?.properties;
    if (geometry?.type !== "Point" || !Array.isArray(geometry.coordinates)) continue;
    if (!details?.eventtype || details.eventid == null) continue;

    // GeoJSON uses [longitude, latitude], unlike Google's { lat, lng }.
    const [longitude, latitude] = geometry.coordinates;
    if (
    !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 || Math.abs(longitude) > 180
    ) continue;

    const id = `${details.eventtype}-${details.eventid}`;
    if (seen.has(id)) continue;
    seen.add(id);

    // Build a trusted source link rather than returning upstream HTML.
    const sourceUrl = new URL("https://www.gdacs.org/report.aspx");
    sourceUrl.searchParams.set("eventtype", details.eventtype);
    sourceUrl.searchParams.set("eventid", details.eventid);
    if (details.episodeid != null) {
    sourceUrl.searchParams.set("episodeid", details.episodeid);
    }

    disasters.push({
    id,
    title: details.name || details.eventname || "Disaster alert",
    disasterType: details.eventtype,
    country: details.country || "Unknown",
    alertLevel: details.alertlevel || "Unknown",
    latitude,
    longitude,
    eventDate: details.fromdate || null,
    endDate: details.todate || null,
    updatedAt: details.datemodified || null,
    isCurrent: details.iscurrent === true || details.iscurrent === "true",
    sourceUrl: sourceUrl.toString(),
    status: "disaster-alert",
    medicalNeedsStatus: "unverified",
    });
}

// A manual refresh must fetch again rather than reuse our CDN response.
res.setHeader("Cache-Control", "no-store");
return res.status(200).json({
    source: "Global Disaster Awareness and Coordination System, GDACS",
    fetchedAt: new Date().toISOString(),
    range: { from, to },
    page,
    hasMore: data.features.length === 100,
    pageKey: data.features.map((f) => `${f?.properties?.eventtype}-${f?.properties?.eventid}-${f?.properties?.episodeid}`).join(","),
    coverage: "GDACS records returned for the past-year date range; worldwide coverage may be incomplete.",
    count: disasters.length,
    disasters,
});
} catch (error) {
const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
res.setHeader("Cache-Control", "no-store");
return res.status(timedOut ? 504 : 502).json({
    error: timedOut
    ? "GDACS took too long to respond. Please try again."
    : "Disaster reports are temporarily unavailable. Please try again later.",
});
}
}
